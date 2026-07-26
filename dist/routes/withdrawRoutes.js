"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const withdrawController_1 = require("../controllers/withdrawController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// LOGIN REQUIRED
router.use(auth_1.protect);
// CREATE WITHDRAW
router.post("/", withdrawController_1.createWithdraw);
// WITHDRAW HISTORY
router.get("/", withdrawController_1.getMyWithdraws);
exports.default = router;
//# sourceMappingURL=withdrawRoutes.js.map