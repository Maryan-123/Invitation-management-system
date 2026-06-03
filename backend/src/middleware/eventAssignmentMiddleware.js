const db = require('../config/database');

const checkEventAssignment = async (req, res, next) => {
  try {
    const { id: userId, role } = req.user || {};

    if (!userId || !role) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Admins have full access to all events
    if (role === 'Admin') {
      return next();
    }

    if (role !== 'Attendance Staff') {
      return res.status(403).json({ error: 'Access denied: Insufficient permissions' });
    }

    // Try to extract event ID from parameters, body, or query string
    const eventId = req.params.eventId || req.body.event_id || req.query.event_id || req.params.id;
    if (!eventId) {
      return res.status(400).json({ error: 'Event ID is required' });
    }

    // Query database to verify active assignment
    const result = await db.query(
      `SELECT 1 FROM event_staff_assignments 
       WHERE user_id = $1 AND event_id = $2 AND is_active = TRUE`,
      [userId, eventId]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({ error: 'Access denied: You are not assigned to this event' });
    }

    next();
  } catch (error) {
    console.error('Error verifying event assignment:', error);
    return res.status(500).json({ error: 'Internal server error during event assignment verification' });
  }
};

module.exports = checkEventAssignment;
