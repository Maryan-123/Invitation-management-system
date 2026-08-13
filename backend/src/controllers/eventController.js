const EventService = require('../services/eventService');
const { sendSuccess, sendError } = require('../utils/responseFormatter');
const ActivityLogService = require('../services/activityLogService');

const EventController = {
  async list(req, res) {
    try {
      const events = await EventService.listEvents();
      return sendSuccess(res, events, 'Events retrieved successfully');
    } catch (error) {
      return sendError(res, error.message);
    }
  },

  async get(req, res) {
    try {
      const event = await EventService.getEvent(req.params.id);
      return sendSuccess(res, event, 'Event retrieved successfully');
    } catch (error) {
      const statusCode = error.message === 'Event not found' ? 404 : 500;
      return sendError(res, error.message, statusCode);
    }
  },

  async getParticipants(req, res) {
    try {
      const type = req.query.type || 'graduate';
      const status = req.query.status || 'eligible'; // Extract query
      const participants = await EventService.getEventParticipants(req.params.id, status, type);
      return sendSuccess(res, participants, `Event participants (${status}) retrieved successfully`);
    } catch (error) {
      return sendError(res, error.message, 500);
    }
  },

  async create(req, res) {
    try {
      const eventData = { ...req.body, created_by: req.user?.id };
      const newEvent = await EventService.createEvent(eventData);
      await ActivityLogService.log({
        actorUserId: req.user.id,
        actionType: 'EVENT_CREATED',
        entityType: 'events',
        entityId: newEvent.id,
        description: `Event created: ${newEvent.event_name}`,
        metadata: { event_date: newEvent.event_date }
      });
      return sendSuccess(res, newEvent, 'Event created successfully', 201);
    } catch (error) {
      const statusCode = error.message.includes('required') ? 400 : 500;
      return sendError(res, error.message, statusCode);
    }
  },

  async update(req, res) {
    try {
      const updatedEvent = await EventService.updateEvent(req.params.id, req.body);
      await ActivityLogService.log({
        actorUserId: req.user.id,
        actionType: 'EVENT_UPDATED',
        entityType: 'events',
        entityId: req.params.id,
        description: `Event updated: ${updatedEvent.event_name}`
      });
      return sendSuccess(res, updatedEvent, 'Event updated successfully');
    } catch (error) {
      const statusCode = error.message === 'Event not found' ? 404 : 500;
      return sendError(res, error.message, statusCode);
    }
  },

  async updateCapacity(req, res) {
    try {
      const { capacity } = req.body;
      if (capacity === undefined || capacity === null || isNaN(capacity)) {
        return sendError(res, 'Valid capacity number is required', 400);
      }
      const updatedEvent = await EventService.updateEvent(req.params.id, { max_capacity: parseInt(capacity, 10) });
      await ActivityLogService.log({
        actorUserId: req.user.id,
        actionType: 'EVENT_CAPACITY_UPDATED',
        entityType: 'events',
        entityId: req.params.id,
        description: `Event capacity updated to ${capacity} for event: ${updatedEvent.event_name}`
      });
      return sendSuccess(res, updatedEvent, 'Event capacity updated successfully');
    } catch (error) {
      const statusCode = error.message === 'Event not found' ? 404 : 500;
      return sendError(res, error.message, statusCode);
    }
  },

  async delete(req, res) {
    try {
      await EventService.removeEvent(req.params.id);
      await ActivityLogService.log({
        actorUserId: req.user.id,
        actionType: 'EVENT_DELETED',
        entityType: 'events',
        entityId: req.params.id,
        description: `Event deleted: ID ${req.params.id}`
      });
      return sendSuccess(res, null, 'Event deleted successfully');
    } catch (error) {
      const statusCode = error.message === 'Event not found' ? 404 : 500;
      return sendError(res, error.message, statusCode);
    }
  },

  async getStaffAssignments(req, res) {
    try {
      const { id: eventId } = req.params;
      const { search } = req.query;
      const staff = await EventService.getStaffAssignments(eventId, search);
      return sendSuccess(res, staff, 'Event staff assignments retrieved successfully');
    } catch (error) {
      return sendError(res, error.message);
    }
  },

  async assignStaff(req, res) {
    try {
      const { id: eventId } = req.params;
      const { user_ids } = req.body;
      await EventService.assignStaff(eventId, user_ids, req.user.id);
      return sendSuccess(res, null, 'Staff assigned successfully');
    } catch (error) {
      return sendError(res, error.message, 400);
    }
  },

  async removeStaffAssignment(req, res) {
    try {
      const { id: eventId, userId } = req.params;
      await EventService.removeStaffAssignment(eventId, userId, req.user.id);
      return sendSuccess(res, null, 'Staff assignment removed successfully');
    } catch (error) {
      return sendError(res, error.message, 400);
    }
  }
};

module.exports = EventController;
