import { Router } from "express";
import * as adminController from "../controllers/adminController";
import { protect, restrictToAdmin } from "../middleware/auth";

const router = Router();

router.use(protect, restrictToAdmin);

router.get("/stats", adminController.getPlatformStats);
router.get("/users", adminController.getAllUsers);
router.get("/country-rates", adminController.getCountryRates);
router.get("/referral-settings", adminController.getReferralSettings);
router.patch("/referral-settings", adminController.updateReferralSettings);
router.patch("/country-rates", adminController.updateCountryRate);
router.delete("/country-rates/:country", adminController.deleteCountryRate);
router.patch("/users/:id/block", adminController.blockUser);
router.patch("/users/:id/unblock", adminController.unblockUser);
router.patch("/users/:id/plan", adminController.updateUserPlan);
router.delete("/users/:id", adminController.deleteUser);
router.get("/links", adminController.getAllLinks);
router.get("/withdraws", adminController.getWithdrawRequests);
router.patch("/withdraws/:id", adminController.updateWithdrawStatus);

export default router;
