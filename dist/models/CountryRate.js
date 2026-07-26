"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const countryRateSchema = new mongoose_1.Schema({
    country: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    cpm: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});
exports.default = (0, mongoose_1.model)("CountryRate", countryRateSchema);
//# sourceMappingURL=CountryRate.js.map