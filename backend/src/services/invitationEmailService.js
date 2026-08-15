const db = require('../config/database');
const CommunicationService = require('./communicationService');
const ActivityLogService = require('./activityLogService');

async function ensureDeliverySchema() {
  await db.query(`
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
  await db.query('ALTER TABLE invitation_deliveries ADD COLUMN IF NOT EXISTS error_message TEXT');
}

/**
 * Service to handle automatic email dispatch after invitation generation.
 */
const InvitationEmailService = {
  /**
   * Sends emails for invitations that still need delivery for a specific event.
   * @param {string} eventId - The UUID of the event
   * @returns {Promise<number>} - Number of successfully sent emails
   */
  async sendInvitations(eventId) {
    console.log(`[DEBUG-EMAIL] Called sendInvitations for event: ${eventId}`);
    console.log(`[EMAIL-SERVICE] Checking for pending/failed invitations for Event: ${eventId}`);
    await ensureDeliverySchema();

    // 1. Unblock any previously blocked invitations if event capacity has increased or max_capacity is null
    try {
      await db.query(`
        UPDATE invitations unblock_i
        SET comm_status = 'PENDING'
        FROM (
          SELECT
            i.id,
            e.max_capacity,
            SUM(i.quantity) OVER (PARTITION BY i.event_id ORDER BY i.created_at ASC NULLS LAST, i.id) AS capacity_position
          FROM invitations i
          JOIN events e ON e.id = i.event_id
          WHERE i.event_id = $1
        ) ranked
        WHERE unblock_i.id = ranked.id
          AND unblock_i.comm_status = 'BLOCKED_CAPACITY'
          AND (ranked.max_capacity IS NULL OR ranked.capacity_position <= ranked.max_capacity)
      `, [eventId]);

      // 2. Mark any invitations overflowing current max capacity as BLOCKED_CAPACITY
      await db.query(`
        UPDATE invitations overflow_i
        SET comm_status = 'BLOCKED_CAPACITY'
        FROM (
          SELECT
            i.id,
            e.max_capacity,
            SUM(i.quantity) OVER (PARTITION BY i.event_id ORDER BY i.created_at ASC NULLS LAST, i.id) AS capacity_position
          FROM invitations i
          JOIN events e ON e.id = i.event_id
          WHERE i.event_id = $1
            AND e.max_capacity IS NOT NULL
        ) ranked
        WHERE overflow_i.id = ranked.id
          AND COALESCE(overflow_i.comm_status, 'PENDING') IN ('PENDING', 'FAILED')
          AND ranked.capacity_position > ranked.max_capacity
      `, [eventId]);
    } catch (unblockErr) {
      console.warn('[EMAIL-SERVICE] Non-fatal error during capacity unblock check:', unblockErr.message);
    }

    // 3. Fetch deliverable invitations with student/guest and event details.
    const query = `
      SELECT *
      FROM (
        SELECT 
          i.id as invitation_id,
          i.eventparticipant_id,
          i.attendee_type,
          i.comm_status,
          i.qr_token,
          se.seat_number,
          se.zone as seat_group_name,
          COALESCE(s.email, g.email) as email,
          COALESCE(s.full_name, g.guest_name) as full_name,
          pt.type_name,
          pt.table_name,
          e.event_name,
          e.event_date,
          e.location,
          e.max_capacity,
          SUM(i.quantity) OVER (PARTITION BY i.event_id ORDER BY i.created_at ASC NULLS LAST, i.id) AS capacity_position
        FROM invitations i
        JOIN event_participants ep ON i.eventparticipant_id = ep.eventparticipant_id
        JOIN people_types pt ON ep.type_id = pt.id
        LEFT JOIN students s
          ON pt.table_name = 'students'
         AND (LOWER(TRIM(ep.user_id::text)) = LOWER(TRIM(s.student_id::text)))
        LEFT JOIN guests g
          ON (pt.table_name = 'guests' AND ep.guest_ref_id = g.guest_id)
          OR (pt.table_name = 'guests' AND LOWER(TRIM(ep.user_id::text)) = LOWER(TRIM(g.guest_id::text)))
        JOIN events e ON i.event_id = e.id
        LEFT JOIN seats se ON i.seat_id = se.id
        WHERE i.event_id = $1
      ) pending
      WHERE COALESCE(comm_status, 'PENDING') IN ('PENDING', 'FAILED')
        AND email IS NOT NULL
        AND TRIM(email) != ''
        AND (max_capacity IS NULL OR capacity_position <= max_capacity)
    `;

    try {
      const result = await db.query(query, [eventId]);
      const pending = result.rows;
      
      if (pending.length === 0) {
        console.log(`[EMAIL-SERVICE] No pending invitations found for event ${eventId}`);
        return 0;
      }
      
      console.log(`[EMAIL-SERVICE] Dispatching ${pending.length} invitations...`);
      
      let sentCount = 0;
      for (const inv of pending) {
        // Format date and time from the TIMESTAMP event_date
        let formattedDate = 'TBD';
        let formattedTime = 'TBD';
        
        if (inv.event_date instanceof Date) {
          formattedDate = inv.event_date.toLocaleDateString();
          formattedTime = inv.event_date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        const isGuest = String(inv.attendee_type).toLowerCase() === 'guest';
        const displayName = isGuest ? (inv.full_name ? `${inv.full_name} (Guest)` : 'Guest') : inv.full_name;
        const displayType = isGuest ? 'Guest' : (inv.type_name || 'Graduate');

        const sendResult = await CommunicationService.sendEmailResult(
          inv.email, 
          `Official ${displayType} Invitation: ${inv.event_name}`, 
          {
            fullName: displayName,
            participantTypeName: displayType,
            eventName: inv.event_name,
            eventDate: formattedDate,
            eventTime: formattedTime,
            eventLocation: inv.location || 'Main Hall',
            qrTokens: [inv.qr_token],
            seatNumber: inv.seat_number,
            qty: 1,
            groupName: inv.seat_group_name || 'General Registry'
          }
        );
        const success = sendResult.success;
        
        if (success) {
          await db.query('UPDATE invitations SET comm_status = \'SENT\' WHERE id = $1', [inv.invitation_id]);
          await db.query(`
            INSERT INTO invitation_deliveries (event_id, invitation_id, eventparticipant_id, delivery_type, status)
            VALUES ($1, $2, $3, 'SEND', 'SENT')
          `, [eventId, inv.invitation_id, inv.eventparticipant_id]);
          await ActivityLogService.log({
            actionType: 'INVITATION_SENT',
            entityType: 'invitations',
            entityId: inv.invitation_id,
            description: `Invitation sent to ${inv.full_name}`,
            metadata: { event_name: inv.event_name }
          });
          sentCount++;
        } else {
          // Mark as failed so we can identify issues in logs
          await db.query('UPDATE invitations SET comm_status = \'FAILED\' WHERE id = $1', [inv.invitation_id]);
          await db.query(`
            INSERT INTO invitation_deliveries (event_id, invitation_id, eventparticipant_id, delivery_type, status, error_message)
            VALUES ($1, $2, $3, 'SEND', 'FAILED', $4)
          `, [eventId, inv.invitation_id, inv.eventparticipant_id, sendResult.error || 'Email provider rejected the message']);
        }
      }
      
      console.log(`[EMAIL-SERVICE] ✅ Dispatch complete. Sent: ${sentCount}, Failed: ${pending.length - sentCount}`);
      return sentCount;
    } catch (error) {
      console.error('[EMAIL-SERVICE] ❌ Error during email dispatch:', error);
      throw error;
    }
  },

  /**
   * Resends invitation emails for a specific participant.
   * This ONLY resends existing invitations — it does NOT create new ones.
   * @param {number} eventParticipantId 
   * @param {string|null} emailOverride - Optional email override 
   */
  async resendParticipantInvitation(eventParticipantId, emailOverride = null) {
    await ensureDeliverySchema();

    // First, check if any invitations exist for this participant at all (regardless of email)
    const existsQuery = `
      SELECT COUNT(*)::int AS total
      FROM invitations i
      WHERE i.eventparticipant_id = $1
    `;
    const existsResult = await db.query(existsQuery, [eventParticipantId]);
    if ((existsResult.rows[0]?.total || 0) === 0) {
      console.log(`[EMAIL-SERVICE] No invitations exist for participant ${eventParticipantId} — skipping resend`);
      return { sent: 0, reason: 'No invitation found for this participant. Please generate invitations first.' };
    }

    // Now fetch with full join to get email and details
    const query = `
      SELECT 
        i.id as invitation_id,
        i.event_id,
        i.eventparticipant_id,
        i.qr_token,
        i.comm_status,
        se.seat_number,
        se.zone as seat_group_name,
        COALESCE($2::text, s.email, g.email) as email,
        COALESCE(s.full_name, g.guest_name) as full_name,
        pt.type_name,
        e.event_name,
        e.event_date,
        e.location
      FROM invitations i
      JOIN event_participants ep ON i.eventparticipant_id = ep.eventparticipant_id
      JOIN people_types pt ON ep.type_id = pt.id
      LEFT JOIN students s
        ON pt.table_name = 'students'
       AND (LOWER(TRIM(ep.user_id::text)) = LOWER(TRIM(s.student_id::text)))
      LEFT JOIN guests g
        ON (pt.table_name = 'guests' AND ep.guest_ref_id = g.guest_id)
        OR (pt.table_name = 'guests' AND LOWER(TRIM(ep.user_id::text)) = LOWER(TRIM(g.guest_id::text)))
      JOIN events e ON i.event_id = e.id
      LEFT JOIN seats se ON i.seat_id = se.id
      WHERE i.eventparticipant_id = $1
      ORDER BY i.created_at DESC NULLS LAST
    `;

    const result = await db.query(query, [eventParticipantId, emailOverride || null]);
    const invitations = result.rows;

    if (invitations.length === 0) {
      return { sent: 0, reason: 'No invitation found for this participant. Please generate invitations first.' };
    }

    // Check if we have an email to send to
    const invWithEmail = invitations.filter(inv => inv.email && String(inv.email).trim() !== '');
    if (invWithEmail.length === 0) {
      console.warn(`[EMAIL-SERVICE] Participant ${eventParticipantId} has invitations but no email address stored.`);
      return { sent: 0, reason: 'This participant has no email address stored. Please update their profile with an email address first.' };
    }

    let sent = 0;
    let lastError = null;
    for (const inv of invWithEmail) {
      let formattedDate = 'TBD';
      let formattedTime = 'TBD';
      if (inv.event_date instanceof Date) {
        formattedDate = inv.event_date.toLocaleDateString();
        formattedTime = inv.event_date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }

      const sendResult = await CommunicationService.sendEmailResult(
        inv.email,
        `Official ${inv.type_name} Invitation: ${inv.event_name}`,
        {
          fullName: inv.full_name,
          participantTypeName: inv.type_name,
          eventName: inv.event_name,
          eventDate: formattedDate,
          eventTime: formattedTime,
          eventLocation: inv.location || 'Main Hall',
          qrTokens: [inv.qr_token],
          seatNumber: inv.seat_number,
          qty: 1,
          groupName: inv.seat_group_name || 'General Registry'
        }
      );
      const success = sendResult.success;

      await db.query(
        "UPDATE invitations SET comm_status = $1 WHERE id = $2",
        [success ? 'SENT' : 'FAILED', inv.invitation_id]
      );
      await db.query(`
        INSERT INTO invitation_deliveries (event_id, invitation_id, eventparticipant_id, delivery_type, status, error_message)
        VALUES ($1, $2, $3, 'RESEND', $4, $5)
      `, [
        inv.event_id,
        inv.invitation_id,
        inv.eventparticipant_id,
        success ? 'SENT' : 'FAILED',
        success ? null : (sendResult.error || 'Email provider rejected the message')
      ]);
      if (success) sent++;
      if (!success) lastError = sendResult.error || 'Email provider rejected the message';
    }

    return { sent, error: sent === 0 ? lastError : null };
  }
};

module.exports = InvitationEmailService;
