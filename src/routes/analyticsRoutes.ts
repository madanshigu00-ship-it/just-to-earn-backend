import { Router } from "express";
import * as analyticsController from "../controllers/analyticsController";
import { protect } from "../middleware/auth";

const router = Router();

router.use(protect);


// Dashboard overview
router.get(
  "/overview",
  analyticsController.getDashboardOverview
);


// Full earning dashboard
router.get(
  "/dashboard",
  analyticsController.getDashboardStats
);


// Statistics
router.get(
  "/statistics",
  analyticsController.getStatistics
);


// Daily reports
router.get(
  "/daily-reports",
  analyticsController.getDailyReports
);


// Single link analytics LAST
router.get(
  "/:id",
  analyticsController.getLinkAnalytics
);


export default router;