"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCountryRate = exports.updateCountryRate = exports.getReferralSettings = exports.updateReferralSettings = exports.getCountryRates = exports.getPlatformStats = exports.updateWithdrawStatus = exports.getWithdrawRequests = exports.getAllLinks = exports.updateUserPlan = exports.deleteUser = exports.unblockUser = exports.blockUser = exports.getAllUsers = void 0;
const User_1 = __importDefault(require("../models/User"));
const Url_1 = __importDefault(require("../models/Url"));
const Analytics_1 = __importDefault(require("../models/Analytics"));
const CountryRate_1 = __importDefault(require("../models/CountryRate"));
const Wallet_1 = __importDefault(require("../models/Wallet"));
const Withdraw_1 = __importDefault(require("../models/Withdraw"));
const catchAsync_1 = require("../utils/catchAsync");
exports.getAllUsers = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const users = await User_1.default.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
});
exports.blockUser = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const user = await User_1.default.findByIdAndUpdate(req.params.id, { isBlocked: true }, { new: true });
    if (!user)
        return next(new catchAsync_1.AppError("User not found.", 404));
    res.status(200).json({ success: true, message: "User blocked.", user });
});
exports.unblockUser = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const user = await User_1.default.findByIdAndUpdate(req.params.id, { isBlocked: false }, { new: true });
    if (!user)
        return next(new catchAsync_1.AppError("User not found.", 404));
    res.status(200).json({ success: true, message: "User unblocked.", user });
});
exports.deleteUser = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const user = await User_1.default.findByIdAndDelete(req.params.id);
    if (!user)
        return next(new catchAsync_1.AppError("User not found.", 404));
    const links = await Url_1.default.find({ owner: user._id });
    await Analytics_1.default.deleteMany({ urlId: { $in: links.map((l) => l._id) } });
    await Url_1.default.deleteMany({ owner: user._id });
    res.status(200).json({ success: true, message: "User and their links deleted." });
});
exports.updateUserPlan = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { plan } = req.body;
    if (!["free", "pro", "enterprise"].includes(plan)) {
        return next(new catchAsync_1.AppError("Plan must be one of: free, pro, enterprise.", 400));
    }
    const user = await User_1.default.findByIdAndUpdate(req.params.id, { plan }, { new: true });
    if (!user)
        return next(new catchAsync_1.AppError("User not found.", 404));
    res.status(200).json({ success: true, message: "Subscription updated.", user });
});
exports.getAllLinks = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const links = await Url_1.default.find().populate("owner", "name email").sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: links.length, links });
});
exports.getWithdrawRequests = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const withdraws = await Withdraw_1.default.find()
        .populate("user", "name email personalInfo withdrawalInfo")
        .sort({ createdAt: -1 });
    const formattedWithdraws = withdraws.map((withdraw) => {
        const user = withdraw.user;
        const withdrawalInfo = user?.withdrawalInfo || {};
        const personalInfo = user?.personalInfo || {};
        return {
            ...withdraw.toObject(),
            user: {
                _id: user?._id,
                name: user?.name,
                email: user?.email,
                country: personalInfo.country || "Unknown",
                paymentMethod: withdrawalInfo.paymentMethod || withdraw.method || "Bank Transfer",
                payoutDetails: withdrawalInfo.bankDetails || withdrawalInfo.usdtWallet || withdrawalInfo.binanceDetails || withdrawalInfo.paypalWiseDetails || withdraw.account,
            },
        };
    });
    res.status(200).json({ success: true, count: formattedWithdraws.length, withdraws: formattedWithdraws });
});
exports.updateWithdrawStatus = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { status } = req.body;
    const id = req.params.id;
    if (!id || !["approved", "rejected", "paid"].includes(status)) {
        return next(new catchAsync_1.AppError("Invalid withdrawal status", 400));
    }
    const withdraw = await Withdraw_1.default.findById(id);
    if (!withdraw) {
        return next(new catchAsync_1.AppError("Withdrawal not found", 404));
    }
    if (withdraw.status === "paid") {
        return next(new catchAsync_1.AppError("Withdrawal is already paid", 400));
    }
    if (status === "approved") {
        if (withdraw.status !== "pending") {
            return next(new catchAsync_1.AppError("Only pending withdrawals can be approved", 400));
        }
        withdraw.status = "approved";
        await withdraw.save();
        return res.status(200).json({ success: true, withdraw });
    }
    if (status === "rejected") {
        if (withdraw.status !== "pending") {
            return next(new catchAsync_1.AppError("Only pending withdrawals can be rejected", 400));
        }
        const wallet = await Wallet_1.default.findOneAndUpdate({ user: withdraw.user }, {
            $inc: {
                balance: withdraw.amount,
                pending: -withdraw.amount,
            },
        }, { new: true });
        withdraw.status = "rejected";
        await withdraw.save();
        return res.status(200).json({ success: true, withdraw, wallet });
    }
    if (status === "paid") {
        if (withdraw.status !== "approved") {
            return next(new catchAsync_1.AppError("Only approved withdrawals can be marked as paid", 400));
        }
        const wallet = await Wallet_1.default.findOneAndUpdate({ user: withdraw.user }, {
            $inc: {
                pending: -withdraw.amount,
                withdrawn: withdraw.amount,
            },
        }, { new: true });
        withdraw.status = "paid";
        withdraw.paidAt = new Date();
        await withdraw.save();
        return res.status(200).json({ success: true, withdraw, wallet });
    }
});
exports.getPlatformStats = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const [totalUsers, totalLinks, totalClicksAgg, planCounts, completedVisitsAgg, totalEarningsAgg] = await Promise.all([
        User_1.default.countDocuments(),
        Url_1.default.countDocuments(),
        Url_1.default.aggregate([{ $group: { _id: null, total: { $sum: "$clicks" } } }]),
        User_1.default.aggregate([{ $group: { _id: "$plan", count: { $sum: 1 } } }]),
        Analytics_1.default.countDocuments({ completionStatus: "completed" }),
        Analytics_1.default.aggregate([{ $match: { completionStatus: "completed" } }, { $group: { _id: null, total: { $sum: "$earnings" } } }]),
    ]);
    res.status(200).json({
        success: true,
        totalUsers,
        totalLinks,
        totalClicks: totalClicksAgg[0]?.total || 0,
        completedVisits: completedVisitsAgg || 0,
        totalEarnings: totalEarningsAgg[0]?.total || 0,
        planBreakdown: planCounts.map((p) => ({ plan: p._id, count: p.count })),
    });
});
exports.getCountryRates = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const rates = await CountryRate_1.default.find().sort({ country: 1 });
    res.status(200).json({ success: true, rates });
});
exports.updateReferralSettings = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { signupBonusAmount, commissionPercentage, enabled } = req.body;
    const updates = {};
    if (typeof signupBonusAmount === "number")
        updates.referralBonusAmount = signupBonusAmount;
    if (typeof commissionPercentage === "number")
        updates.referralCommissionPercent = commissionPercentage;
    if (typeof enabled === "boolean")
        updates.referralEnabled = enabled;
    const users = await User_1.default.find({ role: "user" });
    for (const user of users) {
        Object.assign(user, updates);
        await user.save();
    }
    res.status(200).json({ success: true, message: "Referral settings updated.", settings: updates });
});
exports.getReferralSettings = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const sample = await User_1.default.findOne({ role: "user" }).select("referralEnabled referralBonusAmount referralCommissionPercent");
    res.status(200).json({
        success: true,
        settings: {
            enabled: sample?.referralEnabled ?? true,
            signupBonusAmount: sample?.referralBonusAmount ?? 1,
            commissionPercentage: sample?.referralCommissionPercent ?? 10,
        },
    });
});
exports.updateCountryRate = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { country, cpm } = req.body;
    if (!country || typeof cpm !== "number") {
        return next(new catchAsync_1.AppError("Country and numeric CPM are required.", 400));
    }
    const rate = await CountryRate_1.default.findOneAndUpdate({ country: country.toUpperCase() }, { country: country.toUpperCase(), cpm }, { upsert: true, new: true, setDefaultsOnInsert: true });
    res.status(200).json({ success: true, message: "CPM updated.", rate });
});
exports.deleteCountryRate = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const country = String(req.params.country || "").trim().toUpperCase();
    if (!country) {
        return next(new catchAsync_1.AppError("Country is required.", 400));
    }
    const deleted = await CountryRate_1.default.findOneAndDelete({ country });
    if (!deleted) {
        return next(new catchAsync_1.AppError("Country rate not found.", 404));
    }
    res.status(200).json({ success: true, message: "CPM rate deleted.", country });
});
//# sourceMappingURL=adminController.js.map