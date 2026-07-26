import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const xss = require("xss-clean");

import authRoutes from "./routes/authRoutes";
import urlRoutes from "./routes/urlRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import adminRoutes from "./routes/adminRoutes";
import apiKeyRoutes from "./routes/apiKeyRoutes";
import publicApiRoutes from "./routes/publicApiRoutes";

import { redirectToOriginal } from "./controllers/urlController";
import { notFound, errorHandler } from "./middleware/errorHandler";
import { apiLimiter, redirectLimiter } from "./middleware/rateLimiter";
import walletRoutes from "./routes/walletRoutes";
import withdrawRoutes from "./routes/withdrawRoutes";
import profileRoutes from "./routes/profileRoutes";

const app: Application = express();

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
app.use(
  cors({
    origin: (origin, callback) => {

      // Allow Postman / mobile apps / server requests
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error("Not allowed by CORS")
      );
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
  })
);


// ===============================
// SECURITY MIDDLEWARE
// ===============================

app.use(helmet());

app.use(
  express.json({
    limit: "10kb",
  })
);


app.use(
  express.urlencoded({
    extended: true,
    limit: "10kb",
  })
);


app.use(cookieParser());

app.use(mongoSanitize());

app.use(xss());


app.use(
  morgan(
    process.env.NODE_ENV === "production"
      ? "combined"
      : "dev"
  )
);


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

app.use(
  "/api/auth",
  apiLimiter,
  authRoutes
);


app.use(
  "/api/url",
  apiLimiter,
  urlRoutes
);

app.use(
  "/api/wallet",
  apiLimiter,
  walletRoutes
);

app.use(
  "/api/withdraw",
  apiLimiter,
  withdrawRoutes
);

app.use(
  "/api/profile",
  apiLimiter,
  profileRoutes
);

app.use(
  "/api/analytics",
  apiLimiter,
  analyticsRoutes
);


app.use(
  "/api/admin",
  apiLimiter,
  adminRoutes
);


app.use(
  "/api/keys",
  apiLimiter,
  apiKeyRoutes
);


app.use(
  "/api",
  apiLimiter,
  publicApiRoutes
);


// ===============================
// SHORT URL REDIRECT
// ===============================

app.get(
  "/:code",
  redirectLimiter,
  redirectToOriginal
);


// ===============================
// ERROR HANDLING
// ===============================

app.use(notFound);

app.use(errorHandler);


export default app;