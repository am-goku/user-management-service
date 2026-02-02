/**
 * @fileoverview User Controller Integration Tests
 * @description Tests for user registration, login, and profile endpoints
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../config/server');
const User = require('../models/userModel');

describe('User Controller Tests', () => {
    let testUser;
    let authToken;

    // Connect to test database before running tests
    beforeAll(async () => {
        const testDbUri = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/user-management-test';

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }

        await mongoose.connect(testDbUri);
        // Clear database at start
        await User.deleteMany({});
    });

    // Cleanup and disconnect after all tests
    afterAll(async () => {
        await User.deleteMany({});
        await mongoose.connection.close();
    });

    // Clear users before each test for isolation
    beforeEach(async () => {
        await User.deleteMany({});
    });

    /* ============================================
       REGISTRATION TESTS
       ============================================ */
    describe('POST /api/users/register', () => {
        it('should register a new user successfully', async () => {
            const res = await request(app)
                .post('/api/users/register')
                .send({
                    firstName: 'John',
                    lastName: 'Doe',
                    email: 'ctrl-john@example.com',
                    password: 'password123',
                    confirmPassword: 'password123',
                });

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe('ctrl-john@example.com');
            expect(res.body.data.token).toBeDefined();
        });

        it('should fail with invalid email', async () => {
            const res = await request(app)
                .post('/api/users/register')
                .send({
                    firstName: 'John',
                    lastName: 'Doe',
                    email: 'invalid-email',
                    password: 'password123',
                    confirmPassword: 'password123',
                });

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should fail with mismatched passwords', async () => {
            const res = await request(app)
                .post('/api/users/register')
                .send({
                    firstName: 'John',
                    lastName: 'Doe',
                    email: 'ctrl-john2@example.com',
                    password: 'password123',
                    confirmPassword: 'differentpassword',
                });

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
        });

        it('should fail with duplicate email', async () => {
            // Create first user
            await User.create({
                firstName: 'Existing',
                lastName: 'User',
                email: 'ctrl-existing@example.com',
                password: 'password123',
            });

            // Try to register with same email
            const res = await request(app)
                .post('/api/users/register')
                .send({
                    firstName: 'New',
                    lastName: 'User',
                    email: 'ctrl-existing@example.com',
                    password: 'password123',
                    confirmPassword: 'password123',
                });

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });

    /* ============================================
       LOGIN TESTS
       ============================================ */
    describe('POST /api/users/login', () => {
        beforeEach(async () => {
            await User.deleteMany({});
            testUser = await User.create({
                firstName: 'Test',
                lastName: 'User',
                email: 'ctrl-test@example.com',
                password: 'password123',
            });
        });

        it('should login successfully with valid credentials', async () => {
            const res = await request(app)
                .post('/api/users/login')
                .send({
                    email: 'ctrl-test@example.com',
                    password: 'password123',
                });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.token).toBeDefined();
            expect(res.body.data.user.email).toBe('ctrl-test@example.com');
        });

        it('should fail with invalid password', async () => {
            const res = await request(app)
                .post('/api/users/login')
                .send({
                    email: 'ctrl-test@example.com',
                    password: 'wrongpassword',
                });

            expect(res.statusCode).toBe(401);
            expect(res.body.success).toBe(false);
        });

        it('should fail with non-existent email', async () => {
            const res = await request(app)
                .post('/api/users/login')
                .send({
                    email: 'ctrl-nonexistent@example.com',
                    password: 'password123',
                });

            expect(res.statusCode).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });

    /* ============================================
       PROFILE TESTS
       ============================================ */
    describe('GET /api/users/profile', () => {
        beforeEach(async () => {
            await User.deleteMany({});
            testUser = await User.create({
                firstName: 'Test',
                lastName: 'User',
                email: 'ctrl-profile@example.com',
                password: 'password123',
            });

            const loginRes = await request(app)
                .post('/api/users/login')
                .send({
                    email: 'ctrl-profile@example.com',
                    password: 'password123',
                });
            authToken = loginRes.body.data.token;
        });

        it('should get user profile with valid token', async () => {
            const res = await request(app)
                .get('/api/users/profile')
                .set('Authorization', `Bearer ${authToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe('ctrl-profile@example.com');
        });

        it('should fail without token', async () => {
            const res = await request(app)
                .get('/api/users/profile');

            expect(res.statusCode).toBe(401);
            expect(res.body.success).toBe(false);
        });

        it('should fail with invalid token', async () => {
            const res = await request(app)
                .get('/api/users/profile')
                .set('Authorization', 'Bearer invalid-token');

            expect(res.statusCode).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });
});
