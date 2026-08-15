const express = require('express');
const ExamController = require('../../controllers/examController');
const authMiddleware = require('../../middleware/authMiddleware');
const roleMiddleware = require('../../middleware/roleMiddleware');

const router = express.Router();

// Apply auth and role constraints
router.use(authMiddleware);
router.use(roleMiddleware(['Exam Staff', 'Admin']));

router.get('/events', ExamController.getEvents);
router.get('/events/:eventId/graduates', ExamController.getGraduates);
router.post('/events/:eventId/graduates/:studentId/clear', ExamController.clearExamIssue);

module.exports = router;
