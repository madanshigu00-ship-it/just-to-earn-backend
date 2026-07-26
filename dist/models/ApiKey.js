"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const apiKeySchema = new mongoose_1.Schema({
    owner: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    key: { type: String, required: true, unique: true, index: true },
    label: { type: String, default: "Default key" },
    lastUsedAt: { type: Date },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
exports.default = (0, mongoose_1.model)("ApiKey", apiKeySchema);
//# sourceMappingURL=ApiKey.js.map