"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const walletController_1 = require("../controllers/walletController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// AUTH REQUIRED
router.use(auth_1.protect);
// GET WALLET
router.get("/", walletController_1.getWallet);
// GET REFERRAL STATS
router.get("/referrals", walletController_1.getReferralStats);
// GET REFERRAL DASHBOARD
router.get("/referrals/dashboard", walletController_1.getReferralDashboard);
// CREATE REFERRAL COMMISSION
router.post("/referrals/commission", walletController_1.createReferralCommission);
// GET TRANSACTION HISTORY
router.get("/transactions", walletController_1.getWalletTransactions);
exports.default = router;
//# sourceMappingURL=walletRoutes.js.map