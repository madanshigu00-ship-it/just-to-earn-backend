"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const mongoose_1 = __importDefault(require("mongoose"));
const CountryRate_1 = __importDefault(require("../models/CountryRate"));
const MONGODB_URI = process.env.MONGODB_URI;
const rates = [
    { country: "US", cpm: 8.00 },
    { country: "CA", cpm: 6.50 },
    { country: "GB", cpm: 7.20 },
    { country: "AU", cpm: 6.80 },
    { country: "DE", cpm: 5.50 },
    { country: "FR", cpm: 5.20 },
    { country: "NL", cpm: 5.80 },
    { country: "SE", cpm: 5.60 },
    { country: "NO", cpm: 6.00 },
    { country: "CH", cpm: 6.20 },
    { country: "JP", cpm: 4.50 },
    { country: "KR", cpm: 4.20 },
    { country: "SG", cpm: 4.80 },
    { country: "AE", cpm: 4.00 },
    { country: "IN", cpm: 0.60 },
    { country: "NP", cpm: 0.25 },
    { country: "BD", cpm: 0.30 },
    { country: "PK", cpm: 0.35 },
    { country: "LK", cpm: 0.30 },
    { country: "BR", cpm: 1.20 },
    { country: "MX", cpm: 1.00 },
    { country: "ZA", cpm: 0.90 },
    { country: "OTHER", cpm: 0.50 },
];
async function seed() {
    try {
        await mongoose_1.default.connect(MONGODB_URI);
        await CountryRate_1.default.deleteMany({});
        await CountryRate_1.default.insertMany(rates);
        console.log("✅ Country CPM rates seeded successfully.");
        process.exit(0);
    }
    catch (err) {
        console.error(err);
        process.exit(1);
    }
}
seed();
//# sourceMappingURL=countryRateSeed.js.map