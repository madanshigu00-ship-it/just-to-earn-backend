import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/catchAsync";

const FREE_PLAN_MONTHLY_LIMIT = 50;

/**
 * Enforces the Free plan's monthly link quota. Pro and Enterprise
 * plans are unlimited. Resets the counter automatically each month.
 */
export const enforceLinkQuota = async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;

  if (user.plan !== "free") return next();

  const now = new Date();
  const resetAt = new Date(user.linksResetAt);
  const monthHasRolledOver =
    now.getFullYear() !== resetAt.getFullYear() || now.getMonth() !== resetAt.getMonth();

  if (monthHasRolledOver) {
    user.linksCreatedThisMonth = 0;
    user.linksResetAt = now;
    await user.save();
  }

  if (user.linksCreatedThisMonth >= FREE_PLAN_MONTHLY_LIMIT) {
    return next(
      new AppError(
        `You've reached the Free plan limit of ${FREE_PLAN_MONTHLY_LIMIT} links this month. Upgrade to Pro for unlimited links.`,
        403
      )
    );
  }

  next();
};
