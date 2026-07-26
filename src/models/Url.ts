import { Schema, model, Document, Types } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUrl extends Document {
  _id: Types.ObjectId;
  originalUrl: string;
  shortCode: string;
  customAlias?: string;
  owner: Types.ObjectId;
  clicks: number;
  isActive: boolean;
  expiresAt?: Date;
  password?: string;
  title?: string;
  linkType: "premium" | "normal";
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const urlSchema = new Schema<IUrl>(
  {
    originalUrl: { type: String, required: true, trim: true },
    shortCode: { type: String, required: true, unique: true, index: true },
    customAlias: { type: String, unique: true, sparse: true, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    clicks: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date },
    password: { type: String, select: false },
    title: { type: String, trim: true, maxlength: 200 },
    linkType: { type: String, enum: ["premium", "normal"], default: "normal" },
  },
  { timestamps: true }
);

urlSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

urlSchema.methods.comparePassword = function (candidate: string) {
  if (!this.password) return Promise.resolve(true);
  return bcrypt.compare(candidate, this.password);
};

export default model<IUrl>("Url", urlSchema);
