const db = require('../config/database');
const InvitationManagementService = require('../services/invitationManagementService');
const ActivityLogService = require('../services/activityLogService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

const FinanceController = {
  async getEvents(req, res) {
    try {
      const result = await db.query(`
        SELECT id, event_name, event_date, location, status, max_capacity
        FROM events
        WHERE LOWER(TRIM(status)) = 'active'
        ORDER BY event_date ASC
      `);
      return sendSuccess(res, result.rows, 'Active events retrieved successfully');
    } catch (error) {
      console.error('Error fetching active events for finance:', error);
      return sendError(res, error.message || 'Internal server error');
    }
  },

  async getGraduates(req, res) {
    try {
      const { eventId } = req.params;
      if (!eventId) {
        return res.status(400).json({ error: 'eventId is required' });
      }

      const result = await db.query(`
        SELECT 
          ep.eventparticipant_id,
          s.student_id,
          s.full_name,
          s.email,
          s.phone,
          COALESCE(ss.has_finance_issue, FALSE) AS has_finance_issue,
          COALESCE(ss.has_exam_issue, FALSE) AS has_exam_issue,
          'finance_issue' AS clearance_status,
          'Finance issue' AS clearance_label,
          ep.status AS participant_status,
          ep.reason AS participant_reason
        FROM event_participants ep
        JOIN students s ON s.student_id = ep.user_id
        LEFT JOIN student_status ss ON ss.student_id = s.student_id
        WHERE ep.event_id = $1 
          AND COALESCE(ss.has_finance_issue, FALSE) = TRUE
        ORDER BY s.full_name ASC
      `, [eventId]);

      return sendSuccess(res, result.rows, 'Graduates with finance issues retrieved successfully');
    } catch (error) {
      console.error('Error fetching graduates for finance:', error);
      return sendError(res, error.message || 'Internal server error');
    }
  },

  async clearFinanceIssue(req, res) {
    const client = await db.pool.connect();
    try {
      const { eventId, studentId } = req.params;
      if (!eventId || !studentId) {
        return res.status(400).json({ error: 'eventId and studentId are required' });
      }

      await client.query('BEGIN');

      // 1. Clear finance issue in student_status
      await client.query(`
        UPDATE student_status
        SET has_finance_issue = FALSE
        WHERE student_id = $1
      `, [studentId]);

      // 2. Check remaining issues
      const statusRes = await client.query(`
        SELECT has_finance_issue, has_exam_issue
        FROM student_status
        WHERE student_id = $1
      `, [studentId]);

      const status = statusRes.rows[0];
      if (!status) {
        throw new Error('Student status record not found');
      }

      const hasOtherIssue = status.has_exam_issue;
      let eligibilityChanged = false;
      let eventParticipantId = null;

      // 3. Update participant record
      if (!hasOtherIssue) {
        const updateParticipantRes = await client.query(`
          UPDATE event_participants
          SET status = 'eligible', reason = NULL
          WHERE user_id = $1 AND event_id = $2
          RETURNING eventparticipant_id
        `, [studentId, eventId]);
        
        if (updateParticipantRes.rowCount > 0) {
          eligibilityChanged = true;
          eventParticipantId = updateParticipantRes.rows[0].eventparticipant_id;
        }
      } else {
        // Still has exam issue, update reason to reflect only exam issue
        await client.query(`
          UPDATE event_participants
          SET reason = 'Exam issue'
          WHERE user_id = $1 AND event_id = $2
        `, [studentId, eventId]);
      }

      // 4. Log the clearance activity
      await ActivityLogService.log({
        actorUserId: req.user.id,
        actionType: 'FINANCE_CLEARANCE',
        entityType: 'students',
        entityId: studentId,
        description: `Finance issue cleared for student ${studentId} by ${req.user.username || req.user.id}. Eligibility updated: ${eligibilityChanged}`,
        metadata: { eventId, studentId, eligibilityChanged }
      }, client);

      await client.query('COMMIT');

      // 5. Trigger automated invitation generation & sending if newly eligible
      let invitationResult = null;
      if (eligibilityChanged && eventParticipantId) {
        try {
          invitationResult = await InvitationManagementService.resendParticipantInvitation(eventId, eventParticipantId);
        } catch (invErr) {
          console.error(`[FINANCE-CLEARANCE] Automated invitation dispatch failed for EP ${eventParticipantId}:`, invErr);
        }
      }

      return sendSuccess(res, {
        studentId,
        eligibilityChanged,
        invitationsDispatched: invitationResult?.sent || 0
      }, 'Finance issue cleared successfully');

    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error clearing finance issue:', error);
      return sendError(res, error.message || 'Internal server error');
    } finally {
      client.release();
    }
  }
};

module.exports = FinanceController;
