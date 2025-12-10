const express = require('express');
const router = express.Router();
const {
    register,
    login,
    getMe,
    updateDetails,
    updatePassword,
    getAllUsers,
    getUser,
    updateUserRole,
    deleteUser,
    toggleUserStatus
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const authorize = require('../middleware/role');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes (all authenticated users)
router.get('/me', protect, getMe);
router.put('/updatedetails', protect, updateDetails);
router.put('/updatepassword', protect, updatePassword);

// Admin routes
router.get('/users', protect, authorize('admin'), getAllUsers);
router.get('/users/:id', protect, authorize('admin'), getUser);
router.put('/users/:id/role', protect, authorize('admin'), updateUserRole);
router.put('/users/:id/status', protect, authorize('admin'), toggleUserStatus);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);

// Moderator & Admin routes
router.get('/moderator/users', protect, authorize('moderator', 'admin'), getAllUsers);

module.exports = router;