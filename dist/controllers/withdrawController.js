"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyWithdraws = exports.createWithdraw = void 0;
const Withdraw_1 = __importDefault(require("../models/Withdraw"));
const Wallet_1 = __importDefault(require("../models/Wallet"));
const User_1 = __importDefault(require("../models/User"));
const catchAsync_1 = require("../utils/catchAsync");
// CREATE WITHDRAW
exports.createWithdraw = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const { amount, method, account } = req.body;
    const userId = req.user._id;
    const user = await User_1.default.findById(userId).select("withdrawalInfo personalInfo");
    if (!user) {
        return next(new catchAsync_1.AppError("User not found", 404));
    }
    const wallet = await Wallet_1.default.findOne({
        user: userId
    });
    if (!wallet) {
        return next(new catchAsync_1.AppError("Wallet not found", 404));
    }
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        return next(new catchAsync_1.AppError("Withdrawal amount must be a positive number", 400));
    }
    if (amount > (wallet.balance ?? 0)) {
        return next(new catchAsync_1.AppError("Insufficient balance for this withdrawal", 400));
    }
    const normalizedMethod = String(method || user?.withdrawalInfo?.paymentMethod || "bank").trim().toLowerCase();
    const payoutMethodMap = {
        esewa: "eSewa",
        khalti: "Khalti",
        bank: "Bank Transfer",
        banktransfer: "Bank Transfer",
        binance: "Binance USDT",
        usdt: "Binance USDT",
        binanceusdt: "Binance USDT",
    };
    const resolvedMethod = payoutMethodMap[normalizedMethod] || "Bank Transfer";
    const resolvedAccount = String(account || user?.withdrawalInfo?.bankDetails || user?.withdrawalInfo?.usdtWallet || user?.withdrawalInfo?.binanceDetails || user?.withdrawalInfo?.paypalWiseDetails || "").trim();
    if (!resolvedAccount) {
        return next(new catchAsync_1.AppError("No payout details were found in your profile. Please update your withdrawal information first.", 400));
    }
    const updatedWallet = await Wallet_1.default.findOneAndUpdate({
        user: userId,
        balance: { $gte: amount },
    }, {
        $inc: {
            balance: -amount,
            pending: amount,
        },
    }, {
        new: true,
    });
    if (!updatedWallet) {
        return next(new catchAsync_1.AppError("Insufficient balance", 400));
    }
    const withdraw = await Withdraw_1.default.create({
        user: userId,
        amount,
        method: normalizedMethod,
        account: resolvedAccount,
        paymentMethod: resolvedMethod,
    });
    res.json({
        success: true,
        withdraw,
        wallet: updatedWallet
    });
});
// GET USER WITHDRAWS
exports.getMyWithdraws = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const withdraws = await Withdraw_1.default.find({
        user: req.user._id
    })
        .sort({
        createdAt: -1
    });
    res.json({
        success: true,
        withdraws
    });
});
//# sourceMappingURL=withdrawController.js.map