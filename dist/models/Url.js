"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const urlSchema = new mongoose_1.Schema({
    originalUrl: { type: String, required: true, trim: true },
    shortCode: { type: String, required: true, unique: true, index: true },
    customAlias: { type: String, unique: true, sparse: true, trim: true },
    owner: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    clicks: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date },
    password: { type: String, select: false },
    title: { type: String, trim: true, maxlength: 200 },
    linkType: { type: String, enum: ["premium", "normal"], default: "normal" },
}, { timestamps: true });
urlSchema.pre("save", async function (next) {
    if (!this.isModified("password") || !this.password)
        return next();
    const salt = await bcryptjs_1.default.genSalt(10);
    this.password = await bcryptjs_1.default.hash(this.password, salt);
    next();
});
urlSchema.methods.comparePassword = function (candidate) {
    if (!this.password)
        return Promise.resolve(true);
    return bcryptjs_1.default.compare(candidate, this.password);
};
exports.default = (0, mongoose_1.model)("Url", urlSchema);
//# sourceMappingURL=Url.js.map