import { Router } from "express";
import { getWallet, getReferralStats, getReferralDashboard, getWalletTransactions, createReferralCommission } from "../controllers/walletController";
import { protect } from "../middleware/auth";


const router = Router();


// AUTH REQUIRED
router.use(protect);


// GET WALLET
router.get("/", getWallet);

// GET REFERRAL STATS
router.get("/referrals", getReferralStats);

// GET REFERRAL DASHBOARD
router.get("/referrals/dashboard", getReferralDashboard);

// CREATE REFERRAL COMMISSION
router.post("/referrals/commission", createReferralCommission);

// GET TRANSACTION HISTORY
router.get("/transactions", getWalletTransactions);

export default router;
