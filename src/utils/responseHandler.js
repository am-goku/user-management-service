/**
 * Standardized response handler for API responses
 */

const sendSuccess = (res, statusCode = 200, message = 'Success', data = null) => {
    const response = {
        success: true,
        message,
        ...(data && { data }),
    };
    return res.status(statusCode).json(response);
};

const sendError = (res, statusCode = 500, message = 'Internal Server Error', errors = null) => {
    const response = {
        success: false,
        message,
        ...(errors && { errors }),
    };
    return res.status(statusCode).json(response);
};

const sendCreated = (res, message = 'Resource created successfully', data = null) => {
    return sendSuccess(res, 201, message, data);
};

const sendNotFound = (res, message = 'Resource not found') => {
    return sendError(res, 404, message);
};

const sendUnauthorized = (res, message = 'Unauthorized access') => {
    return sendError(res, 401, message);
};

const sendForbidden = (res, message = 'Access forbidden') => {
    return sendError(res, 403, message);
};

const sendBadRequest = (res, message = 'Bad request', errors = null) => {
    return sendError(res, 400, message, errors);
};

module.exports = {
    sendSuccess,
    sendError,
    sendCreated,
    sendNotFound,
    sendUnauthorized,
    sendForbidden,
    sendBadRequest,
};
