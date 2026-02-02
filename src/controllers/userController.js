/**
 * @fileoverview User Controller
 * @description Handles all user-related HTTP requests including authentication,
 * profile management, and admin operations.
 * @module controllers/userController
 */

const userService = require('../services/userService');
const notificationService = require('../services/notificationService');
const { sendSuccess, sendCreated, sendBadRequest, sendNotFound, sendUnauthorized } = require('../utils/responseHandler');
const { AppError } = require('../middleware/errorMiddleware');

/**
 * Register a new user
 * @route POST /api/users/register
 * @access Public
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body
 * @param {string} req.body.firstName - User's first name
 * @param {string} req.body.lastName - User's last name
 * @param {string} req.body.email - User's email address
 * @param {string} req.body.password - User's password
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with user data and JWT token
 * 
 * @example
 * // Request body
 * {
 *   "firstName": "John",
 *   "lastName": "Doe",
 *   "email": "john@example.com",
 *   "password": "password123",
 *   "confirmPassword": "password123"
 * }
 */
const register = async (req, res, next) => {
    try {
        const { firstName, lastName, email, password } = req.body;

        // Check if user already exists with the provided email
        const existingUser = await userService.findUserByEmail(email);
        if (existingUser) {
            return sendBadRequest(res, 'User with this email already exists');
        }

        // Create new user in the database
        const user = await userService.createUser({
            firstName,
            lastName,
            email,
            password,
        });

        // Generate JWT token for immediate authentication
        const token = userService.generateToken(user._id);

        // Send welcome email notification (async, non-blocking)
        await notificationService.sendWelcomeEmail(user);

        // Return success response with user data and token
        sendCreated(res, 'User registered successfully', {
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
            },
            token,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Authenticate user and return JWT token
 * @route POST /api/users/login
 * @access Public
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request body
 * @param {string} req.body.email - User's email address
 * @param {string} req.body.password - User's password
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with user data and JWT token
 */
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Verify user credentials and get user if valid
        const user = await userService.verifyUserCredentials(email, password);
        if (!user) {
            return sendUnauthorized(res, 'Invalid email or password');
        }

        // Generate new JWT token
        const token = userService.generateToken(user._id);

        // Return success response with user data and token
        sendSuccess(res, 200, 'Login successful', {
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
            },
            token,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get current authenticated user's profile
 * @route GET /api/users/profile
 * @access Private (requires authentication)
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.user - Authenticated user object (set by auth middleware)
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with user profile data
 */
const getProfile = async (req, res, next) => {
    try {
        // Fetch fresh user data from database
        const user = await userService.findUserById(req.user._id);
        if (!user) {
            return sendNotFound(res, 'User not found');
        }

        sendSuccess(res, 200, 'Profile retrieved successfully', { user });
    } catch (error) {
        next(error);
    }
};

/**
 * Update current authenticated user's profile
 * @route PUT /api/users/profile
 * @access Private (requires authentication)
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Fields to update (firstName, lastName, email)
 * @param {Object} req.user - Authenticated user object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with updated user data
 */
const updateProfile = async (req, res, next) => {
    try {
        const { firstName, lastName, email } = req.body;

        // Check if new email is already in use by another user
        if (email && email !== req.user.email) {
            const existingUser = await userService.findUserByEmail(email);
            if (existingUser) {
                return sendBadRequest(res, 'Email already in use');
            }
        }

        // Update user profile with new data
        const updatedUser = await userService.updateUser(req.user._id, {
            firstName,
            lastName,
            email,
        });

        sendSuccess(res, 200, 'Profile updated successfully', { user: updatedUser });
    } catch (error) {
        next(error);
    }
};

/**
 * Change authenticated user's password
 * @route PUT /api/users/change-password
 * @access Private (requires authentication)
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body - Password change data
 * @param {string} req.body.currentPassword - Current password for verification
 * @param {string} req.body.newPassword - New password to set
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with new JWT token
 */
const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Get user with password field (normally excluded from queries)
        const user = await userService.findUserByEmail(req.user.email);

        // Verify current password matches
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return sendBadRequest(res, 'Current password is incorrect');
        }

        // Update password (will be hashed by pre-save hook)
        user.password = newPassword;
        await user.save();

        // Generate new token (invalidates old sessions)
        const token = userService.generateToken(user._id);

        sendSuccess(res, 200, 'Password changed successfully', { token });
    } catch (error) {
        next(error);
    }
};

/**
 * Get all users with pagination (Admin only)
 * @route GET /api/users
 * @access Private/Admin
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.query - Query parameters
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=10] - Number of users per page
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with paginated user list
 */
const getAllUsers = async (req, res, next) => {
    try {
        // Extract pagination parameters with defaults
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Fetch paginated users from database
        const result = await userService.getAllUsers(page, limit);

        sendSuccess(res, 200, 'Users retrieved successfully', result);
    } catch (error) {
        next(error);
    }
};

/**
 * Get specific user by ID (Admin only)
 * @route GET /api/users/:id
 * @access Private/Admin
 * 
 * @param {Object} req - Express request object
 * @param {string} req.params.id - User ID to retrieve
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with user data
 */
const getUserById = async (req, res, next) => {
    try {
        const user = await userService.findUserById(req.params.id);
        if (!user) {
            return sendNotFound(res, 'User not found');
        }

        sendSuccess(res, 200, 'User retrieved successfully', { user });
    } catch (error) {
        next(error);
    }
};

/**
 * Update specific user by ID (Admin only)
 * @route PUT /api/users/:id
 * @access Private/Admin
 * 
 * @param {Object} req - Express request object
 * @param {string} req.params.id - User ID to update
 * @param {Object} req.body - Fields to update
 * @param {string} [req.body.firstName] - User's first name
 * @param {string} [req.body.lastName] - User's last name
 * @param {string} [req.body.email] - User's email
 * @param {string} [req.body.role] - User's role (user/admin)
 * @param {boolean} [req.body.isActive] - User's active status
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response with updated user data
 */
const updateUserById = async (req, res, next) => {
    try {
        const { firstName, lastName, email, role, isActive } = req.body;

        // Update user with provided fields
        const updatedUser = await userService.updateUser(req.params.id, {
            firstName,
            lastName,
            email,
            role,
            isActive,
        });

        if (!updatedUser) {
            return sendNotFound(res, 'User not found');
        }

        sendSuccess(res, 200, 'User updated successfully', { user: updatedUser });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete specific user by ID (Admin only)
 * @route DELETE /api/users/:id
 * @access Private/Admin
 * 
 * @param {Object} req - Express request object
 * @param {string} req.params.id - User ID to delete
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * 
 * @returns {Object} JSON response confirming deletion
 */
const deleteUserById = async (req, res, next) => {
    try {
        const user = await userService.deleteUser(req.params.id);
        if (!user) {
            return sendNotFound(res, 'User not found');
        }

        sendSuccess(res, 200, 'User deleted successfully');
    } catch (error) {
        next(error);
    }
};

// Export all controller functions
module.exports = {
    register,
    login,
    getProfile,
    updateProfile,
    changePassword,
    getAllUsers,
    getUserById,
    updateUserById,
    deleteUserById,
};
