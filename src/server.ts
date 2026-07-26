import dns from "dns";

dns.setDefaultResultOrder("ipv4first");

import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { connectDB } from "./config/db";

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(
        `Just To Earn API running on port ${PORT} (${process.env.NODE_ENV || "development"})`
      );
    });

    process.on("unhandledRejection", (err: Error) => {
      console.error("Unhandled Rejection:", err.message);
      server.close(() => process.exit(1));
    });

    process.on("uncaughtException", (err: Error) => {
      console.error("Uncaught Exception:", err.message);
      server.close(() => process.exit(1));
    });

  } catch (error) {
    console.error("Server startup error:", error);
    process.exit(1);
  }
};

start();