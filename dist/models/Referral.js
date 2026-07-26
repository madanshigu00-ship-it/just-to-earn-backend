"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const referralSchema = new mongoose_1.Schema({
    referrerUserId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    referredUserId: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true, unique: true },
    bonusAmount: { type: Number, default: 0 },
    commissionAmount: { type: Number, default: 0 },
    status: { type: String, enum: ["pending", "active", "completed", "rejected"], default: "active" },
    ipHash: { type: String, trim: true },
    deviceFingerprint: { type: String, trim: true },
}, { timestamps: true });
exports.default = (0, mongoose_1.model)("Referral", referralSchema);
//# sourceMappingURL=Referral.js.map