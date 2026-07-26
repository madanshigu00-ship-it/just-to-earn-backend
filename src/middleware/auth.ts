import { Request, Response, NextFunction } from "express";
import User, { IUser } from "../models/User";
import ApiKey from "../models/ApiKey";
import { verifyToken } from "../utils/jwt";
import { AppError } from "../utils/catchAsync";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

/**
 * Requires a valid JWT, either from the auth cookie or an Authorization
 * header, and attaches the authenticated user to the request.
 */
export const protect = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let token: string | undefined;
    const cookieName = process.env.JWT_COOKIE_NAME || "jte_token";

    console.log("AUTH HEADER:", req.headers.authorization);
    console.log("COOKIE TOKEN:", req.cookies?.[cookieName]);

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.split(" ")[1] || authHeader;
    token = bearerToken || req.cookies?.[cookieName] || req.cookies?.token;

    console.log("TOKEN:", token);

    if (!token) {
      return next(new AppError("You are not logged in. Please log in to continue.", 401));
    }

    const decoded = verifyToken(token);
    console.log("[AUTH] JWT user id:", decoded.id);

    const user = await User.findById(decoded.id);
    console.log("[AUTH] DB user id:", user?._id?.toString());

    if (!user) {
      return next(new AppError("The user belonging to this token no longer exists.", 401));
    }

    if (user.isBlocked) {
      return next(new AppError("Your account has been blocked. Contact support.", 403));
    }

    req.user = user;
    next();
  } catch (err) {
    next(new AppError("Invalid or expired session. Please log in again.", 401));
  }
};

/** Restricts a route to admins only. Use after `protect`. */
export const restrictToAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return next(new AppError("You do not have permission to perform this action.", 403));
  }
  next();
};

/**
 * Authenticates requests to the public developer API using an
 * `x-api-key` header instead of a user session.
 */
export const requireApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = req.headers["x-api-key"];
    if (!key || typeof key !== "string") {
      return next(new AppError("Missing API key. Include it in the x-api-key header.", 401));
    }

    const apiKey = await ApiKey.findOne({ key, isActive: true });
    if (!apiKey) {
      return next(new AppError("Invalid or revoked API key.", 401));
    }

    const user = await User.findById(apiKey.owner);
    if (!user || user.isBlocked) {
      return next(new AppError("This API key's account is not available.", 403));
    }

    apiKey.lastUsedAt = new Date();
    await apiKey.save();

    req.user = user;
    next();
  } catch (err) {
    next(new AppError("API authentication failed.", 401));
  }
};
