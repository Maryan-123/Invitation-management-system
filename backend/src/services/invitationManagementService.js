const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/database');
const CommunicationService = require('./communicationService');
const InvitationEmailService = require('./invitationEmailService');
const ActivityLogService = require('./activityLogService');
const { generateNumericPassword } = require('../utils/passwordUtils');

const loginUsernameSql = `
  CASE
    WHEN pt.table_name = 'students' THEN ep.user_id
    WHEN LOWER(pt.type_name) LIKE '%vip%' THEN 'VIP-' || ep.user_id
    ELSE 'GUEST-' || ep.user_id
  END
`;

const formatEventDate = (value) => {
  if (!value) return { date: 'TBD', time: 'TBD' };
  const date = value instanceof Date ? value : new Date(value);
  return {
    date: date.toLocaleDateString(),
    time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
};

const DEFAULT_PAYMENT_API_URL = 'https://api.waafipay.net/asm';
const getPaymentAmount = () => Number(process.env.INVITATION_PAYMENT_AMOUNT || 0.01);
const getPaymentCurrency = () => process.env.INVITATION_PAYMENT_CURRENCY || 'USD';
const getEvCPlusCountryCode = () => process.env.EVC_PLUS_COUNTRY_CODE || '252';

const normalizeEvCPlusAccount = (value) => String(value || '').replace(/\D/g, '');

const buildEvCPlusAccountNo = (value) => {
  const localNumber = normalizeEvCPlusAccount(value);
  if (!/^\d{9}$/.test(localNumber)) {
    const error = new Error('EVC Plus number must be exactly 9 digits.');
    error.statusCode = 400;
    throw error;
  }
  return `${getEvCPlusCountryCode()}${localNumber}`;
};

const isPaymentSuccessful = (data) => {
  if (!data) return false;
  const resCode = String(data.responseCode || data.code || '');
  const state = String(data.params?.state || data.state || '').toUpperCase();
  const resMsg = String(data.responseMsg || data.message || '').toLowerCase();
  return (
    resCode === '2001' ||
    state === 'APPROVED' ||
    data.success === true ||
    data.status === 'success' ||
    data.status === 'SUCCESS' ||
    resMsg.includes('success') ||
    resMsg.includes('approved')
  );
};

const InvitationManagementService = {
  async ensureSchema(client = db) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS invitation_deliveries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        invitation_id UUID REFERENCES invitations(id) ON DELETE SET NULL,
        eventparticipant_id INTEGER REFERENCES event_participants(eventparticipant_id) ON DELETE SET NULL,
        delivery_type VARCHAR(30) NOT NULL DEFAULT 'SEND',
        status VARCHAR(20) NOT NULL DEFAULT 'SENT',
        error_message TEXT,
        sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query('ALTER TABLE invitation_deliveries ADD COLUMN IF NOT EXISTS error_message TEXT');
    await client.query(`
      CREATE TABLE IF NOT EXISTS invitation_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        requester_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        requester_eventparticipant_id INTEGER REFERENCES event_participants(eventparticipant_id) ON DELETE SET NULL,
        receiver_type VARCHAR(100) NOT NULL,
        receiver_name VARCHAR(150) NOT NULL,
        relationship VARCHAR(100) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        admin_message TEXT,
        approved_eventparticipant_id INTEGER REFERENCES event_participants(eventparticipant_id) ON DELETE SET NULL,
        approved_invitation_id UUID REFERENCES invitations(id) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS idx_invitation_requests_event_status ON invitation_requests(event_id, status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_invitation_requests_requester ON invitation_requests(requester_user_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_invitation_deliveries_event ON invitation_deliveries(event_id)');
    await client.query("ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30) NOT NULL DEFAULT 'NOT_REQUIRED'");
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_amount NUMERIC(12, 3)');
    await client.query('ALTER TABLE invitation_requests ALTER COLUMN payment_amount TYPE NUMERIC(12, 3)');
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_currency VARCHAR(10)');
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(120)');
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_invoice VARCHAR(120)');
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS payment_response JSONB');
    await client.query('ALTER TABLE invitation_requests ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP');
    await client.query(`
      CREATE TABLE IF NOT EXISTS invitation_payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        request_id UUID REFERENCES invitation_requests(id) ON DELETE CASCADE,
        event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        payer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        amount NUMERIC(12, 3) NOT NULL,
        currency VARCHAR(10) NOT NULL,
        account_no VARCHAR(60),
        reference_id VARCHAR(120) NOT NULL,
        invoice_id VARCHAR(120) NOT NULL,
        status VARCHAR(30) NOT NULL,
        gateway_response JSONB,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query('ALTER TABLE invitation_payments ALTER COLUMN amount TYPE NUMERIC(12, 3)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_invitation_payments_event ON invitation_payments(event_id)');
  },

  async getCapacity(eventId, client = db) {
    await this.ensureSchema(client);
    console.log('[INVITATION-CAPACITY] Checking event capacity:', { eventId });
    const result = await client.query(`
      SELECT
        e.id,
        e.event_name,
        e.max_capacity,
        COALESCE(SUM(i.quantity), 0)::int AS total_generated_invitations,
        COALESCE(SUM(i.quantity) FILTER (WHERE i.comm_status = 'SENT'), 0)::int AS total_sent_invitations
      FROM events e
      LEFT JOIN invitations i ON i.event_id = e.id
      WHERE e.id = $1
      GROUP BY e.id
      LIMIT 1
    `, [eventId]);

    const event = result.rows[0];
    if (!event) throw new Error('Event not found');

    const maxCapacity = event.max_capacity == null ? null : Number(event.max_capacity);
    const generated = Number(event.total_generated_invitations || 0);
    const sent = Number(event.total_sent_invitations || 0);
    return {
      max_capacity: maxCapacity,
      total_generated_invitations: generated,
      total_sent_invitations: sent,
      remaining_invitations: maxCapacity == null ? null : Math.max(maxCapacity - generated, 0)
    };
  },

  async assertCapacity(eventId, needed = 1, client = db) {
    const capacity = await this.getCapacity(eventId, client);
    console.log('[INVITATION-CAPACITY] Capacity result:', { eventId, needed, capacity });
    if (capacity.remaining_invitations !== null && capacity.remaining_invitations < needed) {
      const error = new Error('Event capacity is full. No more invitations are available for this event.');
      error.statusCode = 409;
      error.capacity = capacity;
      throw error;
    }
    return capacity;
  },

  async getGuestInvitationFairnessStats(eventId, requesterEventParticipantId = null, client = db) {
    await this.ensureSchema(client);
    const result = await client.query(`
      WITH student_participants AS (
        SELECT ep.eventparticipant_id
        FROM event_participants ep
        JOIN people_types pt ON pt.id = ep.type_id
        WHERE ep.event_id = $1
          AND pt.table_name = 'students'
      ),
      approved_guest_requests AS (
        SELECT
          r.requester_eventparticipant_id,
          r.approved_invitation_id,
          COALESCE(i.quantity, 1)::int AS invitation_quantity
        FROM invitation_requests r
        LEFT JOIN invitations i ON i.id = r.approved_invitation_id
        WHERE r.event_id = $1
          AND r.status = 'APPROVED'
          AND r.approved_invitation_id IS NOT NULL
          AND r.requester_eventparticipant_id IS NOT NULL
      ),
      generated AS (
        SELECT COALESCE(SUM(quantity), 0)::int AS total_generated_invitations
        FROM invitations
        WHERE event_id = $1
      )
      SELECT
        e.max_capacity,
        COALESCE(g.total_generated_invitations, 0)::int AS total_generated_invitations,
        COUNT(DISTINCT sp.eventparticipant_id)::int AS total_assigned_students,
        COALESCE(SUM(agr.invitation_quantity), 0)::int AS total_approved_guest_invitations,
        COUNT(DISTINCT agr.requester_eventparticipant_id)::int AS students_with_guest_invitation,
        (
          COUNT(DISTINCT sp.eventparticipant_id)
          - COUNT(DISTINCT agr.requester_eventparticipant_id)
        )::int AS students_without_guest_invitation,
        EXISTS (
          SELECT 1
          FROM approved_guest_requests requester_agr
          WHERE requester_agr.requester_eventparticipant_id = $2
        ) AS requester_has_guest_invitation
      FROM events e
      CROSS JOIN generated g
      LEFT JOIN student_participants sp ON TRUE
      LEFT JOIN approved_guest_requests agr
        ON agr.requester_eventparticipant_id = sp.eventparticipant_id
      WHERE e.id = $1
      GROUP BY e.id, g.total_generated_invitations
      LIMIT 1
    `, [eventId, requesterEventParticipantId]);

    const stats = result.rows[0];
    if (!stats) throw new Error('Event not found');
    const maxCapacity = stats.max_capacity == null ? null : Number(stats.max_capacity);
    const generated = Number(stats.total_generated_invitations || 0);

    return {
      max_capacity: maxCapacity,
      total_assigned_students: Number(stats.total_assigned_students || 0),
      total_generated_invitations: generated,
      total_approved_guest_invitations: Number(stats.total_approved_guest_invitations || 0),
      remaining_invitations: maxCapacity == null ? null : Math.max(maxCapacity - generated, 0),
      students_with_guest_invitation: Number(stats.students_with_guest_invitation || 0),
      students_without_guest_invitation: Number(stats.students_without_guest_invitation || 0),
      requester_has_guest_invitation: Boolean(stats.requester_has_guest_invitation)
    };
  },

  async assertFairGuestInvitationCapacity(eventId, requesterEventParticipantId, client = db) {
    const stats = await this.getGuestInvitationFairnessStats(eventId, requesterEventParticipantId, client);

    if (stats.requester_has_guest_invitation) {
      const error = new Error('You already have an approved guest or parent invitation for this event.');
      error.statusCode = 409;
      error.capacity = stats;
      throw error;
    }

    if (stats.remaining_invitations !== null) {
      if (stats.remaining_invitations < 1) {
        const error = new Error('Event capacity is full. No more invitations are available for this event.');
        error.statusCode = 409;
        error.capacity = stats;
        throw error;
      }

      const studentsStillNeedingGuestAfterApproval = Math.max(stats.students_without_guest_invitation - 1, 0);
      const remainingAfterApproval = stats.remaining_invitations - 1;
      if (remainingAfterApproval < studentsStillNeedingGuestAfterApproval) {
        const error = new Error('This request cannot be approved because the remaining invitation capacity must be protected for students who do not yet have a guest or parent invitation.');
        error.statusCode = 409;
        error.capacity = stats;
        throw error;
      }
    }

    return stats;
  },

  async listEvents() {
    await this.ensureSchema();
    const result = await db.query(`
      SELECT
        e.*,
        COALESCE(SUM(i.quantity), 0)::int AS total_generated_invitations,
        COALESCE(SUM(i.quantity), 0)::int AS total_sent_invitations,
        CASE
          WHEN e.max_capacity IS NULL THEN NULL
          ELSE GREATEST(e.max_capacity - COALESCE(SUM(i.quantity), 0), 0)::int
        END AS remaining_invitations
      FROM events e
      LEFT JOIN invitations i ON i.event_id = e.id
      WHERE e.status = 'active' AND e.event_date >= CURRENT_DATE
      GROUP BY e.id
      ORDER BY e.event_date ASC
    `);
    return result.rows;
  },

  async listSentParticipants(eventId, filters = {}) {
    const capacity = await this.getCapacity(eventId);
    const params = [eventId];
    let typeSql = '';
    if (filters.type && filters.type !== 'all') {
      params.push(filters.type);
      typeSql = ` AND (
        LOWER(pt.table_name) = LOWER($${params.length})
        OR LOWER(pt.type_name) = LOWER($${params.length})
        OR LOWER(REGEXP_REPLACE(pt.type_name, '[^a-zA-Z0-9]+', '_', 'g')) = LOWER($${params.length})
      )`;
    }
    const result = await db.query(`
      SELECT
        ep.eventparticipant_id,
        ${loginUsernameSql} AS username,
        pt.type_name AS role,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
        COALESCE(s.email, g.email) AS email,
        COALESCE(i.comm_status, 'NOT_SENT') AS invitation_status,
        latest_delivery.error_message AS invitation_error,
        i.id AS invitation_id,
        i.created_at AS invitation_created_at
      FROM event_participants ep
      JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      LEFT JOIN LATERAL (
        SELECT id, comm_status, created_at
        FROM invitations
        WHERE eventparticipant_id = ep.eventparticipant_id
        ORDER BY created_at DESC NULLS LAST
        LIMIT 1
      ) i ON TRUE
      LEFT JOIN LATERAL (
        SELECT error_message
        FROM invitation_deliveries
        WHERE invitation_id = i.id
        ORDER BY sent_at DESC
        LIMIT 1
      ) latest_delivery ON TRUE
      WHERE ep.event_id = $1
        AND ep.status = 'eligible'
        ${typeSql}
      ORDER BY COALESCE(s.full_name, g.guest_name, ep.user_id) ASC
    `, params);

    return { capacity, participants: result.rows };
  },

  async getInvitationRequestReport(eventId) {
    await this.ensureSchema();
    const capacity = await this.getCapacity(eventId);
    const summaryResult = await db.query(`
      SELECT
        COUNT(*)::int AS total_requests,
        COUNT(*) FILTER (WHERE payment_status = 'PAID')::int AS paid_requests,
        COUNT(*) FILTER (WHERE status = 'PAID')::int AS awaiting_admin_approval,
        COUNT(*) FILTER (WHERE status = 'APPROVED' AND payment_status = 'PAID')::int AS generated_paid_invitations,
        COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected_requests,
        COUNT(*) FILTER (WHERE payment_status = 'FAILED')::int AS failed_payments,
        COALESCE(SUM(payment_amount) FILTER (WHERE payment_status = 'PAID'), 0)::numeric AS total_earned
      FROM invitation_requests
      WHERE event_id = $1
    `, [eventId]);
    const paymentsResult = await db.query(`
      SELECT
        p.*,
        r.receiver_name,
        r.relationship,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS requester_name
      FROM invitation_payments p
      LEFT JOIN invitation_requests r ON r.id = p.request_id
      LEFT JOIN event_participants ep ON ep.eventparticipant_id = r.requester_eventparticipant_id
      LEFT JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      WHERE p.event_id = $1
      ORDER BY p.created_at DESC
    `, [eventId]);

    return {
      capacity,
      summary: {
        ...summaryResult.rows[0],
        total_earned: Number(summaryResult.rows[0]?.total_earned || 0)
      },
      payments: paymentsResult.rows
    };
  },

  async getParticipantInvitationSummary(eventId) {
    const capacity = await this.getCapacity(eventId);
    const result = await db.query(`
      SELECT
        ep.eventparticipant_id,
        ${loginUsernameSql} AS username,
        pt.type_name AS role,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
        COALESCE(s.email, g.email) AS email,
        COALESCE((
          SELECT SUM(i.quantity)::int
          FROM invitations i
          LEFT JOIN invitation_requests req ON req.approved_eventparticipant_id = i.eventparticipant_id AND req.event_id = i.event_id
          WHERE i.event_id = ep.event_id
            AND (
              i.eventparticipant_id = ep.eventparticipant_id
              OR req.requester_eventparticipant_id = ep.eventparticipant_id
            )
        ), 0) AS total_invitations_generated,
        COALESCE((
          SELECT COUNT(*)::int
          FROM invitation_requests req
          WHERE req.event_id = ep.event_id
            AND req.requester_eventparticipant_id = ep.eventparticipant_id
        ), 0) AS total_invitations_requested,
        COALESCE((
          SELECT SUM(i.quantity)::int
          FROM invitations i
          LEFT JOIN invitation_requests req ON req.approved_eventparticipant_id = i.eventparticipant_id AND req.event_id = i.event_id
          WHERE i.event_id = ep.event_id
            AND (
              i.eventparticipant_id = ep.eventparticipant_id
              OR req.requester_eventparticipant_id = ep.eventparticipant_id
            )
            AND i.comm_status = 'SENT'
        ), 0) AS total_invitations_sent,
        COALESCE((
          SELECT SUM(i.quantity)::int
          FROM invitations i
          LEFT JOIN invitation_requests req ON req.approved_eventparticipant_id = i.eventparticipant_id AND req.event_id = i.event_id
          WHERE i.event_id = ep.event_id
            AND (
              i.eventparticipant_id = ep.eventparticipant_id
              OR req.requester_eventparticipant_id = ep.eventparticipant_id
            )
            AND COALESCE(i.comm_status, 'PENDING') <> 'SENT'
        ), 0) AS total_invitations_pending
      FROM event_participants ep
      JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      LEFT JOIN invitations i ON i.eventparticipant_id = ep.eventparticipant_id AND i.event_id = ep.event_id
      WHERE ep.event_id = $1
      GROUP BY ep.eventparticipant_id, ep.event_id, pt.table_name, pt.type_name, ep.user_id, ep.guest_ref_id, s.full_name, g.guest_name, s.email, g.email
      ORDER BY COALESCE(s.full_name, g.guest_name, ep.user_id) ASC
    `, [eventId]);

    return {
      capacity,
      participants: result.rows
    };
  },

  async resendParticipantInvitation(eventId, eventParticipantId) {
    const capacity = await this.getCapacity(eventId);

    // Check if this participant already has an invitation record in the DB
    const existingInv = await db.query(`
      SELECT id FROM invitations
      WHERE eventparticipant_id = $1
      LIMIT 1
    `, [eventParticipantId]);

    if (existingInv.rowCount === 0) {
      // No invitation yet — generate 2 on-the-fly (participant + guest), same as autoGenerateForEvent
      console.log(`[RESEND] No invitation found for ep ${eventParticipantId} — auto-generating invitations first`);

      // Check capacity before generating
      if (capacity.remaining_invitations === 0) {
        const err = new Error('Event capacity is full. Cannot generate a new invitation for this participant.');
        err.statusCode = 409;
        err.capacity = capacity;
        throw err;
      }

      // Fetch participant info to generate the invitations
      const epRes = await db.query(`
        SELECT
          ep.eventparticipant_id,
          ep.event_id,
          pt.type_name,
          sa.seat_group_id,
          sg.name AS seat_group_name
        FROM event_participants ep
        JOIN people_types pt ON pt.id = ep.type_id
        LEFT JOIN seat_assignments sa ON sa.eventparticipant_id = ep.eventparticipant_id AND sa.event_id = ep.event_id
        LEFT JOIN seat_groups sg ON sg.id = sa.seat_group_id
        WHERE ep.eventparticipant_id = $1
          AND ep.event_id = $2
          AND ep.status = 'eligible'
        LIMIT 1
      `, [eventParticipantId, eventId]);

      if (epRes.rowCount === 0) {
        const err = new Error('Participant not found or not eligible for this event. Cannot generate invitation.');
        err.statusCode = 404;
        throw err;
      }

      const ep = epRes.rows[0];
      const crypto = require('crypto');

      // Generate 2 invitations: index 0 = participant themselves, index 1 = their guest
      // This matches the same logic as autoGenerateForEvent (invitationsPerParticipant = 2)
      const invitationsPerParticipant = 2;
      for (let g = 0; g < invitationsPerParticipant; g++) {
        const attendeeType = g === 0 ? (ep.type_name || 'Graduate') : 'Guest';
        const token = crypto.randomBytes(32).toString('hex');
        let seatId = null;

        if (ep.seat_group_name) {
          const seatRes = await db.query(`
            SELECT id FROM seats
            WHERE event_id = $1
              AND zone = $2
              AND status = 'Available'
            ORDER BY seat_number, id
            LIMIT 1
          `, [eventId, ep.seat_group_name]);
          if (seatRes.rowCount > 0) {
            seatId = seatRes.rows[0].id;
            await db.query("UPDATE seats SET status = 'Occupied' WHERE id = $1", [seatId]);
          }
        }

        await db.query(`
          INSERT INTO invitations (id, event_id, eventparticipant_id, seat_id, seat_group_id, attendee_type, qr_token, quantity, status, comm_status)
          VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, 1, 'ACTIVE', 'PENDING')
        `, [eventId, eventParticipantId, seatId, ep.seat_group_id || null, attendeeType, token]);
      }

      console.log(`[RESEND] Auto-generated ${invitationsPerParticipant} invitations for ep ${eventParticipantId}`);
    }

    // Now send/resend the invitation email
    const sent = await InvitationEmailService.resendParticipantInvitation(eventParticipantId);
    if ((sent.sent || 0) === 0) {
      return { ...sent, capacity };
    }

    const invitation = await db.query(`
      SELECT id
      FROM invitations
      WHERE event_id = $1
        AND eventparticipant_id = $2
      ORDER BY created_at DESC NULLS LAST
      LIMIT 1
    `, [eventId, eventParticipantId]);

    await db.query(`
      INSERT INTO invitation_deliveries (event_id, invitation_id, eventparticipant_id, delivery_type, status)
      VALUES ($1, $2, $3, 'RESEND', 'SENT')
    `, [eventId, invitation.rows[0]?.id || null, eventParticipantId]);

    return {
      sent: sent.sent,
      capacity: await this.getCapacity(eventId)
    };
  },


  async findRequesterParticipant(userId, eventId, client = db) {
    const result = await client.query(`
      SELECT
        ep.eventparticipant_id,
        ep.user_id,
        ep.guest_ref_id,
        pt.type_name AS role,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS full_name,
        COALESCE(s.email, g.email) AS email
      FROM users u
      JOIN event_participants ep ON TRUE
      JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      WHERE u.id = $1
        AND ep.event_id = $2
        AND u.username = (${loginUsernameSql})
        AND ep.status = 'eligible'
      LIMIT 1
    `, [userId, eventId]);
    return result.rows[0];
  },

  buildPaymentPayload({ requestId, paymentRequestId, referenceId, invoiceId, amount, currency, accountNo }) {
    const timestamp = new Date().toISOString();
    return {
      schemaVersion: '1.0',
      requestId: paymentRequestId,
      timestamp,
      channelName: process.env.PAYMENT_CHANNEL_NAME || 'WEB',
      serviceName: process.env.PAYMENT_SERVICE_NAME || 'API_PURCHASE',
      serviceParams: {
        merchantUid: process.env.PAYMENT_MERCHANT_UID || 'M0910291',
        apiUserId: process.env.PAYMENT_API_USER_ID || '1000416',
        apiKey: process.env.PAYMENT_API_KEY || 'API-675418888AHX',
        paymentMethod: process.env.PAYMENT_METHOD || 'mwallet_account',
        payerInfo: {
          accountNo
        },
        transactionInfo: {
          referenceId,
          invoiceId,
          amount,
          currency,
          description: process.env.INVITATION_PAYMENT_DESCRIPTION || 'Additional invitation'
        }
      }
    };
  },

  async processRequestPayment({ requestId, eventId, userId, accountNo }) {
    const amount = getPaymentAmount();
    const currency = getPaymentCurrency();
    const evcPlusAccountNo = buildEvCPlusAccountNo(accountNo);
    const paymentRequestId = `${Date.now()}${crypto.randomInt(100, 999)}`;
    const referenceId = `${Date.now()}${crypto.randomInt(1000, 9999)}`;
    const invoiceId = `${Date.now()}${crypto.randomInt(1000, 9999)}`;
    const payload = this.buildPaymentPayload({
      requestId,
      paymentRequestId,
      referenceId,
      invoiceId,
      amount,
      currency,
      accountNo: evcPlusAccountNo
    });
    const paymentUrl = process.env.PAYMENT_API_URL || DEFAULT_PAYMENT_API_URL;

    console.log('[INVITATION-PAYMENT] Starting EVC Plus payment:', {
      requestId,
      eventId,
      userId,
      amount,
      currency,
      accountNo: evcPlusAccountNo,
      paymentUrl
    });
    console.log('[INVITATION-PAYMENT] Payload sent to gateway:', JSON.stringify(payload, null, 2));

    let responseData;
    let success = false;
    try {
      const response = await fetch(paymentUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(120000)
      });
      const responseText = await response.text();
      try {
        responseData = responseText ? JSON.parse(responseText) : {};
      } catch (error) {
        responseData = { raw: responseText };
      }
      success = response.ok && isPaymentSuccessful(responseData);
      console.log('[INVITATION-PAYMENT] Strict EVC Plus verification result:', {
        requestId,
        httpStatus: response.status,
        success,
        response: responseData
      });
    } catch (error) {
      console.error('[INVITATION-PAYMENT] ❌ EVC Plus Gateway HTTP request failed:', { requestId, error: error.message });
      success = false;
      responseData = { error: error.message || 'Payment gateway request failed.' };
    }

    await db.query(`
      INSERT INTO invitation_payments (
        request_id, event_id, payer_user_id, amount, currency, account_no,
        reference_id, invoice_id, status, gateway_response
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
    `, [
      requestId,
      eventId,
      userId,
      amount,
      currency,
      payload.serviceParams.payerInfo.accountNo,
      payload.serviceParams.transactionInfo.referenceId,
      payload.serviceParams.transactionInfo.invoiceId,
      success ? 'PAID' : 'FAILED',
      JSON.stringify(responseData || {})
    ]);

    return {
      success,
      status: success ? 'PAID' : 'FAILED',
      amount,
      currency,
      referenceId: payload.serviceParams.transactionInfo.referenceId,
      invoiceId: payload.serviceParams.transactionInfo.invoiceId,
      response: responseData
    };
  },

  async createRequest(userId, { event_id, receiver_type, receiver_name, relationship, accept_payment, payer_account_no }) {
    await this.ensureSchema();
    console.log('[INVITATION-REQUEST] Validating graduate paid request:', { userId, event_id, receiver_name });
    const cleanReceiverType = String(receiver_type || '').trim();
    const cleanReceiverName = String(receiver_name || '').trim();
    const cleanRelationship = String(relationship || '').trim();
    const missingFields = [
      !event_id ? 'event' : null,
      !cleanReceiverType ? 'receiver type' : null,
      !cleanReceiverName ? 'receiver name' : null,
      !cleanRelationship ? 'relationship' : null
    ].filter(Boolean);

    if (missingFields.length > 0) {
      console.warn('[INVITATION-REQUEST] Required fields missing:', { userId, missingFields });
      const error = new Error(`${missingFields.join(', ')} ${missingFields.length === 1 ? 'is' : 'are'} required.`);
      error.statusCode = 400;
      throw error;
    }
    const requester = await this.findRequesterParticipant(userId, event_id);
    if (!requester) {
      const error = new Error('Participant record not found for this event.');
      error.statusCode = 404;
      throw error;
    }
    if (!accept_payment) {
      const error = new Error(`Additional invitations cost ${getPaymentAmount()} ${getPaymentCurrency()}. Please accept payment before requesting.`);
      error.statusCode = 400;
      throw error;
    }
    buildEvCPlusAccountNo(payer_account_no);
    await this.assertCapacity(event_id, 1);

    const result = await db.query(`
      INSERT INTO invitation_requests (
        event_id,
        requester_user_id,
        requester_eventparticipant_id,
        receiver_type,
        receiver_name,
        relationship,
        status,
        payment_status,
        payment_amount,
        payment_currency
      )
      VALUES ($1, $2, $3, $4, $5, $6, 'PAYMENT_PENDING', 'PENDING', $7, $8)
      RETURNING *
    `, [
      event_id,
      userId,
      requester.eventparticipant_id,
      cleanReceiverType,
      cleanReceiverName,
      cleanRelationship,
      getPaymentAmount(),
      getPaymentCurrency()
    ]);
    const request = result.rows[0];
    console.log('[INVITATION-REQUEST] Request row created, processing payment:', { requestId: request.id, event_id });

    const payment = await this.processRequestPayment({
      requestId: request.id,
      eventId: event_id,
      userId,
      accountNo: payer_account_no
    });

    await db.query(`
      UPDATE invitation_requests
      SET payment_status = $2::varchar,
          payment_amount = $3::numeric,
          payment_currency = $4::varchar,
          payment_reference = $5::varchar,
          payment_invoice = $6::varchar,
          payment_response = $7::jsonb,
          paid_at = CASE WHEN $2::text = 'PAID' THEN CURRENT_TIMESTAMP ELSE paid_at END,
          status = CASE WHEN $2::text = 'PAID' THEN 'PAID' ELSE 'PAYMENT_FAILED' END,
          admin_message = CASE WHEN $2::text = 'PAID' THEN 'Payment received. Waiting for admin approval.' ELSE 'Payment failed or balance is insufficient.' END,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [
      request.id,
      payment.status,
      payment.amount,
      payment.currency,
      payment.referenceId,
      payment.invoiceId,
      JSON.stringify(payment.response || {})
    ]);

    if (!payment.success) {
      await ActivityLogService.log({
        actorUserId: userId,
        actionType: 'INVITATION_PAYMENT_FAILED',
        entityType: 'invitation_requests',
        entityId: request.id,
        description: `Payment failed for invitation request: ${cleanReceiverName}`,
        metadata: { event_id, payment }
      });
      const gatewayMsg = 
        payment.response?.params?.description ||
        payment.response?.responseMsg ||
        payment.response?.error ||
        'Payment failed or balance is insufficient. Invitation was not generated.';
      const error = new Error(gatewayMsg);
      error.statusCode = 402;
      throw error;
    }

    await ActivityLogService.log({
      actorUserId: userId,
      actionType: 'INVITATION_REQUEST_PAID',
      entityType: 'invitation_requests',
      entityId: request.id,
      description: `Paid invitation request created for ${cleanReceiverName}`,
      metadata: { event_id, payment_status: payment.status, amount: payment.amount, currency: payment.currency }
    });

    console.log('[INVITATION-REQUEST] Paid request is waiting for admin approval:', { requestId: request.id });
    const updated = await this.getRequestDetails(request.id);
    return {
      ...updated,
      payment,
      message: 'Payment received. Your request is waiting for admin approval.'
    };
  },

  async listRequests(eventId) {
    await this.ensureSchema();
    const result = await db.query(`
      SELECT
        r.*,
        e.event_name,
        e.event_date,
        e.location,
        pt.type_name AS requester_role,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS requester_name,
        COALESCE(s.email, g.email) AS requester_email,
        COALESCE((
          SELECT SUM(i.quantity)::int
          FROM invitations i
          LEFT JOIN invitation_requests req ON req.approved_eventparticipant_id = i.eventparticipant_id AND req.event_id = i.event_id
          WHERE i.event_id = r.event_id
            AND (
              i.eventparticipant_id = r.requester_eventparticipant_id
              OR req.requester_eventparticipant_id = r.requester_eventparticipant_id
            )
        ), 0) AS generated_invitations_count,
        COALESCE((
          SELECT COUNT(*)::int
          FROM invitation_requests req
          WHERE req.event_id = r.event_id
            AND req.requester_eventparticipant_id = r.requester_eventparticipant_id
        ), 0) AS requested_invitations_count
      FROM invitation_requests r
      JOIN events e ON e.id = r.event_id
      LEFT JOIN event_participants ep ON ep.eventparticipant_id = r.requester_eventparticipant_id
      LEFT JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      WHERE r.event_id = $1
      ORDER BY r.created_at DESC
    `, [eventId]);
    return result.rows;
  },

  async getRequestDetails(requestId) {
    await this.ensureSchema();
    const result = await db.query(`
      SELECT
        r.*,
        e.event_name,
        e.event_date,
        e.location,
        e.max_capacity,
        pt.type_name AS requester_role,
        ep.user_id AS requester_participant_ref,
        ep.eventparticipant_id AS requester_eventparticipant_id,
        COALESCE(s.full_name, g.guest_name, ep.user_id) AS requester_name,
        COALESCE(s.email, g.email) AS requester_email,
        COALESCE(s.phone, g.phone) AS requester_phone
      FROM invitation_requests r
      JOIN events e ON e.id = r.event_id
      LEFT JOIN event_participants ep ON ep.eventparticipant_id = r.requester_eventparticipant_id
      LEFT JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN students s ON pt.table_name = 'students' AND s.student_id = ep.user_id
      LEFT JOIN guests g ON pt.table_name = 'guests' AND g.guest_id = ep.guest_ref_id
      WHERE r.id = $1
      LIMIT 1
    `, [requestId]);
    return result.rows[0];
  },

  async approveRequest(requestId, actorUserId = null) {
    await this.ensureSchema();
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await this.ensureSchema(client);

      const requestResult = await client.query(`
        SELECT *
        FROM invitation_requests
        WHERE id = $1
        FOR UPDATE
      `, [requestId]);
      const request = requestResult.rows[0];
      if (!request) {
        const error = new Error('Invitation request not found');
        error.statusCode = 404;
        throw error;
      }
      if (request.status !== 'PAID' || request.payment_status !== 'PAID') {
        const error = new Error('Only paid invitation requests can be approved.');
        error.statusCode = 400;
        throw error;
      }
      if (request.approved_invitation_id) {
        const error = new Error('Invitation request has already been processed');
        error.statusCode = 400;
        throw error;
      }
      await client.query('SELECT id FROM events WHERE id = $1 FOR UPDATE', [request.event_id]);

      const rejectRequest = async (message, capacity = null) => {
        const requester = await this.findRequesterParticipant(request.requester_user_id, request.event_id, client);
        if (requester?.email) {
          await CommunicationService.sendNotification(
            requester.email,
            'Additional Invitation Request Update',
            message
          );
        }
        await client.query(`
          UPDATE invitation_requests
          SET status = 'REJECTED',
              admin_message = $2,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
        `, [requestId, message]);
        await client.query('COMMIT');
        return {
          approved: false,
          message,
          capacity
        };
      };

      const requester = await this.findRequesterParticipant(request.requester_user_id, request.event_id, client);
      if (!requester) {
        const error = new Error('Participant record not found for this event.');
        error.statusCode = 404;
        throw error;
      }

      await this.assertCapacity(request.event_id, 1, client);

      if (!requester?.email) {
        const error = new Error('Requester email is required to send the additional invitation');
        error.statusCode = 400;
        throw error;
      }

      const typeResult = await client.query(`
        SELECT id, type_name
        FROM people_types
        WHERE table_name = 'guests'
        ORDER BY CASE WHEN LOWER(type_name) = 'guests' THEN 0 ELSE 1 END, type_name
        LIMIT 1
      `);
      const guestType = typeResult.rows[0];
      if (!guestType) throw new Error('Guest participant type is not configured.');

      const guestResult = await client.query(
        'INSERT INTO guests (guest_name, email) VALUES ($1, $2) RETURNING guest_id, guest_name, email',
        [request.receiver_name, requester.email]
      );
      const guest = guestResult.rows[0];

      const participantResult = await client.query(`
        INSERT INTO event_participants (event_id, user_id, type_id, status, guest_ref_id, reason)
        VALUES ($1, $2, $3, 'eligible', $4, $5)
        RETURNING eventparticipant_id
      `, [
        request.event_id,
        String(guest.guest_id),
        guestType.id,
        guest.guest_id,
        `Additional invitation request ${request.id}`
      ]);
      const eventParticipantId = participantResult.rows[0].eventparticipant_id;

      const seatGroupName = `${guestType.type_name || 'Guest'} Registry`;
      const existingSeatGroup = await client.query(`
        SELECT id
        FROM seat_groups
        WHERE event_id = $1
          AND LOWER(name) = LOWER($2)
        ORDER BY created_at DESC NULLS LAST
        LIMIT 1
      `, [request.event_id, seatGroupName]);
      let seatGroupId = existingSeatGroup.rows[0]?.id;

      if (!seatGroupId) {
        const seatGroupResult = await client.query(`
          INSERT INTO seat_groups (event_id, name, target_type, description)
          VALUES ($1, $2, 'Guest', $3)
          RETURNING id
        `, [
          request.event_id,
          seatGroupName,
          `Auto-managed seat group for approved ${guestType.type_name || 'guest'} invitations.`
        ]);
        seatGroupId = seatGroupResult.rows[0]?.id;
      }

      if (seatGroupId) {
        await client.query(
          'DELETE FROM seat_assignments WHERE event_id = $1 AND eventparticipant_id = $2',
          [request.event_id, eventParticipantId]
        );
        await client.query(`
          INSERT INTO seat_assignments (event_id, seat_group_id, eventparticipant_id)
          VALUES ($1, $2, $3)
        `, [request.event_id, seatGroupId, eventParticipantId]);
      }

      await this.assertCapacity(request.event_id, 1, client);
      const token = crypto.randomBytes(32).toString('hex');
      const invitationResult = await client.query(`
        INSERT INTO invitations (id, event_id, eventparticipant_id, seat_group_id, qr_token, quantity, status, comm_status)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, 1, 'ACTIVE', 'PENDING')
        RETURNING id
      `, [request.event_id, eventParticipantId, seatGroupId || null, token]);
      const invitationId = invitationResult.rows[0].id;

      const username = `GUEST-${guest.guest_id}`;
      const password = generateNumericPassword();
      const passwordHash = await bcrypt.hash(password, 10);
      await client.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS generated_password VARCHAR(150)');
      await client.query('ALTER TABLE users ALTER COLUMN generated_password TYPE VARCHAR(150)');
      const existingUser = await client.query(
        'SELECT id FROM users WHERE username = $1 ORDER BY created_at DESC NULLS LAST LIMIT 1',
        [username]
      );

      if (existingUser.rows[0]) {
        await client.query(`
          UPDATE users
          SET password_hash = $1,
              generated_password = $2,
              role = 'Guest',
              is_active = TRUE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $3
        `, [passwordHash, password, existingUser.rows[0].id]);
      } else {
        await client.query(`
          INSERT INTO users (id, username, password_hash, generated_password, role, is_active)
          VALUES (gen_random_uuid(), $1, $2, $3, 'Guest', TRUE)
        `, [username, passwordHash, password]);
      }

      const eventResult = await client.query('SELECT event_name, event_date, location FROM events WHERE id = $1', [request.event_id]);
      const event = eventResult.rows[0];
      const { date, time } = formatEventDate(event.event_date);
      const success = await CommunicationService.sendEmail(
        requester.email,
        `Additional Invitation Approved: ${event.event_name}`,
        {
          fullName: request.receiver_name,
          participantTypeName: request.receiver_type || guestType.type_name,
          eventName: event.event_name,
          eventDate: date,
          eventTime: time,
          eventLocation: event.location,
          qrTokens: [token],
          qty: 1,
          groupName: 'Additional Invitation',
          portalCredential: { username, password }
        }
      );

      await client.query(
        "UPDATE invitations SET comm_status = $1 WHERE id = $2",
        [success ? 'SENT' : 'FAILED', invitationId]
      );
      if (success) {
        await client.query(`
          INSERT INTO invitation_deliveries (event_id, invitation_id, eventparticipant_id, delivery_type, status)
          VALUES ($1, $2, $3, 'REQUEST_APPROVAL', 'SENT')
        `, [request.event_id, invitationId, eventParticipantId]);
      }

      await client.query(`
        UPDATE invitation_requests
        SET status = $1,
            admin_message = $2,
            approved_eventparticipant_id = $3,
            approved_invitation_id = $4,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
      `, [
        success ? 'APPROVED' : 'FAILED',
        success ? 'Invitation sent successfully.' : 'Invitation could not be emailed.',
        eventParticipantId,
        invitationId,
        requestId
      ]);

      await ActivityLogService.log({
        actorUserId,
        actionType: success ? 'INVITATION_REQUEST_APPROVED' : 'INVITATION_REQUEST_FAILED',
        entityType: 'invitation_requests',
        entityId: requestId,
        description: success ? `Invitation request approved: ${request.receiver_name}` : `Invitation request failed: ${request.receiver_name}`,
        metadata: { event_id: request.event_id, invitation_id: invitationId }
      }, client);

      await client.query('COMMIT');
      return {
        approved: success,
        message: success ? 'Invitation sent successfully.' : 'Invitation could not be emailed.',
        credential: { username, password },
        capacity: await this.getCapacity(request.event_id)
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async rejectRequest(requestId, actorUserId = null, adminMessage = null) {
    await this.ensureSchema();
    const message = String(adminMessage || '').trim() || 'Invitation request rejected by admin.';
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await this.ensureSchema(client);

      const requestResult = await client.query(`
        SELECT *
        FROM invitation_requests
        WHERE id = $1
        FOR UPDATE
      `, [requestId]);
      const request = requestResult.rows[0];
      if (!request) {
        const error = new Error('Invitation request not found');
        error.statusCode = 404;
        throw error;
      }
      if (['APPROVED', 'REJECTED'].includes(request.status)) {
        const error = new Error('Invitation request has already been processed');
        error.statusCode = 400;
        throw error;
      }

      await client.query(`
        UPDATE invitation_requests
        SET status = 'REJECTED',
            admin_message = $2,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [requestId, message]);

      await ActivityLogService.log({
        actorUserId,
        actionType: 'INVITATION_REQUEST_REJECTED',
        entityType: 'invitation_requests',
        entityId: requestId,
        description: `Invitation request rejected: ${request.receiver_name}`,
        metadata: {
          event_id: request.event_id,
          payment_status: request.payment_status,
          reason: message
        }
      }, client);

      console.log('[INVITATION-REQUEST] Request rejected by admin:', {
        requestId,
        actorUserId,
        paymentStatus: request.payment_status,
        message
      });

      await client.query('COMMIT');
      return {
        rejected: true,
        message,
        payment_status: request.payment_status
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = InvitationManagementService;
