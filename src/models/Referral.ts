import { Schema, model, Document, Types } from "mongoose";

export interface IReferral extends Document {
  _id: Types.ObjectId;
  referrerUserId: Types.ObjectId;
  referredUserId: Types.ObjectId;
  bonusAmount: number;
  commissionAmount: number;
  status: "pending" | "active" | "completed" | "rejected";
  ipHash?: string;
  deviceFingerprint?: string;
  createdAt: Date;
  updatedAt: Date;
}

const referralSchema = new Schema<IReferral>(
  {
    referrerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    referredUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true, unique: true },
    bonusAmount: { type: Number, default: 0 },
    commissionAmount: { type: Number, default: 0 },
    status: { type: String, enum: ["pending", "active", "completed", "rejected"], default: "active" },
    ipHash: { type: String, trim: true },
    deviceFingerprint: { type: String, trim: true },
  },
  { timestamps: true }
);

export default model<IReferral>("Referral", referralSchema);
