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
const urlController = __importStar(require("../controllers/urlController"));
const auth_1 = require("../middleware/auth");
const planLimit_1 = require("../middleware/planLimit");
const router = (0, express_1.Router)();
// ==========================
// PUBLIC ROUTES
// ==========================
// Frontend ले Original URL fetch गर्न
router.get("/resolve/:code", urlController.getOriginalUrl);
router.post("/claim/:code", urlController.claimRedirect);
// ==========================
// AUTH ROUTES
// ==========================
router.use(auth_1.protect);
// Create Short Link
router.post("/create", planLimit_1.enforceLinkQuota, urlController.createUrl);
// User Links
router.get("/user-links", urlController.getUserLinks);
// Update Link
router.patch("/:id", urlController.updateUrl);
// Delete Link
router.delete("/:id", urlController.deleteUrl);
// QR Code
router.get("/:id/qrcode", urlController.getQrCode);
// ==========================
// PUBLIC REDIRECT (ALWAYS LAST)
// ==========================
router.get("/:code", urlController.redirectToOriginal);
exports.default = router;
//# sourceMappingURL=urlRoutes.js.map