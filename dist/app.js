"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_mongo_sanitize_1 = __importDefault(require("express-mongo-sanitize"));
// eslint-disable-next-line @typescript-eslint/no-var-requires
const xss = require("xss-clean");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const urlRoutes_1 = __importDefault(require("./routes/urlRoutes"));
const analyticsRoutes_1 = __importDefault(require("./routes/analyticsRoutes"));
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
const apiKeyRoutes_1 = __importDefault(require("./routes/apiKeyRoutes"));
const publicApiRoutes_1 = __importDefault(require("./routes/publicApiRoutes"));
const urlController_1 = require("./controllers/urlController");
const errorHandler_1 = require("./middleware/errorHandler");
const rateLimiter_1 = require("./middleware/rateLimiter");
const walletRoutes_1 = __importDefault(require("./routes/walletRoutes"));
const withdrawRoutes_1 = __importDefault(require("./routes/withdrawRoutes"));
const profileRoutes_1 = __importDefault(require("./routes/profileRoutes"));
const app = (0, express_1.default)();
app.set("trust proxy", 1);
// ===============================
// CORS CONFIGURATION
// ===============================
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5176",
    process.env.CLIENT_URL,
].filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow Postman / mobile apps / server requests
        if (!origin) {
            return callback(null, true);
        }
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
    ],
}));
// ===============================
// SECURITY MIDDLEWARE
// ===============================
app.use((0, helmet_1.default)());
app.use(express_1.default.json({
    limit: "10kb",
}));
app.use(express_1.default.urlencoded({
    extended: true,
    limit: "10kb",
}));
app.use((0, cookie_parser_1.default)());
app.use((0, express_mongo_sanitize_1.default)());
app.use(xss());
app.use((0, morgan_1.default)(process.env.NODE_ENV === "production"
    ? "combined"
    : "dev"));
// ===============================
// HEALTH CHECK
// ===============================
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "ok",
        timestamp: new Date().toISOString(),
    });
});
// ===============================
// API ROUTES
// ===============================
app.use("/api/auth", rateLimiter_1.apiLimiter, authRoutes_1.default);
app.use("/api/url", rateLimiter_1.apiLimiter, urlRoutes_1.default);
app.use("/api/wallet", rateLimiter_1.apiLimiter, walletRoutes_1.default);
app.use("/api/withdraw", rateLimiter_1.apiLimiter, withdrawRoutes_1.default);
app.use("/api/profile", rateLimiter_1.apiLimiter, profileRoutes_1.default);
app.use("/api/analytics", rateLimiter_1.apiLimiter, analyticsRoutes_1.default);
app.use("/api/admin", rateLimiter_1.apiLimiter, adminRoutes_1.default);
app.use("/api/keys", rateLimiter_1.apiLimiter, apiKeyRoutes_1.default);
app.use("/api", rateLimiter_1.apiLimiter, publicApiRoutes_1.default);
// ===============================
// SHORT URL REDIRECT
// ===============================
app.get("/:code", rateLimiter_1.redirectLimiter, urlController_1.redirectToOriginal);
// ===============================
// ERROR HANDLING
// ===============================
app.use(errorHandler_1.notFound);
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map