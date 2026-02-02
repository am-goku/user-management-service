/**
 * @fileoverview User Routes
 * @description Express router configuration for all user-related API endpoints.
 * Defines public routes, protected routes, and admin-only routes.
 * @module routes/userRoutes
 */

const express = require('express');
const router = express.Router();

// Import controller functions
const userController = require('../controllers/userController');

// Import middleware
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
    validateRegistration,
    validateLogin,
    validateUserUpdate,
    validatePasswordChange,
} = require('../middleware/validateMiddleware');

/* ============================================
   PUBLIC ROUTES (No authentication required)
   ============================================ */

/**
 * @route   POST /api/users/register
 * @desc    Register a new user account
 * @access  Public
 * @body    { firstName, lastName, email, password, confirmPassword }
 */
router.post('/register', validateRegistration, userController.register);

/**
 * @route   POST /api/users/login
 * @desc    Authenticate user and get JWT token
 * @access  Public
 * @body    { email, password }
 */
router.post('/login', validateLogin, userController.login);

/* ============================================
   PROTECTED ROUTES (Authentication required)
   ============================================ */

// Apply authentication middleware to all routes below
router.use(protect);

/**
 * @route   GET /api/users/profile
 * @desc    Get current authenticated user's profile
 * @access  Private
 * @headers Authorization: Bearer <token>
 */
router.get('/profile', userController.getProfile);

/**
 * @route   PUT /api/users/profile
 * @desc    Update current authenticated user's profile
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @body    { firstName?, lastName?, email? }
 */
router.put('/profile', validateUserUpdate, userController.updateProfile);

/**
 * @route   PUT /api/users/change-password
 * @desc    Change current user's password
 * @access  Private
 * @headers Authorization: Bearer <token>
 * @body    { currentPassword, newPassword, confirmNewPassword }
 */
router.put('/change-password', validatePasswordChange, userController.changePassword);

/* ============================================
   ADMIN ROUTES (Admin role required)
   ============================================ */

/**
 * @route   GET /api/users
 * @desc    Get all users with pagination
 * @access  Private/Admin
 * @headers Authorization: Bearer <token>
 * @query   page (default: 1), limit (default: 10)
 */
router.get('/', restrictTo('admin'), userController.getAllUsers);

/**
 * @route   GET /api/users/:id
 * @desc    Get specific user by ID
 * @access  Private/Admin
 * @headers Authorization: Bearer <token>
 * @params  id - User's MongoDB ObjectId
 */
router.get('/:id', restrictTo('admin'), userController.getUserById);

/**
 * @route   PUT /api/users/:id
 * @desc    Update specific user by ID
 * @access  Private/Admin
 * @headers Authorization: Bearer <token>
 * @params  id - User's MongoDB ObjectId
 * @body    { firstName?, lastName?, email?, role?, isActive? }
 */
router.put('/:id', restrictTo('admin'), validateUserUpdate, userController.updateUserById);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete specific user by ID
 * @access  Private/Admin
 * @headers Authorization: Bearer <token>
 * @params  id - User's MongoDB ObjectId
 */
router.delete('/:id', restrictTo('admin'), userController.deleteUserById);

module.exports = router;
