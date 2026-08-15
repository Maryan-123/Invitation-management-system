const bcrypt = require('bcryptjs');
const ParticipantDirectoryModel = require('../models/participantDirectoryModel');
const InvitationManagementService = require('./invitationManagementService');
const { generateNumericPassword, isNumericPassword } = require('../utils/passwordUtils');

const authRoleForType = (typeMeta) => {
  if (typeMeta.table_name === 'students') return 'Graduate';
  return typeMeta.type_name.toLowerCase().includes('vip') ? 'Special Guest' : 'Guest';
};

const ParticipantDirectoryService = {
  async getType(typeSlug) {
    const type = await ParticipantDirectoryModel.getTypeBySlug(typeSlug);
    if (!type) {
      throw new Error('Participant type not found');
    }
    return type;
  },

  async listEvents(typeSlug, status = 'all') {
    const type = await this.getType(typeSlug);
    const events = await ParticipantDirectoryModel.getEventsForType(type.id, status);
    const db = require('../config/database');
    const statusesRes = await db.query(`
      SELECT DISTINCT 
        CASE 
          WHEN event_date < CURRENT_TIMESTAMP THEN 'finished'
          ELSE status
        END as status
      FROM events
      WHERE status IS NOT NULL AND TRIM(status) <> ''
      ORDER BY status ASC
    `);
    const statuses = statusesRes.rows.map(r => r.status);
    return { type, events, statuses };
  },

  async listParticipants(typeSlug, eventId, filters = {}) {
    const type = await this.getType(typeSlug);
    const participants = await ParticipantDirectoryModel.getParticipants(eventId, type.id, filters);
    return { type, participants };
  },

  async getParticipantDetails(typeSlug, eventId, eventParticipantId) {
    const type = await this.getType(typeSlug);
    const participant = await ParticipantDirectoryModel.getParticipantDetails(
      eventId,
      type.id,
      eventParticipantId
    );

    if (!participant) {
      throw new Error('Participant not found for this event and type');
    }

    return { type, participant };
  },

  async generatePassword(typeSlug, eventId, eventParticipantId) {
    const { type, participant } = await this.getParticipantDetails(typeSlug, eventId, eventParticipantId);
    const password = generateNumericPassword();
    if (!isNumericPassword(password)) {
      throw new Error('Generated password must be exactly 4 numeric digits');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await ParticipantDirectoryModel.upsertCredentialWithPassword({
      username: participant.username,
      passwordHash,
      generatedPassword: password,
      role: authRoleForType(type)
    });

    return {
      username: user.username,
      password,
      role: user.role,
      participant: {
        eventparticipant_id: participant.eventparticipant_id,
        full_name: participant.full_name,
        email: participant.email
      }
    };
  },

  async getCredential(typeSlug, eventId, eventParticipantId) {
    const { participant } = await this.getParticipantDetails(typeSlug, eventId, eventParticipantId);
    const credential = await ParticipantDirectoryModel.getCredential(participant.username);
    if (!credential || !credential.generated_password) {
      throw new Error('Password has not been generated for this participant');
    }

    return {
      username: credential.username,
      password: credential.generated_password,
      role: credential.role,
      participant: {
        eventparticipant_id: participant.eventparticipant_id,
        full_name: participant.full_name,
        email: participant.email
      }
    };
  },

  async updateParticipant(typeSlug, eventId, eventParticipantId, updates) {
    const type = await this.getType(typeSlug);
    const result = await ParticipantDirectoryModel.updateParticipantProfile(
      eventId,
      type.id,
      eventParticipantId,
      updates
    );

    if (!result) {
      throw new Error('Participant not found for this event and type');
    }

    // Always attempt to resend invitation if the participant has an email address.
    // This ensures that after any edit (email, name, etc.) the invitation is
    // dispatched with the most current participant data.
    let resend = null;
    const emailToSend = result.after?.email;
    if (emailToSend && String(emailToSend).trim() !== '') {
      try {
        resend = await InvitationManagementService.resendParticipantInvitation(eventId, eventParticipantId);
        if ((resend?.sent || 0) === 0 && resend?.reason) {
          console.log(`[PARTICIPANT-EDIT] Invitation resend skipped: ${resend.reason}`);
        }
      } catch (resendErr) {
        // Non-fatal: profile was saved successfully even if resend fails
        console.warn(`[PARTICIPANT-EDIT] Invitation resend failed (non-fatal):`, resendErr.message);
      }
    }

    return {
      type,
      participant: result.after,
      emailChanged: result.emailChanged,
      typeChanged: result.typeChanged,
      invitationResent: resend?.sent || 0
    };
  }
};

module.exports = ParticipantDirectoryService;
