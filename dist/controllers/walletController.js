"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWalletTransactions = exports.createReferralCommission = exports.getReferralDashboard = exports.getReferralStats = exports.getWallet = void 0;
const Wallet_1 = __importDefault(require("../models/Wallet"));
const User_1 = __importDefault(require("../models/User"));
const Url_1 = __importDefault(require("../models/Url"));
const Referral_1 = __importDefault(require("../models/Referral"));
const Withdraw_1 = __importDefault(require("../models/Withdraw"));
const catchAsync_1 = require("../utils/catchAsync");
// GET USER WALLET
exports.getWallet = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user._id;
    let wallet = await Wallet_1.default.findOne({
        user: userId
    });
    // यदि wallet छैन भने create गर्ने
    if (!wallet) {
        wallet = await Wallet_1.default.create({
            user: userId,
            balance: 0,
            totalEarned: 0,
            referralEarnings: 0,
            pending: 0,
            withdrawn: 0
        });
    }
    const referralCount = await User_1.default.countDocuments({ referredBy: userId });
    res.json({
        success: true,
        wallet,
        referralCount,
    });
});
exports.getReferralStats = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user._id;
    const referralCount = await User_1.default.countDocuments({ referredBy: userId });
    const referrals = await User_1.default.find({ referredBy: userId }).select("name email createdAt").sort({ createdAt: -1 });
    const wallet = await Wallet_1.default.findOne({ user: userId });
    const referralRecords = await Referral_1.default.find({ referrerUserId: userId }).sort({ createdAt: -1 }).lean();
    const currentUser = await User_1.default.findById(userId).select("referralCode");
    const referralCode = currentUser?.referralCode ?? "";
    res.json({
        success: true,
        referralCount,
        referralEarnings: wallet?.referralEarnings ?? 0,
        referrals,
        referralHistory: referralRecords,
        referralLink: `${process.env.FRONTEND_URL || "http://localhost:5173"}/register?ref=${referralCode}`,
    });
});
exports.getReferralDashboard = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user._id;
    const user = await User_1.default.findById(userId).select("referralCode referralCount referralEarnings referralEnabled");
    const referrals = await User_1.default.find({ referredBy: userId }).select("name email createdAt isVerified").sort({ createdAt: -1 });
    const referralRecords = await Referral_1.default.find({ referrerUserId: userId }).sort({ createdAt: -1 }).lean();
    res.json({
        success: true,
        referralCode: user?.referralCode,
        referralLink: `${process.env.FRONTEND_URL || "http://localhost:5173"}/register?ref=${user?.referralCode}`,
        totalReferrals: user?.referralCount ?? 0,
        activeReferrals: referralRecords.filter((entry) => entry.status === "active").length,
        referralEarnings: user?.referralEarnings ?? 0,
        referralEnabled: user?.referralEnabled ?? true,
        referrals,
        referralHistory: referralRecords,
    });
});
exports.createReferralCommission = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { userId, amount, commissionAmount } = req.body;
    if (!userId || typeof amount !== "number") {
        return next(new catchAsync_1.AppError("User and amount are required.", 400));
    }
    const referredUser = await User_1.default.findById(userId);
    if (!referredUser?.referredBy) {
        return next(new catchAsync_1.AppError("Referred user has no referrer.", 404));
    }
    const referrer = await User_1.default.findById(referredUser.referredBy);
    const percent = Number(referrer?.referralCommissionPercent ?? 10);
    const calculatedCommission = Number((amount * (percent / 100)).toFixed(2));
    await Referral_1.default.findOneAndUpdate({ referredUserId: userId }, { $set: { commissionAmount: calculatedCommission, status: "completed" } }, { new: true });
    await Wallet_1.default.findOneAndUpdate({ user: referrer?._id }, {
        $inc: { balance: calculatedCommission, totalEarned: calculatedCommission, referralEarnings: calculatedCommission },
        $push: {
            transactions: {
                type: "referral",
                amount: calculatedCommission,
                country: "Unknown",
                timestamp: new Date(),
                status: "completed",
                description: "Commission payout",
            },
        },
    }, { upsert: true, new: true });
    res.json({ success: true, commissionAmount: calculatedCommission });
});
exports.getWalletTransactions = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user._id;
    const links = await Url_1.default.find({ owner: userId }).select("_id shortCode originalUrl");
    const linkLookup = new Map(links.map((link) => [link._id.toString(), link.shortCode]));
    const wallet = await Wallet_1.default.findOne({ user: userId }).lean();
    const walletTransactions = (wallet?.transactions || []).map((entry) => ({
        id: entry._id || `${entry.type}-${entry.timestamp || new Date().toISOString()}`,
        type: entry.type || "earning",
        amount: Number(entry.amount || 0),
        country: entry.country || "Unknown",
        link: entry.linkId ? linkLookup.get(entry.linkId.toString()) || "Link" : "Link",
        date: entry.timestamp || new Date(),
        status: entry.status || "completed",
    }));
    const withdrawals = await Withdraw_1.default.find({ user: userId }).sort({ createdAt: -1 }).lean();
    const withdrawalTransactions = withdrawals.map((entry) => ({
        id: entry._id,
        type: "withdrawal",
        amount: Number(entry.amount || 0),
        country: "",
        link: entry.paymentMethod || "Payout",
        date: entry.createdAt,
        status: entry.status,
    }));
    const transactions = [...walletTransactions, ...withdrawalTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.json({ success: true, transactions });
});
//# sourceMappingURL=walletController.js.map