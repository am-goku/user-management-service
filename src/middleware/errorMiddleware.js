/**
 * @fileoverview Error Handling Middleware
 * @description Global error handling middleware with custom AppError class.
 * Provides consistent error responses and handles various error types.
 * @module middleware/errorMiddleware
 */

const logger = require('../utils/logger');
const { NODE_ENV } = require('../config/env');

/**
 * Custom Application Error Class
 * @class AppError
 * @extends Error
 * @description Creates operational errors with HTTP status codes.
 * Operational errors are expected errors that can be handled gracefully.
 * 
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (4xx or 5xx)
 * 
 * @example
 * throw new AppError('User not found', 404);
 * throw new AppError('Invalid input', 400);
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true; // Distinguishes from programming errors

        // Capture stack trace, excluding constructor call
        Error.captureStackTrace(this, this.constructor);
    }
}

/* ============================================
   ERROR TYPE HANDLERS
   ============================================ */

/**
 * Handle MongoDB CastError (invalid ObjectId)
 * @param {Object} err - MongoDB CastError
 * @returns {AppError} Formatted application error
 */
const handleCastErrorDB = (err) => {
    const message = `Invalid ${err.path}: ${err.value}`;
    return new AppError(message, 400);
};

/**
 * Handle MongoDB Duplicate Key Error (code 11000)
 * @param {Object} err - MongoDB duplicate key error
 * @returns {AppError} Formatted application error
 */
const handleDuplicateFieldsDB = (err) => {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} already exists. Please use another value.`;
    return new AppError(message, 400);
};

/**
 * Handle Mongoose Validation Error
 * @param {Object} err - Mongoose validation error
 * @returns {AppError} Formatted application error with all validation messages
 */
const handleValidationErrorDB = (err) => {
    const errors = Object.values(err.errors).map((el) => el.message);
    const message = `Invalid input data. ${errors.join('. ')}`;
    return new AppError(message, 400);
};

/**
 * Handle JWT Invalid Token Error
 * @returns {AppError} Formatted authentication error
 */
const handleJWTError = () => new AppError('Invalid token. Please log in again.', 401);

/**
 * Handle JWT Expired Token Error
 * @returns {AppError} Formatted authentication error
 */
const handleJWTExpiredError = () => new AppError('Your token has expired. Please log in again.', 401);

/* ============================================
   ERROR RESPONSE FORMATTERS
   ============================================ */

/**
 * Send detailed error response in development
 * @param {Object} err - Error object
 * @param {Object} res - Express response object
 */
const sendErrorDev = (err, res) => {
    res.status(err.statusCode).json({
        success: false,
        error: err,
        message: err.message,
        stack: err.stack, // Include stack trace for debugging
    });
};

/**
 * Send sanitized error response in production
 * @param {Object} err - Error object
 * @param {Object} res - Express response object
 * @description Only sends detailed message for operational errors.
 * Programming errors get a generic message for security.
 */
const sendErrorProd = (err, res) => {
    if (err.isOperational) {
        // Operational error: send message to client
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    } else {
        // Programming/unknown error: log and send generic message
        logger.error('ERROR 💥:', err);
        res.status(500).json({
            success: false,
            message: 'Something went wrong!',
        });
    }
};

/* ============================================
   EXPRESS MIDDLEWARE FUNCTIONS
   ============================================ */

/**
 * Global Error Handler Middleware
 * @middleware
 * @description Catches all errors passed to next() and sends appropriate response.
 * Must be the last middleware in the chain.
 * 
 * @param {Object} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 * 
 * @example
 * // In app.js - must be after all routes
 * app.use(globalErrorHandler);
 */
const globalErrorHandler = (err, req, res, next) => {
    // Set default values
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    if (NODE_ENV === 'development') {
        // Development: send full error details
        sendErrorDev(err, res);
    } else {
        // Production: handle specific error types
        let error = { ...err };
        error.message = err.message;

        // Transform known error types
        if (err.name === 'CastError') error = handleCastErrorDB(error);
        if (err.code === 11000) error = handleDuplicateFieldsDB(error);
        if (err.name === 'ValidationError') error = handleValidationErrorDB(error);
        if (err.name === 'JsonWebTokenError') error = handleJWTError();
        if (err.name === 'TokenExpiredError') error = handleJWTExpiredError();

        sendErrorProd(error, res);
    }
};

/**
 * 404 Not Found Handler
 * @middleware
 * @description Catches requests to undefined routes.
 * Should be placed after all route definitions.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const notFound = (req, res, next) => {
    const error = new AppError(`Route ${req.originalUrl} not found`, 404);
    next(error);
};

module.exports = {
    AppError,
    globalErrorHandler,
    notFound,
};
