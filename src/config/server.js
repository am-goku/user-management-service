/**
 * @fileoverview Server Configuration
 * @description Main Express application setup and configuration.
 * Creates and configures the Express app with middleware, routes, and error handling.
 * @module config/server
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const logger = require('../utils/logger');
const userRoutes = require('../routes/userRoutes');
const { globalErrorHandler, notFound } = require('../middleware/errorMiddleware');

// Initialize Express application
const app = express();

/* ============================================
   CUSTOM MIDDLEWARE
   ============================================ */

/**
 * Winston-based HTTP Request Logger
 * @middleware
 * @description Logs all incoming HTTP requests with method, URL, status, and duration.
 * Uses Winston logger with color-coded output based on status code.
 * Replaces morgan middleware with Winston for consistent logging.
 */
const requestLogger = (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.http(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
    });

    next();
};

/* ============================================
   MIDDLEWARE CONFIGURATION
   ============================================ */

// Security: Set various HTTP headers for protection
app.use(helmet());

// CORS: Enable Cross-Origin Resource Sharing
app.use(cors());

// Logging: Log all HTTP requests
app.use(requestLogger);

// Body Parsing: Parse JSON request bodies
app.use(express.json());

// Body Parsing: Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

/* ============================================
   ROUTES
   ============================================ */

/**
 * Health Check Endpoint
 * @route GET /health
 * @desc Simple endpoint to verify server is running
 * @access Public
 */
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
    });
});

// User Routes - All user-related endpoints
app.use('/api/users', userRoutes);

/* ============================================
   ERROR HANDLING
   ============================================ */

// 404 Handler - Catch undefined routes
app.use(notFound);

// Global Error Handler - Must be last middleware
app.use(globalErrorHandler);

module.exports = app;
