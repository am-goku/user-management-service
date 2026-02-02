/**
 * @fileoverview Application Entry Point
 * @description Main entry point for the User Management Service.
 * Handles database connection, server startup, and process management.
 * @module app
 */

const app = require('./config/server');
const connectDB = require('./config/db');
const { PORT, NODE_ENV } = require('./config/env');
const logger = require('./utils/logger');

/* ============================================
   PROCESS ERROR HANDLERS
   ============================================ */

/**
 * Handle Uncaught Exceptions
 * @description Catches synchronous errors that weren't handled.
 * Logs the error and exits the process to prevent undefined state.
 */
process.on('uncaughtException', (err) => {
    logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    logger.error(err.name, err.message);
    process.exit(1); // Exit with failure code
});

/* ============================================
   SERVER STARTUP
   ============================================ */

/**
 * Initialize and start the server
 * @async
 * @description Connects to MongoDB and starts the Express server.
 * Sets up graceful shutdown handlers for production.
 */
const startServer = async () => {
    try {
        // Step 1: Connect to MongoDB database
        await connectDB();

        // Step 2: Start Express server
        const server = app.listen(PORT, () => {
            logger.info(`Server running in ${NODE_ENV} mode on port ${PORT}`);
        });

        /* ============================================
           GRACEFUL SHUTDOWN HANDLERS
           ============================================ */

        /**
         * Handle Unhandled Promise Rejections
         * @description Catches async errors that weren't handled.
         * Gracefully closes server before exiting.
         */
        process.on('unhandledRejection', (err) => {
            logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
            logger.error(err.name, err.message);
            server.close(() => {
                process.exit(1);
            });
        });

        /**
         * Handle SIGTERM Signal
         * @description Gracefully shuts down when receiving termination signal.
         * Used by process managers (PM2, Docker, Kubernetes).
         */
        process.on('SIGTERM', () => {
            logger.info('👋 SIGTERM RECEIVED. Shutting down gracefully');
            server.close(() => {
                logger.info('💥 Process terminated!');
            });
        });

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Start the application
startServer();
