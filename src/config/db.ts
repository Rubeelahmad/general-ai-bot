// src/config/db.ts
import mongoose from "mongoose";
import { Logger } from "../utils/logger";

export async function connectDB(uri: string) {
  try {
    await mongoose.connect(uri, { });
    Logger.info("MongoDB connected.");
  } catch (err) {
    Logger.error("MongoDB connection error", err);
    throw err;
  }
}
