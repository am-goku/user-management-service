/**
 * @fileoverview Jest Configuration
 * @description Configuration for running tests with Jest
 */

module.exports = {
    // Use Node.js test environment
    testEnvironment: 'node',

    // Run tests serially to avoid database conflicts
    maxWorkers: 1,

    // Test file patterns
    testMatch: ['**/tests/**/*.test.js'],

    // Coverage configuration
    collectCoverageFrom: [
        'src/**/*.js',
        '!src/tests/**',
        '!src/app.js',
    ],

    // Timeout for async operations (10 seconds)
    testTimeout: 10000,

    // Clear mocks between tests
    clearMocks: true,

    // Force exit after tests complete
    forceExit: true,

    // Detect open handles
    detectOpenHandles: true,

    // Verbose output
    verbose: true,
};
