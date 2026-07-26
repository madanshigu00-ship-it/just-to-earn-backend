import { Request, Response, NextFunction } from "express";
import User from "../models/User";
import Url from "../models/Url";
import Analytics from "../models/Analytics";
import CountryRate from "../models/CountryRate";
import Wallet from "../models/Wallet";
import Withdraw from "../models/Withdraw";
import { catchAsync, AppError } from "../utils/catchAsync";

export const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, users });
});

export const blockUser = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: true },
    { new: true }
  );
  if (!user) return next(new AppError("User not found.", 404));
  res.status(200).json({ success: true, message: "User blocked.", user });
});

export const unblockUser = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked: false },
    { new: true }
  );
  if (!user) return next(new AppError("User not found.", 404));
  res.status(200).json({ success: true, message: "User unblocked.", user });
});

export const deleteUser = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return next(new AppError("User not found.", 404));

  const links = await Url.find({ owner: user._id });
  await Analytics.deleteMany({ urlId: { $in: links.map((l) => l._id) } });
  await Url.deleteMany({ owner: user._id });

  res.status(200).json({ success: true, message: "User and their links deleted." });
});

export const updateUserPlan = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { plan } = req.body;
  if (!["free", "pro", "enterprise"].includes(plan)) {
    return next(new AppError("Plan must be one of: free, pro, enterprise.", 400));
  }
  const user = await User.findByIdAndUpdate(req.params.id, { plan }, { new: true });
  if (!user) return next(new AppError("User not found.", 404));
  res.status(200).json({ success: true, message: "Subscription updated.", user });
});

export const getAllLinks = catchAsync(async (req: Request, res: Response) => {
  const links = await Url.find().populate("owner", "name email").sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: links.length, links });
});

export const getWithdrawRequests = catchAsync(async (req: Request, res: Response) => {
  const withdraws = await Withdraw.find()
    .populate("user", "name email personalInfo withdrawalInfo")
    .sort({ createdAt: -1 });

  const formattedWithdraws = withdraws.map((withdraw: any) => {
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

export const updateWithdrawStatus = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { status } = req.body;
  const id = req.params.id;

  if (!id || !["approved", "rejected", "paid"].includes(status)) {
    return next(new AppError("Invalid withdrawal status", 400));
  }

  const withdraw = await Withdraw.findById(id);
  if (!withdraw) {
    return next(new AppError("Withdrawal not found", 404));
  }

  if (withdraw.status === "paid") {
    return next(new AppError("Withdrawal is already paid", 400));
  }

  if (status === "approved") {
    if (withdraw.status !== "pending") {
      return next(new AppError("Only pending withdrawals can be approved", 400));
    }
    withdraw.status = "approved";
    await withdraw.save();
    return res.status(200).json({ success: true, withdraw });
  }

  if (status === "rejected") {
    if (withdraw.status !== "pending") {
      return next(new AppError("Only pending withdrawals can be rejected", 400));
    }
    const wallet = await Wallet.findOneAndUpdate(
      { user: withdraw.user },
      {
        $inc: {
          balance: withdraw.amount,
          pending: -withdraw.amount,
        },
      },
      { new: true }
    );
    withdraw.status = "rejected";
    await withdraw.save();
    return res.status(200).json({ success: true, withdraw, wallet });
  }

  if (status === "paid") {
    if (withdraw.status !== "approved") {
      return next(new AppError("Only approved withdrawals can be marked as paid", 400));
    }
    const wallet = await Wallet.findOneAndUpdate(
      { user: withdraw.user },
      {
        $inc: {
          pending: -withdraw.amount,
          withdrawn: withdraw.amount,
        },
      },
      { new: true }
    );
    withdraw.status = "paid";
    withdraw.paidAt = new Date();
    await withdraw.save();
    return res.status(200).json({ success: true, withdraw, wallet });
  }
});

export const getPlatformStats = catchAsync(async (req: Request, res: Response) => {
  const [totalUsers, totalLinks, totalClicksAgg, planCounts, completedVisitsAgg, totalEarningsAgg] = await Promise.all([
    User.countDocuments(),
    Url.countDocuments(),
    Url.aggregate([{ $group: { _id: null, total: { $sum: "$clicks" } } }]),
    User.aggregate([{ $group: { _id: "$plan", count: { $sum: 1 } } }]),
    Analytics.countDocuments({ completionStatus: "completed" }),
    Analytics.aggregate([{ $match: { completionStatus: "completed" } }, { $group: { _id: null, total: { $sum: "$earnings" } } }]),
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

export const getCountryRates = catchAsync(async (req: Request, res: Response) => {
  const rates = await CountryRate.find().sort({ country: 1 });
  res.status(200).json({ success: true, rates });
});

export const updateReferralSettings = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { signupBonusAmount, commissionPercentage, enabled } = req.body;

  const updates: Record<string, any> = {};
  if (typeof signupBonusAmount === "number") updates.referralBonusAmount = signupBonusAmount;
  if (typeof commissionPercentage === "number") updates.referralCommissionPercent = commissionPercentage;
  if (typeof enabled === "boolean") updates.referralEnabled = enabled;

  const users = await User.find({ role: "user" });
  for (const user of users) {
    Object.assign(user, updates);
    await user.save();
  }

  res.status(200).json({ success: true, message: "Referral settings updated.", settings: updates });
});

export const getReferralSettings = catchAsync(async (req: Request, res: Response) => {
  const sample = await User.findOne({ role: "user" }).select("referralEnabled referralBonusAmount referralCommissionPercent");
  res.status(200).json({
    success: true,
    settings: {
      enabled: sample?.referralEnabled ?? true,
      signupBonusAmount: sample?.referralBonusAmount ?? 1,
      commissionPercentage: sample?.referralCommissionPercent ?? 10,
    },
  });
});

export const updateCountryRate = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { country, cpm } = req.body;

  if (!country || typeof cpm !== "number") {
    return next(new AppError("Country and numeric CPM are required.", 400));
  }

  const rate = await CountryRate.findOneAndUpdate(
    { country: country.toUpperCase() },
    { country: country.toUpperCase(), cpm },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({ success: true, message: "CPM updated.", rate });
});

export const deleteCountryRate = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const country = String(req.params.country || "").trim().toUpperCase();
  if (!country) {
    return next(new AppError("Country is required.", 400));
  }

  const deleted = await CountryRate.findOneAndDelete({ country });
  if (!deleted) {
    return next(new AppError("Country rate not found.", 404));
  }

  res.status(200).json({ success: true, message: "CPM rate deleted.", country });
});
