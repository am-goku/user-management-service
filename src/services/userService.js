/**
 * @fileoverview User Service
 * @description Business logic layer for user operations including CRUD operations,
 * authentication helpers, and token management.
 * @module services/userService
 */

const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

/**
 * Generate a JWT token for user authentication
 * @param {string} userId - The MongoDB ObjectId of the user
 * @returns {string} Signed JWT token
 * 
 * @example
 * const token = generateToken(user._id);
 * // Returns: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 */
const generateToken = (userId) => {
    return jwt.sign(
        { id: userId },      // Payload: user ID
        JWT_SECRET,          // Secret key for signing
        { expiresIn: JWT_EXPIRES_IN }  // Token expiration time
    );
};

/**
 * Create a new user in the database
 * @param {Object} userData - User data object
 * @param {string} userData.firstName - User's first name
 * @param {string} userData.lastName - User's last name
 * @param {string} userData.email - User's email (must be unique)
 * @param {string} userData.password - User's password (will be hashed)
 * @returns {Promise<Object>} Created user document
 * 
 * @throws {Error} If email already exists or validation fails
 */
const createUser = async (userData) => {
    const user = await User.create(userData);
    return user;
};

/**
 * Find a user by their email address
 * @param {string} email - Email address to search for
 * @returns {Promise<Object|null>} User document with password field, or null if not found
 * 
 * @note Password field is included for authentication purposes
 */
const findUserByEmail = async (email) => {
    return await User.findOne({ email }).select('+password');
};

/**
 * Find a user by their MongoDB ObjectId
 * @param {string} id - User's MongoDB ObjectId
 * @returns {Promise<Object|null>} User document (without password), or null if not found
 */
const findUserById = async (id) => {
    return await User.findById(id);
};

/**
 * Update a user's information
 * @param {string} id - User's MongoDB ObjectId
 * @param {Object} updateData - Fields to update
 * @param {string} [updateData.firstName] - New first name
 * @param {string} [updateData.lastName] - New last name
 * @param {string} [updateData.email] - New email
 * @param {string} [updateData.role] - New role (user/admin)
 * @param {boolean} [updateData.isActive] - Active status
 * @returns {Promise<Object|null>} Updated user document, or null if not found
 */
const updateUser = async (id, updateData) => {
    return await User.findByIdAndUpdate(
        id,
        updateData,
        {
            new: true,           // Return updated document
            runValidators: true, // Run schema validators on update
        }
    );
};

/**
 * Delete a user from the database
 * @param {string} id - User's MongoDB ObjectId
 * @returns {Promise<Object|null>} Deleted user document, or null if not found
 * 
 * @warning This is a permanent deletion. Consider soft delete for production.
 */
const deleteUser = async (id) => {
    return await User.findByIdAndDelete(id);
};

/**
 * Get all users with pagination support
 * @param {number} [page=1] - Current page number (1-indexed)
 * @param {number} [limit=10] - Number of users per page
 * @returns {Promise<Object>} Object containing users array and pagination metadata
 * 
 * @example
 * const result = await getAllUsers(1, 10);
 * // Returns:
 * // {
 * //   users: [...],
 * //   pagination: { page: 1, limit: 10, total: 50, pages: 5 }
 * // }
 */
const getAllUsers = async (page = 1, limit = 10) => {
    // Calculate number of documents to skip
    const skip = (page - 1) * limit;

    // Fetch users with pagination
    const users = await User.find()
        .skip(skip)
        .limit(limit);

    // Get total count for pagination metadata
    const total = await User.countDocuments();

    return {
        users,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
        },
    };
};

/**
 * Verify user credentials and update last login timestamp
 * @param {string} email - User's email address
 * @param {string} password - Password to verify
 * @returns {Promise<Object|null>} User document if credentials valid, null otherwise
 * 
 * @description This function:
 * 1. Finds user by email
 * 2. Compares password using bcrypt
 * 3. Updates lastLogin timestamp on success
 * 4. Returns null if credentials are invalid
 */
const verifyUserCredentials = async (email, password) => {
    // Find user with password field included
    const user = await findUserByEmail(email);

    // Return null if user not found or password doesn't match
    if (!user || !(await user.comparePassword(password))) {
        return null;
    }

    // Update last login timestamp
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    return user;
};

// Export all service functions
module.exports = {
    generateToken,
    createUser,
    findUserByEmail,
    findUserById,
    updateUser,
    deleteUser,
    getAllUsers,
    verifyUserCredentials,
};
