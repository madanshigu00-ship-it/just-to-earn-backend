import * as jwt from "jsonwebtoken";
import { SignOptions } from "jsonwebtoken";
import { Types } from "mongoose";

export interface JwtPayload {
  id: string;
  role: "user" | "admin";
}

export const signToken = (userId: Types.ObjectId | string, role: "user" | "admin"): string => {
  const secret = process.env.JWT_SECRET as string;
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];
  return jwt.sign({ id: userId.toString(), role }, secret, { expiresIn });
};

export const verifyToken = (token: string): JwtPayload => {
  const secret = process.env.JWT_SECRET as string;
  return jwt.verify(token, secret) as JwtPayload;
};
