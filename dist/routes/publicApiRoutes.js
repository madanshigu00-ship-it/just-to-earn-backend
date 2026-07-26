"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const urlController_1 = require("../controllers/urlController");
const auth_1 = require("../middleware/auth");
const planLimit_1 = require("../middleware/planLimit");
const router = (0, express_1.Router)();
// POST /api/shorten  — { "url": "https://example.com" } -> { "shortUrl": "..." }
router.post("/shorten", auth_1.requireApiKey, planLimit_1.enforceLinkQuota, urlController_1.shortenViaApi);
exports.default = router;
//# sourceMappingURL=publicApiRoutes.js.map