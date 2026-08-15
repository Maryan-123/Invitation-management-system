const express = require('express');
const AttendanceController = require('../../controllers/attendanceController');
const authMiddleware = require('../../middleware/authMiddleware');
const roleMiddleware = require('../../middleware/roleMiddleware');
const checkEventAssignment = require('../../middleware/eventAssignmentMiddleware');
const rateLimit = require('../../middleware/rateLimitMiddleware');

const router = express.Router();
const attendanceRoles = ['Admin', 'Attendance Staff', 'Event Staff'];

router.get('/events', authMiddleware, roleMiddleware(attendanceRoles), AttendanceController.listEvents);
router.post(
  '/scan/validate',
  authMiddleware,
  roleMiddleware(attendanceRoles),
  checkEventAssignment,
  rateLimit({ windowMs: 60_000, max: 90, keyPrefix: 'scan-validate' }),
  AttendanceController.validateScan
);
router.post(
  '/scan/confirm',
  authMiddleware,
  roleMiddleware(attendanceRoles),
  checkEventAssignment,
  rateLimit({ windowMs: 60_000, max: 45, keyPrefix: 'scan-confirm' }),
  AttendanceController.confirmAttendance
);
router.get('/events/:eventId/list', authMiddleware, roleMiddleware(attendanceRoles), checkEventAssignment, AttendanceController.listAttendance);
router.get('/events/:eventId/dashboard', authMiddleware, roleMiddleware(attendanceRoles), checkEventAssignment, AttendanceController.dashboard);

module.exports = router;
