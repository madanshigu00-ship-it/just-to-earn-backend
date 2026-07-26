import { Schema, model, Document, Types } from "mongoose";
import * as bcrypt from "bcryptjs";
import { generateReferralCode } from "../utils/generateShortCode";

export type UserRole = "user" | "admin";
export type UserPlan = "free" | "pro" | "enterprise";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  plan: UserPlan;
  isBlocked: boolean;
  isVerified: boolean;
  isEmailVerified: boolean;
  referralCode?: string;
  referredBy?: Types.ObjectId;
  referralCount?: number;
  referralEarnings?: number;
  referralEnabled?: boolean;
  referralBonusAmount?: number;
  referralCommissionPercent?: number;
  verifyOtp?: string;
  verifyOtpExpires?: Date;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  resetOtp?: string;
  resetOtpExpires?: Date;
  personalInfo?: {
    profileImage?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    country?: string;
    countryCode?: string;
    language?: string;
    timezone?: string;
  };
  billingAddress?: {
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  withdrawalInfo?: {
    paymentMethod?: string;
    bankDetails?: string;
    usdtWallet?: string;
    binanceDetails?: string;
    paypalWiseDetails?: string;
  };
  linksCreatedThisMonth: number;
  linksResetAt: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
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
    referredBy: { type: Schema.Types.ObjectId, ref: "User" },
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
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.referralCode) {
    let code = generateReferralCode();
    while (await this.model("User").findOne({ referralCode: code })) {
      code = generateReferralCode();
    }
    this.referralCode = code;
  }

  if (this.isModified("password")) {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
  }

  next();
});

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

export default model<IUser>("User", userSchema);
