import { Router } from "express";
import { shortenViaApi } from "../controllers/urlController";
import { requireApiKey } from "../middleware/auth";
import { enforceLinkQuota } from "../middleware/planLimit";

const router = Router();

// POST /api/shorten  — { "url": "https://example.com" } -> { "shortUrl": "..." }
router.post("/shorten", requireApiKey, enforceLinkQuota, shortenViaApi);

export default router;
