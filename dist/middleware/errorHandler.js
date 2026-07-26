"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.notFound = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const notFound = (req, res) => {
    res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};
exports.notFound = notFound;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const errorHandler = (err, req, res, next) => {
    let statusCode = err instanceof catchAsync_1.AppError ? err.statusCode : 500;
    let message = err.message || "Internal server error";
    // Mongoose duplicate key
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0];
        message = `That ${field || "value"} is already in use.`;
    }
    // Mongoose validation error
    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
    }
    // Malformed ObjectId
    if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid value for ${err.path}.`;
    }
    if (process.env.NODE_ENV !== "production") {
        console.error(err);
    }
    res.status(statusCode).json({
        success: false,
        message,
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map