/**
 * @fileoverview User Service Unit Tests
 * @description Tests for user service business logic functions
 */

const mongoose = require('mongoose');
const userService = require('../services/userService');
const User = require('../models/userModel');

describe('User Service Tests', () => {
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
       CREATE USER TESTS
       ============================================ */
    describe('createUser', () => {
        it('should create a new user', async () => {
            const userData = {
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-create1@example.com',
                password: 'password123',
            };

            const user = await userService.createUser(userData);

            expect(user).toBeDefined();
            expect(user.email).toBe(userData.email);
            expect(user.firstName).toBe(userData.firstName);
            expect(user.lastName).toBe(userData.lastName);
        });

        it('should hash the password', async () => {
            const userData = {
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-create2@example.com',
                password: 'password123',
            };

            const user = await userService.createUser(userData);
            const userWithPassword = await User.findById(user._id).select('+password');

            expect(userWithPassword.password).not.toBe(userData.password);
            expect(userWithPassword.password).toMatch(/^\$2[ab]\$/); // bcrypt hash pattern
        });

        it('should set default role to user', async () => {
            const userData = {
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-create3@example.com',
                password: 'password123',
            };

            const user = await userService.createUser(userData);
            expect(user.role).toBe('user');
        });
    });

    /* ============================================
       FIND USER TESTS
       ============================================ */
    describe('findUserByEmail', () => {
        it('should find user by email', async () => {
            await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-find1@example.com',
                password: 'password123',
            });

            const user = await userService.findUserByEmail('svc-find1@example.com');

            expect(user).toBeDefined();
            expect(user.email).toBe('svc-find1@example.com');
        });

        it('should return null for non-existent email', async () => {
            const user = await userService.findUserByEmail('svc-nonexistent@example.com');
            expect(user).toBeNull();
        });

        it('should include password field', async () => {
            await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-find2@example.com',
                password: 'password123',
            });

            const user = await userService.findUserByEmail('svc-find2@example.com');
            expect(user.password).toBeDefined();
        });
    });

    describe('findUserById', () => {
        it('should find user by ID', async () => {
            const createdUser = await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-findid@example.com',
                password: 'password123',
            });

            const user = await userService.findUserById(createdUser._id);

            expect(user).toBeDefined();
            expect(user._id.toString()).toBe(createdUser._id.toString());
        });

        it('should return null for non-existent ID', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const user = await userService.findUserById(fakeId);
            expect(user).toBeNull();
        });
    });

    /* ============================================
       TOKEN GENERATION TESTS
       ============================================ */
    describe('generateToken', () => {
        it('should generate a valid JWT token', async () => {
            const user = await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-token@example.com',
                password: 'password123',
            });

            const token = userService.generateToken(user._id);

            expect(token).toBeDefined();
            expect(typeof token).toBe('string');
            expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
        });
    });

    /* ============================================
       VERIFY CREDENTIALS TESTS
       ============================================ */
    describe('verifyUserCredentials', () => {
        it('should verify valid credentials', async () => {
            await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-verify1@example.com',
                password: 'password123',
            });

            const user = await userService.verifyUserCredentials('svc-verify1@example.com', 'password123');

            expect(user).toBeDefined();
            expect(user.email).toBe('svc-verify1@example.com');
        });

        it('should return null for invalid password', async () => {
            await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-verify2@example.com',
                password: 'password123',
            });

            const user = await userService.verifyUserCredentials('svc-verify2@example.com', 'wrongpassword');

            expect(user).toBeNull();
        });

        it('should return null for non-existent user', async () => {
            const user = await userService.verifyUserCredentials('svc-nonexistent@example.com', 'password123');
            expect(user).toBeNull();
        });

        it('should update lastLogin on successful verification', async () => {
            await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-verify3@example.com',
                password: 'password123',
            });

            const user = await userService.verifyUserCredentials('svc-verify3@example.com', 'password123');

            expect(user.lastLogin).toBeDefined();
            expect(user.lastLogin instanceof Date).toBe(true);
        });
    });

    /* ============================================
       UPDATE USER TESTS
       ============================================ */
    describe('updateUser', () => {
        it('should update user data', async () => {
            const user = await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-update1@example.com',
                password: 'password123',
            });

            const updatedUser = await userService.updateUser(user._id, {
                firstName: 'Jane',
            });

            expect(updatedUser.firstName).toBe('Jane');
            expect(updatedUser.lastName).toBe('Doe'); // Unchanged
        });

        it('should update multiple fields', async () => {
            const user = await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-update2@example.com',
                password: 'password123',
            });

            const updatedUser = await userService.updateUser(user._id, {
                firstName: 'Jane',
                lastName: 'Smith',
            });

            expect(updatedUser.firstName).toBe('Jane');
            expect(updatedUser.lastName).toBe('Smith');
        });

        it('should return null for non-existent user', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const updatedUser = await userService.updateUser(fakeId, { firstName: 'Test' });
            expect(updatedUser).toBeNull();
        });
    });

    /* ============================================
       DELETE USER TESTS
       ============================================ */
    describe('deleteUser', () => {
        it('should delete user', async () => {
            const user = await userService.createUser({
                firstName: 'John',
                lastName: 'Doe',
                email: 'svc-delete@example.com',
                password: 'password123',
            });

            await userService.deleteUser(user._id);

            const deletedUser = await userService.findUserById(user._id);
            expect(deletedUser).toBeNull();
        });

        it('should return null for non-existent user', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const result = await userService.deleteUser(fakeId);
            expect(result).toBeNull();
        });
    });

    /* ============================================
       GET ALL USERS TESTS
       ============================================ */
    describe('getAllUsers', () => {
        it('should return paginated users', async () => {
            // Create multiple users with unique emails
            for (let i = 1; i <= 5; i++) {
                await userService.createUser({
                    firstName: `User${i}`,
                    lastName: 'Test',
                    email: `svc-paginate${i}@example.com`,
                    password: 'password123',
                });
            }

            const result = await userService.getAllUsers(1, 3);

            expect(result.users.length).toBe(3);
            expect(result.pagination.total).toBe(5);
            expect(result.pagination.pages).toBe(2);
            expect(result.pagination.page).toBe(1);
            expect(result.pagination.limit).toBe(3);
        });

        it('should return second page correctly', async () => {
            // Create multiple users
            for (let i = 1; i <= 5; i++) {
                await userService.createUser({
                    firstName: `User${i}`,
                    lastName: 'Test',
                    email: `svc-page2-${i}@example.com`,
                    password: 'password123',
                });
            }

            const result = await userService.getAllUsers(2, 3);

            expect(result.users.length).toBe(2); // Remaining users
            expect(result.pagination.page).toBe(2);
        });

        it('should return empty array for empty database', async () => {
            const result = await userService.getAllUsers(1, 10);

            expect(result.users.length).toBe(0);
            expect(result.pagination.total).toBe(0);
        });
    });
});
