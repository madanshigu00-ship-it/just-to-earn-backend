import { Request, Response } from "express";
import Wallet from "../models/Wallet";
import User from "../models/User";
import Url from "../models/Url";
import Analytics from "../models/Analytics";
import Referral from "../models/Referral";
import Withdraw from "../models/Withdraw";
import { catchAsync, AppError } from "../utils/catchAsync";


// GET USER WALLET
export const getWallet = catchAsync(
  async (
    req: Request,
    res: Response
  ) => {

    const userId = req.user!._id;


    let wallet = await Wallet.findOne({
      user: userId
    });


    // यदि wallet छैन भने create गर्ने
    if (!wallet) {

      wallet = await Wallet.create({
        user: userId,
        balance: 0,
        totalEarned: 0,
        referralEarnings: 0,
        pending: 0,
        withdrawn: 0
      });

    }

    const referralCount = await User.countDocuments({ referredBy: userId });

    res.json({

      success: true,

      wallet,
      referralCount,

    });

  }
);

export const getReferralStats = catchAsync(
  async (
    req: Request,
    res: Response
  ) => {
    const userId = req.user!._id;

    const referralCount = await User.countDocuments({ referredBy: userId });
    const referrals = await User.find({ referredBy: userId }).select("name email createdAt").sort({ createdAt: -1 });
    const wallet = await Wallet.findOne({ user: userId });
    const referralRecords = await Referral.find({ referrerUserId: userId }).sort({ createdAt: -1 }).lean();
    const currentUser = await User.findById(userId).select("referralCode");

    const referralCode = currentUser?.referralCode ?? "";

    res.json({
      success: true,
      referralCount,
      referralEarnings: wallet?.referralEarnings ?? 0,
      referrals,
      referralHistory: referralRecords,
      referralLink: `${process.env.FRONTEND_URL || "http://localhost:5173"}/register?ref=${referralCode}`,
    });
  }
);

export const getReferralDashboard = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!._id;
  const user = await User.findById(userId).select("referralCode referralCount referralEarnings referralEnabled");
  const referrals = await User.find({ referredBy: userId }).select("name email createdAt isVerified").sort({ createdAt: -1 });
  const referralRecords = await Referral.find({ referrerUserId: userId }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    referralCode: user?.referralCode,
    referralLink: `${process.env.FRONTEND_URL || "http://localhost:5173"}/register?ref=${user?.referralCode}`,
    totalReferrals: user?.referralCount ?? 0,
    activeReferrals: referralRecords.filter((entry: any) => entry.status === "active").length,
    referralEarnings: user?.referralEarnings ?? 0,
    referralEnabled: user?.referralEnabled ?? true,
    referrals,
    referralHistory: referralRecords,
  });
});

export const createReferralCommission = catchAsync(async (req: Request, res: Response, next: any) => {
  const { userId, amount, commissionAmount } = req.body;
  if (!userId || typeof amount !== "number") {
    return next(new AppError("User and amount are required.", 400));
  }

  const referredUser = await User.findById(userId);
  if (!referredUser?.referredBy) {
    return next(new AppError("Referred user has no referrer.", 404));
  }

  const referrer = await User.findById(referredUser.referredBy);
  const percent = Number(referrer?.referralCommissionPercent ?? 10);
  const calculatedCommission = Number((amount * (percent / 100)).toFixed(2));

  await Referral.findOneAndUpdate(
    { referredUserId: userId },
    { $set: { commissionAmount: calculatedCommission, status: "completed" } },
    { new: true }
  );

  await Wallet.findOneAndUpdate(
    { user: referrer?._id },
    {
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
    },
    { upsert: true, new: true }
  );

  res.json({ success: true, commissionAmount: calculatedCommission });
});

export const getWalletTransactions = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!._id;

  const links = await Url.find({ owner: userId }).select("_id shortCode originalUrl");
  const linkLookup = new Map(links.map((link: any) => [link._id.toString(), link.shortCode]));

  const wallet = await Wallet.findOne({ user: userId }).lean();
  const walletTransactions = (wallet?.transactions || []).map((entry: any) => ({
    id: entry._id || `${entry.type}-${entry.timestamp || new Date().toISOString()}`,
    type: entry.type || "earning",
    amount: Number(entry.amount || 0),
    country: entry.country || "Unknown",
    link: entry.linkId ? linkLookup.get(entry.linkId.toString()) || "Link" : "Link",
    date: entry.timestamp || new Date(),
    status: entry.status || "completed",
  }));

  const withdrawals = await Withdraw.find({ user: userId }).sort({ createdAt: -1 }).lean();
  const withdrawalTransactions = withdrawals.map((entry: any) => ({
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