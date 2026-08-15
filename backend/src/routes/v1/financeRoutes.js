const express = require('express');
const FinanceController = require('../../controllers/financeController');
const authMiddleware = require('../../middleware/authMiddleware');
const roleMiddleware = require('../../middleware/roleMiddleware');

const router = express.Router();

// Apply auth and role constraints
router.use(authMiddleware);
router.use(roleMiddleware(['Finance Staff', 'Admin']));

router.get('/events', FinanceController.getEvents);
router.get('/events/:eventId/graduates', FinanceController.getGraduates);
router.post('/events/:eventId/graduates/:studentId/clear', FinanceController.clearFinanceIssue);

module.exports = router;
