"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireApiKey = exports.restrictToAdmin = exports.protect = void 0;
const User_1 = __importDefault(require("../models/User"));
const ApiKey_1 = __importDefault(require("../models/ApiKey"));
const jwt_1 = require("../utils/jwt");
const catchAsync_1 = require("../utils/catchAsync");
/**
 * Requires a valid JWT, either from the auth cookie or an Authorization
 * header, and attaches the authenticated user to the request.
 */
const protect = async (req, res, next) => {
    try {
        let token;
        const cookieName = process.env.JWT_COOKIE_NAME || "jte_token";
        console.log("AUTH HEADER:", req.headers.authorization);
        console.log("COOKIE TOKEN:", req.cookies?.[cookieName]);
        const authHeader = req.headers.authorization;
        const bearerToken = authHeader?.split(" ")[1] || authHeader;
        token = bearerToken || req.cookies?.[cookieName] || req.cookies?.token;
        console.log("TOKEN:", token);
        if (!token) {
            return next(new catchAsync_1.AppError("You are not logged in. Please log in to continue.", 401));
        }
        const decoded = (0, jwt_1.verifyToken)(token);
        console.log("[AUTH] JWT user id:", decoded.id);
        const user = await User_1.default.findById(decoded.id);
        console.log("[AUTH] DB user id:", user?._id?.toString());
        if (!user) {
            return next(new catchAsync_1.AppError("The user belonging to this token no longer exists.", 401));
        }
        if (user.isBlocked) {
            return next(new catchAsync_1.AppError("Your account has been blocked. Contact support.", 403));
        }
        req.user = user;
        next();
    }
    catch (err) {
        next(new catchAsync_1.AppError("Invalid or expired session. Please log in again.", 401));
    }
};
exports.protect = protect;
/** Restricts a route to admins only. Use after `protect`. */
const restrictToAdmin = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return next(new catchAsync_1.AppError("You do not have permission to perform this action.", 403));
    }
    next();
};
exports.restrictToAdmin = restrictToAdmin;
/**
 * Authenticates requests to the public developer API using an
 * `x-api-key` header instead of a user session.
 */
const requireApiKey = async (req, res, next) => {
    try {
        const key = req.headers["x-api-key"];
        if (!key || typeof key !== "string") {
            return next(new catchAsync_1.AppError("Missing API key. Include it in the x-api-key header.", 401));
        }
        const apiKey = await ApiKey_1.default.findOne({ key, isActive: true });
        if (!apiKey) {
            return next(new catchAsync_1.AppError("Invalid or revoked API key.", 401));
        }
        const user = await User_1.default.findById(apiKey.owner);
        if (!user || user.isBlocked) {
            return next(new catchAsync_1.AppError("This API key's account is not available.", 403));
        }
        apiKey.lastUsedAt = new Date();
        await apiKey.save();
        req.user = user;
        next();
    }
    catch (err) {
        next(new catchAsync_1.AppError("API authentication failed.", 401));
    }
};
exports.requireApiKey = requireApiKey;
//# sourceMappingURL=auth.js.map