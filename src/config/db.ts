import mongoose from "mongoose";
import dns from "dns";

/**
 * Force Node.js to use public DNS servers.
 * Fixes MongoDB Atlas mongodb+srv SRV lookup issues.
 */
dns.setServers(["8.8.8.8", "1.1.1.1"]);

/**
 * Connects to MongoDB Atlas using the URI in the environment.
 * Exits the process if the connection cannot be established,
 * since the API is useless without a database.
 */
export const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("MONGO_URI is not defined in the environment.");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);

    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
};

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected.");
});