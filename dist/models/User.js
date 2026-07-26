"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const bcrypt = __importStar(require("bcryptjs"));
const generateShortCode_1 = require("../utils/generateShortCode");
const userSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    plan: { type: String, enum: ["free", "pro", "enterprise"], default: "free" },
    isBlocked: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    referralCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    referredBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    referralCount: { type: Number, default: 0 },
    referralEarnings: { type: Number, default: 0 },
    referralEnabled: { type: Boolean, default: true },
    referralBonusAmount: { type: Number, default: 1 },
    referralCommissionPercent: { type: Number, default: 10 },
    verifyOtp: { type: String, select: false },
    verifyOtpExpires: { type: Date, select: false },
    emailVerificationToken: { type: String, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    resetOtp: { type: String, select: false },
    resetOtpExpires: { type: Date, select: false },
    personalInfo: {
        profileImage: { type: String },
        firstName: { type: String, trim: true },
        lastName: { type: String, trim: true },
        username: { type: String, trim: true, lowercase: true },
        email: { type: String, trim: true, lowercase: true },
        phone: { type: String, trim: true },
        dateOfBirth: { type: String, trim: true },
        gender: { type: String, trim: true },
        country: { type: String, trim: true },
        countryCode: { type: String, trim: true, uppercase: true },
        language: { type: String, trim: true },
        timezone: { type: String, trim: true },
    },
    billingAddress: {
        address: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        zip: { type: String, trim: true },
        country: { type: String, trim: true },
    },
    withdrawalInfo: {
        paymentMethod: { type: String, trim: true },
        bankDetails: { type: String, trim: true },
        usdtWallet: { type: String, trim: true },
        binanceDetails: { type: String, trim: true },
        paypalWiseDetails: { type: String, trim: true },
    },
    linksCreatedThisMonth: { type: Number, default: 0 },
    linksResetAt: { type: Date, default: () => new Date() },
}, { timestamps: true });
userSchema.pre("save", async function (next) {
    if (!this.referralCode) {
        let code = (0, generateShortCode_1.generateReferralCode)();
        while (await this.model("User").findOne({ referralCode: code })) {
            code = (0, generateShortCode_1.generateReferralCode)();
        }
        this.referralCode = code;
    }
    if (this.isModified("password")) {
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
    }
    next();
});
userSchema.methods.comparePassword = function (candidate) {
    return bcrypt.compare(candidate, this.password);
};
exports.default = (0, mongoose_1.model)("User", userSchema);
//# sourceMappingURL=User.js.map