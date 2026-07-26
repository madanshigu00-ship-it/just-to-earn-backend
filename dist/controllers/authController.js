"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.verifyRegistrationOtp = exports.getMe = exports.logout = exports.forgotPassword = exports.login = exports.register = void 0;
const crypto_1 = __importDefault(require("crypto"));
const User_1 = __importDefault(require("../models/User"));
const Wallet_1 = __importDefault(require("../models/Wallet"));
const Referral_1 = __importDefault(require("../models/Referral"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const emailService_1 = require("../services/emailService");
const jwt_1 = require("../utils/jwt");
// REGISTER USER
const register = async (req, res) => {
    try {
        const { name, email, password, referralCode } = req.body;
        const normalizedEmail = String(email || "")
            .trim()
            .toLowerCase();
        let referredByUser = null;
        const normalizedReferralCode = String(referralCode || "").trim().toUpperCase();
        if (normalizedReferralCode) {
            referredByUser = await User_1.default.findOne({ referralCode: normalizedReferralCode, referralEnabled: { $ne: false } });
            if (referredByUser && (referredByUser.email === normalizedEmail || referredByUser._id.toString() === req.body?.referrerId)) {
                referredByUser = null;
            }
        }
        const existUser = await User_1.default.findOne({
            email: normalizedEmail
        });
        if (existUser) {
            return res.status(400).json({
                message: "Email already exists"
            });
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const user = await User_1.default.create({
            name,
            email: normalizedEmail,
            password,
            referredBy: referredByUser?._id,
            isVerified: false,
            verifyOtp: otp,
            verifyOtpExpires: new Date(Date.now() + 10 * 60 * 1000)
        });
        if (referredByUser) {
            const existingReferral = await Referral_1.default.findOne({ referredUserId: user._id });
            if (!existingReferral) {
                const ipHash = crypto_1.default.createHash("sha256").update(String(req.headers["x-forwarded-for"] || req.ip || "unknown")).digest("hex");
                const deviceFingerprint = crypto_1.default.createHash("sha256").update(String(req.headers["user-agent"] || "unknown")).digest("hex");
                const bonusAmount = Number(referredByUser.referralBonusAmount ?? 1);
                await Referral_1.default.create({
                    referrerUserId: referredByUser._id,
                    referredUserId: user._id,
                    bonusAmount,
                    commissionAmount: 0,
                    status: "active",
                    ipHash,
                    deviceFingerprint,
                });
                await User_1.default.findByIdAndUpdate(referredByUser._id, {
                    $inc: { referralCount: 1, referralEarnings: bonusAmount },
                });
                await Wallet_1.default.findOneAndUpdate({ user: referredByUser._id }, {
                    $inc: {
                        balance: bonusAmount,
                        totalEarned: bonusAmount,
                        referralEarnings: bonusAmount,
                    },
                    $push: {
                        transactions: {
                            type: "referral",
                            amount: bonusAmount,
                            country: "Unknown",
                            timestamp: new Date(),
                            status: "completed",
                            description: "Signup bonus",
                        },
                    },
                }, { upsert: true, new: true });
            }
        }
        await (0, emailService_1.sendVerificationEmail)(normalizedEmail, otp);
        user.password = undefined;
        res.status(201).json({
            message: "Verification OTP sent to your email",
            user
        });
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Register failed",
            error: error.message
        });
    }
};
exports.register = register;
// LOGIN USER
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = String(email || "").trim().toLowerCase();
        console.log("LOGIN TRY:", normalizedEmail);
        const user = await User_1.default.findOne({ email: normalizedEmail })
            .select("+password");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        if (user.isVerified === false) {
            return res.status(403).json({
                message: "Please verify your email first"
            });
        }
        const match = await bcryptjs_1.default.compare(password, user.password);
        if (!match) {
            return res.status(400).json({
                message: "Invalid password"
            });
        }
        const token = (0, jwt_1.signToken)(user._id, user.role);
        console.log("[AUTH] Issued token for user:", user._id.toString());
        user.password = undefined;
        res.json({
            message: "Login successful",
            token,
            user
        });
    }
    catch (error) {
        console.log("LOGIN ERROR:", error);
        res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
};
exports.login = login;
// FORGOT PASSWORD OTP
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User_1.default.findOne({ email });
        if (!user) {
            return res.status(404).json({
                message: "Email not registered"
            });
        }
        const otp = Math.floor(100000 + Math.random() * 900000)
            .toString();
        user.resetOtp = otp;
        user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();
        await (0, emailService_1.sendResetEmail)(email, otp);
        res.json({
            message: "OTP sent successfully"
        });
    }
    catch (error) {
        res.status(500).json({
            message: "OTP sending failed",
            error
        });
    }
};
exports.forgotPassword = forgotPassword;
// LOGOUT USER
const logout = async (req, res) => {
    try {
        const cookieName = process.env.JWT_COOKIE_NAME || "jte_token";
        res.clearCookie(cookieName, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
        });
        res.json({
            message: "Logout successful"
        });
    }
    catch (error) {
        res.status(500).json({
            message: "Logout failed"
        });
    }
};
exports.logout = logout;
// GET CURRENT USER
const getMe = async (req, res) => {
    try {
        const userId = req.user?._id;
        console.log("[AUTH] /auth/me user id:", userId?.toString());
        const user = await User_1.default.findById(userId)
            .select("-password");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        res.json({
            user
        });
    }
    catch (error) {
        res.status(500).json({
            message: "Get user failed"
        });
    }
};
exports.getMe = getMe;
// VERIFY REGISTRATION OTP
const verifyRegistrationOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const normalizedEmail = String(email || "").trim().toLowerCase();
        const user = await User_1.default.findOne({ email: normalizedEmail }).select("+verifyOtp +verifyOtpExpires");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        if (user.isVerified) {
            return res.status(400).json({
                message: "Email is already verified"
            });
        }
        if (!user.verifyOtp || !user.verifyOtpExpires || user.verifyOtpExpires.getTime() <= Date.now()) {
            return res.status(400).json({
                message: "OTP is invalid or expired"
            });
        }
        if (String(user.verifyOtp) !== String(otp).trim()) {
            return res.status(400).json({
                message: "Invalid OTP"
            });
        }
        user.isVerified = true;
        user.isEmailVerified = true;
        user.verifyOtp = undefined;
        user.verifyOtpExpires = undefined;
        await user.save();
        res.json({
            message: "Email verified successfully"
        });
    }
    catch (error) {
        res.status(500).json({
            message: "Verification failed",
            error: error.message
        });
    }
};
exports.verifyRegistrationOtp = verifyRegistrationOtp;
// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { email, otp, password } = req.body;
        const normalizedEmail = String(email || "")
            .trim()
            .toLowerCase();
        const user = await User_1.default.findOne({
            email: normalizedEmail
        })
            .select("+resetOtp +resetOtpExpires");
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        // CHECK OTP
        if (String(user.resetOtp) !== String(otp).trim() ||
            !user.resetOtpExpires ||
            user.resetOtpExpires.getTime() <= Date.now()) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }
        // UPDATE PASSWORD
        user.password = password;
        // CLEAR OTP AFTER SUCCESS
        user.resetOtp = undefined;
        user.resetOtpExpires = undefined;
        await user.save();
        return res.json({
            message: "Password reset successful"
        });
    }
    catch (error) {
        console.log("RESET PASSWORD ERROR:", error.message);
        return res.status(500).json({
            message: "Password reset failed",
            error: error.message
        });
    }
};
exports.resetPassword = resetPassword;
//# sourceMappingURL=authController.js.map