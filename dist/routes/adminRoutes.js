"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const adminController = __importStar(require("../controllers/adminController"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.protect, auth_1.restrictToAdmin);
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
exports.default = router;
//# sourceMappingURL=adminRoutes.js.map