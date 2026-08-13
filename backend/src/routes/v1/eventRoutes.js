const express = require('express');
const EventController = require('../../controllers/eventController');
const authMiddleware = require('../../middleware/authMiddleware');
const roleMiddleware = require('../../middleware/roleMiddleware');

const router = express.Router();

// Publicly accessible for authenticated users to view graduation info
router.get('/', authMiddleware, EventController.list);
router.get('/:id', authMiddleware, EventController.get);
router.get('/:id/participants', authMiddleware, roleMiddleware(['Admin']), EventController.getParticipants);

// Admin only routes for managing events
router.post('/', authMiddleware, roleMiddleware(['Admin']), EventController.create);
router.put('/:id', authMiddleware, roleMiddleware(['Admin']), EventController.update);
router.patch('/:id/capacity', authMiddleware, roleMiddleware(['Admin']), EventController.updateCapacity);
router.delete('/:id', authMiddleware, roleMiddleware(['Admin']), EventController.delete);

// Event staff assignment management routes
router.get('/:id/staff', authMiddleware, roleMiddleware(['Admin']), EventController.getStaffAssignments);
router.post('/:id/staff', authMiddleware, roleMiddleware(['Admin']), EventController.assignStaff);
router.delete('/:id/staff/:userId', authMiddleware, roleMiddleware(['Admin']), EventController.removeStaffAssignment);

module.exports = router;
