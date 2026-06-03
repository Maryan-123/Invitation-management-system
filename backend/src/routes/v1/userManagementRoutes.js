const express = require('express');
const UserManagementController = require('../../controllers/userManagementController');
const authMiddleware = require('../../middleware/authMiddleware');
const roleMiddleware = require('../../middleware/roleMiddleware');

const router = express.Router();

// Get all roles for the form dropdown
router.get('/roles', authMiddleware, roleMiddleware(['Admin']), UserManagementController.getRoles);

// User CRUD operations
router.get('/', authMiddleware, roleMiddleware(['Admin']), UserManagementController.getAllUsers);
router.get('/:id/assignments', authMiddleware, roleMiddleware(['Admin']), UserManagementController.getUserAssignments);
router.post('/', authMiddleware, roleMiddleware(['Admin']), UserManagementController.createUser);
router.patch('/:id', authMiddleware, roleMiddleware(['Admin']), UserManagementController.updateUser);
router.delete('/:id', authMiddleware, roleMiddleware(['Admin']), UserManagementController.deleteUser);
router.post('/:id/change-password', authMiddleware, roleMiddleware(['Admin']), UserManagementController.changePassword);

module.exports = router;
