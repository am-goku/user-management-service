/**
 * @fileoverview User Model
 * @description Mongoose schema and model definition for User documents.
 * Includes password hashing, validation, and instance methods.
 * @module models/userModel
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { BCRYPT_SALT_ROUNDS } = require('../config/env');

/**
 * User Schema Definition
 * @typedef {Object} User
 * @property {string} firstName - User's first name (required, max 50 chars)
 * @property {string} lastName - User's last name (required, max 50 chars)
 * @property {string} email - User's email (required, unique, lowercase)
 * @property {string} password - Hashed password (required, min 8 chars, excluded from queries)
 * @property {string} role - User role: 'user' or 'admin' (default: 'user')
 * @property {boolean} isActive - Account active status (default: true)
 * @property {boolean} isVerified - Email verification status (default: false)
 * @property {Date} lastLogin - Timestamp of last successful login
 * @property {string} passwordResetToken - Token for password reset functionality
 * @property {Date} passwordResetExpires - Expiration time for reset token
 * @property {Date} createdAt - Document creation timestamp (auto)
 * @property {Date} updatedAt - Document update timestamp (auto)
 */
const userSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: [true, 'First name is required'],
            trim: true,
            maxlength: [50, 'First name cannot exceed 50 characters'],
        },
        lastName: {
            type: String,
            required: [true, 'Last name is required'],
            trim: true,
            maxlength: [50, 'Last name cannot exceed 50 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                'Please provide a valid email address',
            ],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            select: false, // Exclude password from query results by default
        },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user',
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isVerified: {
            type: Boolean,
            default: false,
        },
        lastLogin: {
            type: Date,
        },
        passwordResetToken: String,
        passwordResetExpires: Date,
    },
    {
        timestamps: true,  // Adds createdAt and updatedAt fields
        toJSON: { virtuals: true },   // Include virtuals when converting to JSON
        toObject: { virtuals: true }, // Include virtuals when converting to Object
    }
);

/* ============================================
   VIRTUAL PROPERTIES
   ============================================ */

/**
 * Virtual property for user's full name
 * @returns {string} Concatenated first and last name
 * @example user.fullName // "John Doe"
 */
userSchema.virtual('fullName').get(function () {
    return `${this.firstName} ${this.lastName}`;
});

/* ============================================
   MIDDLEWARE (HOOKS)
   ============================================ */

/**
 * Pre-save middleware to hash password
 * @description Automatically hashes the password before saving if it has been modified.
 * Uses bcrypt with configurable salt rounds from environment.
 */
userSchema.pre('save', async function (next) {
    // Only hash password if it has been modified (or is new)
    if (!this.isModified('password')) return next();

    // Hash password with bcrypt
    this.password = await bcrypt.hash(this.password, BCRYPT_SALT_ROUNDS);
    next();
});

/* ============================================
   INSTANCE METHODS
   ============================================ */

/**
 * Compare candidate password with stored hashed password
 * @param {string} candidatePassword - Plain text password to verify
 * @returns {Promise<boolean>} True if passwords match, false otherwise
 * 
 * @example
 * const isMatch = await user.comparePassword('password123');
 * if (isMatch) { // Password correct }
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Create and export the User model
const User = mongoose.model('User', userSchema);

module.exports = User;
