"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enforceLinkQuota = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const FREE_PLAN_MONTHLY_LIMIT = 50;
/**
 * Enforces the Free plan's monthly link quota. Pro and Enterprise
 * plans are unlimited. Resets the counter automatically each month.
 */
const enforceLinkQuota = async (req, res, next) => {
    const user = req.user;
    if (user.plan !== "free")
        return next();
    const now = new Date();
    const resetAt = new Date(user.linksResetAt);
    const monthHasRolledOver = now.getFullYear() !== resetAt.getFullYear() || now.getMonth() !== resetAt.getMonth();
    if (monthHasRolledOver) {
        user.linksCreatedThisMonth = 0;
        user.linksResetAt = now;
        await user.save();
    }
    if (user.linksCreatedThisMonth >= FREE_PLAN_MONTHLY_LIMIT) {
        return next(new catchAsync_1.AppError(`You've reached the Free plan limit of ${FREE_PLAN_MONTHLY_LIMIT} links this month. Upgrade to Pro for unlimited links.`, 403));
    }
    next();
};
exports.enforceLinkQuota = enforceLinkQuota;
//# sourceMappingURL=planLimit.js.map