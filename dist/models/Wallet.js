"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const walletSchema = new mongoose_1.Schema({
    user: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    balance: {
        type: Number,
        default: 0
    },
    totalEarned: {
        type: Number,
        default: 0
    },
    referralEarnings: {
        type: Number,
        default: 0
    },
    pending: {
        type: Number,
        default: 0
    },
    withdrawn: {
        type: Number,
        default: 0
    },
    transactions: [{
            type: {
                type: String,
                enum: ["earning", "withdrawal", "referral"],
                default: "earning"
            },
            amount: { type: Number, default: 0 },
            linkId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Url" },
            country: { type: String, default: "Unknown" },
            timestamp: { type: Date, default: () => new Date() },
            status: { type: String, default: "completed" },
            description: { type: String, default: "" }
        }]
}, {
    timestamps: true
});
exports.default = (0, mongoose_1.model)("Wallet", walletSchema);
//# sourceMappingURL=Wallet.js.map