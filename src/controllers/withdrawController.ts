import { Request, Response, NextFunction } from "express";
import Withdraw from "../models/Withdraw";
import Wallet from "../models/Wallet";
import User from "../models/User";
import { catchAsync, AppError } from "../utils/catchAsync";


// CREATE WITHDRAW
export const createWithdraw = catchAsync(
async(
req: Request,
res: Response,
next: NextFunction
)=>{


const {
amount,
method,
account
}=req.body;


const userId = req.user!._id;
const user = await User.findById(userId).select("withdrawalInfo personalInfo");

if (!user) {
  return next(new AppError("User not found", 404));
}

const wallet = await Wallet.findOne({
  user: userId
});

if (!wallet) {
  return next(
    new AppError(
      "Wallet not found",
      404
    )
  );
}

if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
  return next(
    new AppError(
      "Withdrawal amount must be a positive number",
      400
    )
  );
}

if (amount > (wallet.balance ?? 0)) {
  return next(
    new AppError(
      "Insufficient balance for this withdrawal",
      400
    )
  );
}

const normalizedMethod = String(method || user?.withdrawalInfo?.paymentMethod || "bank").trim().toLowerCase();
const payoutMethodMap: Record<string, string> = {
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
  return next(new AppError("No payout details were found in your profile. Please update your withdrawal information first.", 400));
}

const updatedWallet = await Wallet.findOneAndUpdate(
  {
    user: userId,
    balance: { $gte: amount },
  },
  {
    $inc: {
      balance: -amount,
      pending: amount,
    },
  },
  {
    new: true,
  }
);

if (!updatedWallet) {
  return next(
    new AppError(
      "Insufficient balance",
      400
    )
  );
}

const withdraw = await Withdraw.create({
  user: userId,
  amount,
  method: normalizedMethod,
  account: resolvedAccount,
  paymentMethod: resolvedMethod,
});



res.json({

success:true,

withdraw,
wallet: updatedWallet

});


});




// GET USER WITHDRAWS
export const getMyWithdraws = catchAsync(
async(
req: Request,
res: Response
)=>{


const withdraws =
await Withdraw.find({
user:req.user!._id
})
.sort({
createdAt:-1
});



res.json({

success:true,

withdraws

});


});