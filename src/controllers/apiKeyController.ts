import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import ApiKey from "../models/ApiKey";
import { catchAsync, AppError } from "../utils/catchAsync";

const generateKey = () => `jte_${crypto.randomBytes(24).toString("hex")}`;

export const listKeys = catchAsync(async (req: Request, res: Response) => {
  const keys = await ApiKey.find({ owner: req.user!._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, keys });
});

export const createKey = catchAsync(async (req: Request, res: Response) => {
  const { label } = req.body;
  const key = await ApiKey.create({
    owner: req.user!._id,
    key: generateKey(),
    label: label || "Default key",
  });
  res.status(201).json({ success: true, key });
});

export const revokeKey = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const key = await ApiKey.findOneAndUpdate(
    { _id: req.params.id, owner: req.user!._id },
    { isActive: false },
    { new: true }
  );
  if (!key) return next(new AppError("API key not found.", 404));
  res.status(200).json({ success: true, message: "API key revoked." });
});
