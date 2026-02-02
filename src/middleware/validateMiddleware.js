const Joi = require('joi');
const { sendBadRequest } = require('../utils/responseHandler');

/**
 * Joi validation schemas
 */
const schemas = {
    registration: Joi.object({
        firstName: Joi.string()
            .trim()
            .min(1)
            .max(50)
            .required()
            .messages({
                'string.empty': 'First name is required',
                'string.max': 'First name cannot exceed 50 characters',
                'any.required': 'First name is required',
            }),
        lastName: Joi.string()
            .trim()
            .min(1)
            .max(50)
            .required()
            .messages({
                'string.empty': 'Last name is required',
                'string.max': 'Last name cannot exceed 50 characters',
                'any.required': 'Last name is required',
            }),
        email: Joi.string()
            .trim()
            .lowercase()
            .email()
            .required()
            .messages({
                'string.empty': 'Email is required',
                'string.email': 'Please provide a valid email address',
                'any.required': 'Email is required',
            }),
        password: Joi.string()
            .min(8)
            .required()
            .messages({
                'string.empty': 'Password is required',
                'string.min': 'Password must be at least 8 characters',
                'any.required': 'Password is required',
            }),
        confirmPassword: Joi.string()
            .valid(Joi.ref('password'))
            .required()
            .messages({
                'any.only': 'Passwords do not match',
                'any.required': 'Confirm password is required',
            }),
    }),

    login: Joi.object({
        email: Joi.string()
            .trim()
            .required()
            .messages({
                'string.empty': 'Email is required',
                'any.required': 'Email is required',
            }),
        password: Joi.string()
            .required()
            .messages({
                'string.empty': 'Password is required',
                'any.required': 'Password is required',
            }),
    }),

    userUpdate: Joi.object({
        firstName: Joi.string()
            .trim()
            .min(1)
            .max(50)
            .messages({
                'string.empty': 'First name cannot be empty',
                'string.max': 'First name cannot exceed 50 characters',
            }),
        lastName: Joi.string()
            .trim()
            .min(1)
            .max(50)
            .messages({
                'string.empty': 'Last name cannot be empty',
                'string.max': 'Last name cannot exceed 50 characters',
            }),
        email: Joi.string()
            .trim()
            .lowercase()
            .email()
            .messages({
                'string.empty': 'Email cannot be empty',
                'string.email': 'Please provide a valid email address',
            }),
        role: Joi.string()
            .valid('user', 'admin')
            .messages({
                'any.only': 'Role must be either user or admin',
            }),
        isActive: Joi.boolean(),
    }),

    passwordChange: Joi.object({
        currentPassword: Joi.string()
            .required()
            .messages({
                'string.empty': 'Current password is required',
                'any.required': 'Current password is required',
            }),
        newPassword: Joi.string()
            .min(8)
            .required()
            .messages({
                'string.empty': 'New password is required',
                'string.min': 'New password must be at least 8 characters',
                'any.required': 'New password is required',
            }),
        confirmNewPassword: Joi.string()
            .valid(Joi.ref('newPassword'))
            .required()
            .messages({
                'any.only': 'New passwords do not match',
                'any.required': 'Confirm new password is required',
            }),
    }),
};

/**
 * Generic validation middleware factory
 */
const validate = (schemaName) => {
    return (req, res, next) => {
        const schema = schemas[schemaName];
        if (!schema) {
            return next(new Error(`Validation schema '${schemaName}' not found`));
        }

        const { error, value } = schema.validate(req.body, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errors = error.details.map((detail) => detail.message);
            return sendBadRequest(res, 'Validation failed', errors);
        }

        // Replace req.body with validated and sanitized value
        req.body = value;
        next();
    };
};

/**
 * Validate registration input
 */
const validateRegistration = validate('registration');

/**
 * Validate login input
 */
const validateLogin = validate('login');

/**
 * Validate user update input
 */
const validateUserUpdate = validate('userUpdate');

/**
 * Validate password change input
 */
const validatePasswordChange = validate('passwordChange');

module.exports = {
    validate,
    validateRegistration,
    validateLogin,
    validateUserUpdate,
    validatePasswordChange,
    schemas,
};
