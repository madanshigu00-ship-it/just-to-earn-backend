"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.revokeKey = exports.createKey = exports.listKeys = void 0;
const crypto_1 = __importDefault(require("crypto"));
const ApiKey_1 = __importDefault(require("../models/ApiKey"));
const catchAsync_1 = require("../utils/catchAsync");
const generateKey = () => `jte_${crypto_1.default.randomBytes(24).toString("hex")}`;
exports.listKeys = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const keys = await ApiKey_1.default.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, keys });
});
exports.createKey = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const { label } = req.body;
    const key = await ApiKey_1.default.create({
        owner: req.user._id,
        key: generateKey(),
        label: label || "Default key",
    });
    res.status(201).json({ success: true, key });
});
exports.revokeKey = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const key = await ApiKey_1.default.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { isActive: false }, { new: true });
    if (!key)
        return next(new catchAsync_1.AppError("API key not found.", 404));
    res.status(200).json({ success: true, message: "API key revoked." });
});
//# sourceMappingURL=apiKeyController.js.map