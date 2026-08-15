const EventModel = require('../models/eventModel');
const db = require('../config/database');
const ActivityLogService = require('./activityLogService');

const EventService = {
  async listEvents() {
    return await EventModel.getAll();
  },

  async getEvent(id) {
    const event = await EventModel.getById(id);
    if (!event) {
      throw new Error('Event not found');
    }
    return event;
  },

  async getEventParticipants(id, status, typeName = 'graduate') {
    if (!['eligible', 'rejected'].includes(status)) {
      throw new Error('Invalid status filter');
    }
    return await EventModel.getParticipants(id, status, typeName);
  },

  async createEvent(eventData) {
    // Primary Field Check
    if (!eventData.event_name || !eventData.event_date || !eventData.location) {
      throw new Error('Event Name, Date, and Location are required');
    }

    // STRICT DATE VALIDATION: event_date >= TODAY (YYYY-MM-DD)
    const today = new Date().toISOString().split('T')[0];
    const eventDate = new Date(eventData.event_date).toISOString().split('T')[0];

    if (eventDate < today) {
      throw new Error('Invalid event date. Event date must be today or a future date.');
    }

    // DUPLICATE CHECK: Prevent same event name or same date
    const duplicateRes = await db.query(
      `SELECT id, event_name, event_date
       FROM events
       WHERE LOWER(TRIM(event_name)) = LOWER(TRIM($1))
          OR event_date::date = $2::date`,
      [eventData.event_name, eventData.event_date]
    );

    if (duplicateRes.rowCount > 0) {
      const dup = duplicateRes.rows[0];
      const dupDate = new Date(dup.event_date).toISOString().split('T')[0];

      if (dup.event_name.toLowerCase().trim() === eventData.event_name.toLowerCase().trim()) {
        throw new Error(`An event with the name "${dup.event_name}" already exists. Please use a different name.`);
      }
      if (dupDate === eventDate) {
        throw new Error(`An event is already scheduled on ${dupDate} ("${dup.event_name}"). Please choose a different date.`);
      }
    }

    return await EventModel.create({
      ...eventData,
      status: eventData.status || 'active'
    });
  },

  async updateEvent(id, eventData) {
    const event = await EventModel.getById(id);
    if (!event) {
      throw new Error('Event not found');
    }
    
    // Relaxed date validation on update: we allow editing events that started in the past.
    // We do not enforce eventDate >= today on update to permit correcting old records or updating capacity.

    const updatedData = {
      event_name: eventData.event_name || event.event_name,
      description: eventData.description !== undefined ? eventData.description : event.description,
      event_date: eventData.event_date || event.event_date,
      location: eventData.location || event.location,
      status: eventData.status || event.status,
      max_capacity: eventData.max_capacity !== undefined ? eventData.max_capacity : event.max_capacity
    };

    return await EventModel.update(id, updatedData);
  },

  async removeEvent(id) {
    const event = await EventModel.getById(id);
    if (!event) {
      throw new Error('Event not found');
    }
    return await EventModel.delete(id);
  },

  async getStaffAssignments(eventId, search) {
    // 1. Get assigned staff (active assignments)
    let assignedQuery = `
      SELECT u.id, u.username, COALESCE(u.full_name, u.fullname, u.username) AS fullname, u.email, u.phone
      FROM users u
      JOIN event_staff_assignments esa ON esa.user_id = u.id
      WHERE esa.event_id = $1 AND esa.is_active = TRUE AND u.role = 'Attendance Staff'
    `;
    const assignedParams = [eventId];
    if (search) {
      assignedQuery += ` AND (u.username ILIKE $2 OR u.full_name ILIKE $2 OR u.email ILIKE $2)`;
      assignedParams.push(`%${search}%`);
    }
    const assignedResult = await db.query(assignedQuery, assignedParams);

    // 2. Get all active attendance staff for dropdown/multiselect
    let allStaffQuery = `
      SELECT u.id, u.username, COALESCE(u.full_name, u.fullname, u.username) AS fullname, u.email, u.phone
      FROM users u
      WHERE u.role = 'Attendance Staff' AND u.is_active = TRUE
    `;
    const allStaffParams = [];
    if (search) {
      allStaffQuery += ` AND (u.username ILIKE $1 OR u.full_name ILIKE $1 OR u.email ILIKE $1)`;
      allStaffParams.push(`%${search}%`);
    }
    const allStaffResult = await db.query(allStaffQuery, allStaffParams);

    return {
      assignedStaff: assignedResult.rows,
      allAttendanceStaff: allStaffResult.rows
    };
  },

  async assignStaff(eventId, userIds, actorId) {
    if (!Array.isArray(userIds)) {
      throw new Error('user_ids must be an array');
    }

    // Verify all userIds are active Attendance Staff
    for (const userId of userIds) {
      const userResult = await db.query('SELECT role, is_active FROM users WHERE id = $1', [userId]);
      const user = userResult.rows[0];
      if (!user) {
        throw new Error(`User not found: ${userId}`);
      }
      if (user.role !== 'Attendance Staff') {
        throw new Error(`User is not Attendance Staff: ${userId}`);
      }
      if (!user.is_active) {
        throw new Error(`User is inactive: ${userId}`);
      }
    }

    // Insert or update to active
    for (const userId of userIds) {
      const checkResult = await db.query(
        'SELECT id, is_active FROM event_staff_assignments WHERE user_id = $1 AND event_id = $2',
        [userId, eventId]
      );
      if (checkResult.rowCount > 0) {
        if (!checkResult.rows[0].is_active) {
          await db.query(
            'UPDATE event_staff_assignments SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND event_id = $2',
            [userId, eventId]
          );
        }
      } else {
        await db.query(
          'INSERT INTO event_staff_assignments (user_id, event_id, is_active) VALUES ($1, $2, TRUE)',
          [userId, eventId]
        );
      }
    }

    // Log the assignment
    if (userIds.length > 0) {
      await ActivityLogService.log({
        actorUserId: actorId,
        actionType: 'STAFF_ASSIGNED',
        entityType: 'event_staff_assignments',
        entityId: eventId,
        description: `Assigned ${userIds.length} staff to event: ${eventId}`,
        metadata: { user_ids: userIds }
      });
    }
  },

  async removeStaffAssignment(eventId, userId, actorId) {
    const result = await db.query(
      'UPDATE event_staff_assignments SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND event_id = $2 AND is_active = TRUE RETURNING id',
      [userId, eventId]
    );
    if (result.rowCount === 0) {
      throw new Error('Assignment not found or already inactive');
    }

    // Log the removal
    await ActivityLogService.log({
      actorUserId: actorId,
      actionType: 'STAFF_UNASSIGNED',
      entityType: 'event_staff_assignments',
      entityId: eventId,
      description: `Removed staff ${userId} from event: ${eventId}`,
      metadata: { user_id: userId }
    });
  }
};

module.exports = EventService;
