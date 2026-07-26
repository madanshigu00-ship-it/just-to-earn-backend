import { Router } from "express";
import * as urlController from "../controllers/urlController";
import { protect } from "../middleware/auth";
import { enforceLinkQuota } from "../middleware/planLimit";

const router = Router();

// ==========================
// PUBLIC ROUTES
// ==========================

// Frontend ले Original URL fetch गर्न
router.get(
  "/resolve/:code",
  urlController.getOriginalUrl
);

router.post(
  "/claim/:code",
  urlController.claimRedirect
);

// ==========================
// AUTH ROUTES
// ==========================

router.use(protect);

// Create Short Link
router.post(
  "/create",
  enforceLinkQuota,
  urlController.createUrl
);

// User Links
router.get(
  "/user-links",
  urlController.getUserLinks
);

// Update Link
router.patch(
  "/:id",
  urlController.updateUrl
);

// Delete Link
router.delete(
  "/:id",
  urlController.deleteUrl
);

// QR Code
router.get(
  "/:id/qrcode",
  urlController.getQrCode
);

// ==========================
// PUBLIC REDIRECT (ALWAYS LAST)
// ==========================

router.get(
  "/:code",
  urlController.redirectToOriginal
);

export default router;