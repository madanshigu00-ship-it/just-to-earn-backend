import { Schema, model, Document, Types } from "mongoose";

export interface IApiKey extends Document {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  key: string;
  label: string;
  lastUsedAt?: Date;
  isActive: boolean;
  createdAt: Date;
}

const apiKeySchema = new Schema<IApiKey>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    key: { type: String, required: true, unique: true, index: true },
    label: { type: String, default: "Default key" },
    lastUsedAt: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default model<IApiKey>("ApiKey", apiKeySchema);
