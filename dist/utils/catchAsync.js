"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = exports.catchAsync = void 0;
/**
 * Wraps an async route handler so rejected promises are forwarded to
 * Express's error handling middleware instead of crashing the process.
 */
const catchAsync = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};
exports.catchAsync = catchAsync;
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
//# sourceMappingURL=catchAsync.js.map