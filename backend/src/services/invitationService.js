const InvitationModel = require('../models/invitationModel');
const InvitationBatchModel = require('../models/invitationBatchModel');
const SeatModel = require('../models/seatModel');
const CommunicationService = require('./communicationService');
const InvitationManagementService = require('./invitationManagementService');
const QRCode = require('qrcode');
const crypto = require('crypto');
const db = require('../config/database');


const InvitationService = {
  isProcessing: false,

  /**
   * Starts the background processing loop.
   * In a real production app, this would be a separate worker process or a Bull queue.
   */
  startWorker() {
    console.log('[INVITATION] Worker started.');
    setInterval(() => this.processNextBatch(), 5000); // Check every 5 seconds
  },

  async processNextBatch() {
    if (this.isProcessing) return;
    
    const batch = await InvitationBatchModel.getPendingBatch();
    if (!batch) return;

    this.isProcessing = true;
    console.log(`[INVITATION] Processing batch: ${batch.id} for Event: ${batch.event_id}`);

    try {
      // 1. Mark batch as processing
      await InvitationBatchModel.updateStatus(batch.id, 'Processing');

      // 2. STRICTURE: Fetch available physical seats from the 'seats' table
      const availableSeatsRes = await db.query(
        "SELECT id, zone, seat_number, category_type FROM seats WHERE event_id = $1 AND status = 'Available' ORDER BY zone, id",
        [batch.event_id]
      );
      const availableSeats = availableSeatsRes.rows;

      if (availableSeats.length === 0) {
        throw new Error('Seats must be created before generating invitations.');
      }

      // 3. Fetch all eligible participants for this event
      const participantsRes = await db.query(
          "SELECT ep.eventparticipant_id, ep.user_id, s.full_name, s.email, s.phone, e.event_name, e.location as event_location, e.event_date, pt.type_name AS participant_type FROM event_participants ep JOIN students s ON ep.user_id = s.student_id JOIN events e ON ep.event_id = e.id JOIN people_types pt ON ep.type_id = pt.id WHERE ep.event_id = $1 AND ep.status = 'eligible'",
          [batch.event_id]
        );
      const participants = participantsRes.rows;

      if (participants.length > availableSeats.length) {
        throw new Error(`Insufficient seats. Required: ${participants.length}, Available: ${availableSeats.length}. Please define more seats in the Seat Management Panel.`);
      }

      await InvitationBatchModel.updateProgress(batch.id, 0);

      // 4. Process each person and assign a seat
      let processed = 0;
      let blocked = 0;
      const qtyPerPerson = batch.qty_per_person || 1;

      for (let i = 0; i < participants.length; i++) {
        const person = participants[i];
        const seat = availableSeats[i]; // Sequential assignment from pool

        try {
          await InvitationManagementService.assertCapacity(batch.event_id, qtyPerPerson);
          const generatedTokens = [];
          
          for (let j = 0; j < qtyPerPerson; j++) {
            const token = crypto.randomBytes(32).toString('hex');
            
            await InvitationModel.create({
              event_id: batch.event_id,
              eventparticipant_id: person.eventparticipant_id,
              seat_id: seat.id, // Linked to individual seat
              qr_token: token,
              quantity: 1
            });
            
            generatedTokens.push(token);
          }

          // Mark seat as occupied
          await db.query("UPDATE seats SET status = 'Occupied' WHERE id = $1", [seat.id]);

          // Send notification with all tokens
          let formattedDate = 'TBD';
          let formattedTime = 'TBD';
          if (person.event_date) {
            const d = new Date(person.event_date);
            formattedDate = d.toLocaleDateString();
            formattedTime = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          }

          if (person.email) {
            await CommunicationService.sendEmail(
              person.email, 
              `Graduation Invitation – ${person.event_name}`, 
              { 
                qrTokens: generatedTokens, 
                fullName: person.full_name,
                eventName: person.event_name, 
                groupName: seat.zone, // Use seat zone/group name
                seatNumber: seat.seat_number,
                qty: qtyPerPerson,
                eventLocation: person.event_location,
                eventDate: formattedDate,
                eventTime: formattedTime,
                participantTypeName: person.participant_type
              }
            );
          }

          if (person.phone) {
            const waMessage = `Hello ${person.full_name},

You are officially invited to the  ceremony.

Event: ${person.event_name}
Location: ${person.event_location || 'TBD'}
📅 Date: ${formattedDate}
⏰ Time: ${formattedTime}
Seat Group: ${seat.zone}`;

            await CommunicationService.sendWhatsApp(
              person.phone, 
              waMessage, 
              { qrTokens: generatedTokens }
            );
          }

          processed++;
          if (processed % 5 === 0 || processed + blocked === participants.length) {
            await InvitationBatchModel.updateProgress(batch.id, processed);
          }
        } catch (err) {
          if (err.statusCode === 409) {
            blocked++;
            console.warn(`[INVITATION] Blocked ${person.user_id}: Event capacity is full. No more invitations are available for this event.`);
            continue;
          }
          console.error(`Failed to process invitation for ${person.user_id}:`, err);
        }
      }

      // 4. Finalize batch
      await InvitationBatchModel.updateStatus(batch.id, 'Completed');
      console.log(`[INVITATION] Batch ${batch.id} completed successfully.`);

    } catch (error) {
      console.error(`[INVITATION] Batch ${batch.id} failed:`, error);
      await InvitationBatchModel.setError(batch.id, error.message);
    } finally {
      this.isProcessing = false;
    }
  },

  /**
   * Automatically generates invitations for all eligible participants of an event
   * who don't already have one. Database-driven approach.
   */
  async autoGenerateForEvent(eventId, invitationsPerParticipant = 2, client = db) {
    console.log(`[INVITATION] Auto-generating invitations for Event: ${eventId}`);
    
    const startingCapacity = await InvitationManagementService.getCapacity(eventId, client);
    if (startingCapacity.remaining_invitations === 0) {
      return {
        count: 0,
        blocked: 0,
        message: 'Event capacity is full. No more invitations are available for this event.',
        capacity: startingCapacity
      };
    }

    // Fetch eligible participants without invitations (using LEFT JOIN so participants without seat assignments are included)
    const participantsRes = await client.query(`
      SELECT
        ep.eventparticipant_id,
        pt.type_name,
        sa.seat_group_id,
        sg.name AS seat_group_name
      FROM event_participants ep 
      JOIN people_types pt ON pt.id = ep.type_id
      LEFT JOIN seat_assignments sa
        ON sa.eventparticipant_id = ep.eventparticipant_id
       AND sa.event_id = ep.event_id
      LEFT JOIN seat_groups sg ON sg.id = sa.seat_group_id
      WHERE ep.event_id = $1 
        AND ep.status = 'eligible'
        AND NOT EXISTS (SELECT 1 FROM invitations i WHERE i.eventparticipant_id = ep.eventparticipant_id)
      ORDER BY ep.eventparticipant_id
    `, [eventId]);
    const participants = participantsRes.rows;

    if (participants.length === 0) return { count: 0 };

    let createdCount = 0;
    for (let i = 0; i < participants.length; i++) {
      const participant = participants[i];
      const epId = participant.eventparticipant_id;

      for (let g = 0; g < invitationsPerParticipant; g++) {
        const attendeeType = g === 0 ? (participant.type_name || 'Graduate') : 'Guest';
        const token = crypto.randomBytes(32).toString('hex');

        let seatId = null;
        if (participant.seat_group_name) {
          const seatRes = await client.query(`
            SELECT id
            FROM seats
            WHERE event_id = $1
              AND zone = $2
              AND status = 'Available'
            ORDER BY seat_number, id
            LIMIT 1
          `, [eventId, participant.seat_group_name]);
          if (seatRes.rowCount > 0) {
            seatId = seatRes.rows[0].id;
          }
        }

        await client.query(`
          INSERT INTO invitations (id, event_id, eventparticipant_id, seat_id, seat_group_id, attendee_type, qr_token, quantity, status, comm_status)
          VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, 1, 'ACTIVE', 'PENDING')
        `, [eventId, epId, seatId, participant.seat_group_id || null, attendeeType, token]);

        if (seatId) {
          await client.query("UPDATE seats SET status = 'Occupied' WHERE id = $1", [seatId]);
        }
        createdCount++;
      }
    }

    console.log(`[INVITATION] Created ${createdCount} new invitations for event ${eventId}`);
    return {
      count: createdCount,
      participantCount: participants.length
    };
  },

  async validateBatchCapacity(eventId, invitationsPerParticipant = 2, client = db) {
    // Total eligible participants (for display in summary)
    const totalRes = await client.query(`
      SELECT COUNT(*)::int AS count 
      FROM event_participants ep
      WHERE ep.event_id = $1 
        AND ep.status = 'eligible'
    `, [eventId]);
    const totalEligible = parseInt(totalRes.rows[0]?.count || 0, 10);

    // Participants who still need invitations generated (exclude already-invited ones)
    const pendingRes = await client.query(`
      SELECT COUNT(*)::int AS count 
      FROM event_participants ep
      WHERE ep.event_id = $1 
        AND ep.status = 'eligible'
        AND NOT EXISTS (SELECT 1 FROM invitations i WHERE i.eventparticipant_id = ep.eventparticipant_id)
    `, [eventId]);
    const pendingCount = parseInt(pendingRes.rows[0]?.count || 0, 10);

    // Already-generated invitations count
    const alreadyGeneratedRes = await client.query(`
      SELECT COUNT(*)::int AS count
      FROM invitations i
      JOIN event_participants ep ON ep.eventparticipant_id = i.eventparticipant_id
      WHERE ep.event_id = $1 AND ep.status = 'eligible'
    `, [eventId]);
    const alreadyGenerated = parseInt(alreadyGeneratedRes.rows[0]?.count || 0, 10);

    // Breakdown by type (all eligible participants)
    const breakdownRes = await client.query(`
      SELECT pt.type_name, COUNT(*)::int AS count
      FROM event_participants ep
      JOIN people_types pt ON ep.type_id = pt.id
      WHERE ep.event_id = $1 
        AND ep.status = 'eligible'
      GROUP BY pt.type_name
    `, [eventId]);
    const breakdown = breakdownRes.rows;

    const eventRes = await client.query('SELECT max_capacity FROM events WHERE id = $1', [eventId]);
    if (eventRes.rowCount === 0) {
      throw new Error('Event not found');
    }
    const capacity = eventRes.rows[0].max_capacity || 0;

    // Required invitations = total eligible × per-participant (what WILL be generated total)
    const requiredInvitations = totalEligible * invitationsPerParticipant;
    // Still pending to generate
    const pendingInvitations = pendingCount * invitationsPerParticipant;

    const isMatched = capacity >= requiredInvitations;

    let message;
    if (pendingCount === 0) {
      message = `All ${totalEligible} eligible participants already have invitations generated (${alreadyGenerated} invitations total). Event capacity: ${capacity}.`;
    } else if (isMatched) {
      message = `Capacity validation successful: ${totalEligible} participants require ${requiredInvitations} invitations (${totalEligible} × ${invitationsPerParticipant}), within event capacity of ${capacity}. ${pendingCount} participant(s) still pending generation.`;
    } else {
      message = `Event capacity is ${capacity}, but ${totalEligible} participants require ${requiredInvitations} invitations (${totalEligible} × ${invitationsPerParticipant}). Capacity is insufficient.`;
    }

    return {
      uploadedCount: totalEligible,       // total eligible (for display)
      pendingCount,                        // participants still needing invitations
      alreadyGenerated,                    // already generated invitations
      capacity,
      requiredInvitations,
      pendingInvitations,
      invitationsPerParticipant,
      isMatched,
      breakdown,
      message
    };
  },

  async generateBatchInvitations(eventId, invitationsPerParticipant = 2) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const validation = await this.validateBatchCapacity(eventId, invitationsPerParticipant, client);
      if (!validation.isMatched) {
        throw new Error(validation.message);
      }

      const participantsRes = await client.query(`
        SELECT ep.eventparticipant_id, ep.user_id, ep.type_id, pt.type_name
        FROM event_participants ep
        JOIN people_types pt ON ep.type_id = pt.id
        WHERE ep.event_id = $1 
          AND ep.status = 'eligible'
          AND NOT EXISTS (SELECT 1 FROM invitations i WHERE i.eventparticipant_id = ep.eventparticipant_id)
      `, [eventId]);
      const participants = participantsRes.rows;

      let generatedCount = 0;
      for (const p of participants) {
        for (let i = 0; i < invitationsPerParticipant; i++) {
          const attendeeType = i === 0 ? (p.type_name || 'Graduate') : 'Guest';
          const token = crypto.randomBytes(32).toString('hex');
          await client.query(`
            INSERT INTO invitations (id, event_id, eventparticipant_id, attendee_type, qr_token, quantity, status, comm_status)
            VALUES (gen_random_uuid(), $1, $2, $3, $4, 1, 'ACTIVE', 'PENDING')
          `, [eventId, p.eventparticipant_id, attendeeType, token]);
          generatedCount++;
        }
      }

      await client.query('COMMIT');

      // Trigger automatic email dispatch asynchronously in the background so response is immediate (<100ms)
      setImmediate(() => {
        const InvitationEmailService = require('./invitationEmailService');
        InvitationEmailService.sendInvitations(eventId).catch(emailErr => {
          console.error('[GENERATE-BATCH-BG] Automatic email dispatch error:', emailErr);
        });
      });

      return {
        success: true,
        totalGenerated: generatedCount,
        participantCount: participants.length,
        invitationsPerParticipant
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = InvitationService;
