"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const analyticsSchema = new mongoose_1.Schema({
    urlId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Url",
        required: true,
        index: true
    },
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    visitorKey: {
        type: String,
        required: true,
        index: true
    },
    ip: {
        type: String,
        required: true
    },
    country: {
        type: String,
        default: "Unknown"
    },
    city: {
        type: String,
        default: "Unknown"
    },
    device: {
        type: String,
        default: "Unknown"
    },
    browser: {
        type: String,
        default: "Unknown"
    },
    os: {
        type: String,
        default: "Unknown"
    },
    referrer: {
        type: String,
        default: "Direct"
    },
    // Earnings
    views: {
        type: Number,
        default: 1
    },
    earnings: {
        type: Number,
        default: 0
    },
    cpm: {
        type: Number,
        default: 0
    },
    referralEarnings: {
        type: Number,
        default: 0
    },
    rewardClaimed: {
        type: Boolean,
        default: false
    },
    completionStatus: {
        type: String,
        enum: ["pending", "completed", "expired"],
        default: "pending"
    },
    firstSeenAt: {
        type: Date,
        default: () => new Date()
    },
    lastSeenAt: {
        type: Date,
        default: () => new Date()
    },
    cooldownUntil: {
        type: Date,
        default: () => new Date()
    },
    viewCount: {
        type: Number,
        default: 1
    },
    botDetected: {
        type: Boolean,
        default: false
    },
    blocked: {
        type: Boolean,
        default: false
    },
    claimedAt: {
        type: Date
    },
    completedAt: {
        type: Date
    },
    timestamp: {
        type: Date,
        default: () => new Date(),
        index: true
    }
});
exports.default = (0, mongoose_1.model)("Analytics", analyticsSchema);
//# sourceMappingURL=Analytics.js.map