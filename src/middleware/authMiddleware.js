/**
 * @fileoverview Authentication Middleware
 * @description JWT-based authentication and authorization middleware.
 * Provides route protection and role-based access control.
 * @module middleware/authMiddleware
 */

const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const { findUserById } = require('../services/userService');
const { sendUnauthorized, sendForbidden } = require('../utils/responseHandler');

/**
 * Protect routes - Verify JWT token and attach user to request
 * @middleware
 * @description Validates the JWT token from Authorization header and attaches
 * the authenticated user to req.user for use in subsequent middleware/routes.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 * 
 * @returns {void}
 * @throws {401} If no token provided, invalid token, or user not found
 * @throws {403} If user account is deactivated
 * 
 * @example
 * // Usage in routes
 * router.get('/profile', protect, userController.getProfile);
 */
const protect = async (req, res, next) => {
    try {
        let token;

        // Extract token from Authorization header (Bearer <token>)
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // Check if token exists
        if (!token) {
            return sendUnauthorized(res, 'Access denied. No token provided.');
        }

        // Verify token and decode payload
        const decoded = jwt.verify(token, JWT_SECRET);

        // Find user by ID from token payload
        const user = await findUserById(decoded.id);
        if (!user) {
            return sendUnauthorized(res, 'User no longer exists.');
        }

        // Check if user account is active
        if (!user.isActive) {
            return sendForbidden(res, 'Your account has been deactivated.');
        }

        // Attach user to request object for use in route handlers
        req.user = user;
        next();
    } catch (error) {
        // Handle specific JWT errors
        if (error.name === 'JsonWebTokenError') {
            return sendUnauthorized(res, 'Invalid token.');
        }
        if (error.name === 'TokenExpiredError') {
            return sendUnauthorized(res, 'Token has expired.');
        }
        return sendUnauthorized(res, 'Authentication failed.');
    }
};

/**
 * Restrict routes to specific user roles
 * @middleware
 * @description Creates a middleware that checks if the authenticated user
 * has one of the allowed roles. Must be used after the protect middleware.
 * 
 * @param {...string} roles - Allowed roles (e.g., 'admin', 'user')
 * @returns {Function} Express middleware function
 * 
 * @example
 * // Only admin can access this route
 * router.get('/users', protect, restrictTo('admin'), userController.getAllUsers);
 * 
 * // Both admin and moderator can access
 * router.put('/posts/:id', protect, restrictTo('admin', 'moderator'), postController.update);
 */
const restrictTo = (...roles) => {
    return (req, res, next) => {
        // Check if user's role is in the allowed roles array
        if (!roles.includes(req.user.role)) {
            return sendForbidden(res, 'You do not have permission to perform this action.');
        }
        next();
    };
};

/**
 * Optional authentication - Attach user if token exists, continue otherwise
 * @middleware
 * @description Attempts to authenticate user if a token is provided,
 * but allows the request to continue even without authentication.
 * Useful for routes that have optional user-specific features.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 * 
 * @example
 * // Route works for both guests and authenticated users
 * router.get('/products', optionalAuth, productController.list);
 */
const optionalAuth = async (req, res, next) => {
    try {
        let token;

        // Check for token in Authorization header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // If token exists, try to authenticate
        if (token) {
            const decoded = jwt.verify(token, JWT_SECRET);
            const user = await findUserById(decoded.id);
            if (user && user.isActive) {
                req.user = user;
            }
        }

        // Continue regardless of authentication status
        next();
    } catch (error) {
        // Silently continue without user attached
        next();
    }
};

module.exports = {
    protect,
    restrictTo,
    optionalAuth,
};
