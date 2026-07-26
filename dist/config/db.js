"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const dns_1 = __importDefault(require("dns"));
/**
 * Force Node.js to use public DNS servers.
 * Fixes MongoDB Atlas mongodb+srv SRV lookup issues.
 */
dns_1.default.setServers(["8.8.8.8", "1.1.1.1"]);
/**
 * Connects to MongoDB Atlas using the URI in the environment.
 * Exits the process if the connection cannot be established,
 * since the API is useless without a database.
 */
const connectDB = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        console.error("MONGO_URI is not defined in the environment.");
        process.exit(1);
    }
    try {
        const conn = await mongoose_1.default.connect(uri);
        console.log(`MongoDB connected: ${conn.connection.host}`);
    }
    catch (error) {
        console.error("MongoDB connection failed:", error);
        process.exit(1);
    }
};
exports.connectDB = connectDB;
mongoose_1.default.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
});
//# sourceMappingURL=db.js.map