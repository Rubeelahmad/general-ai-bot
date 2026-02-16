"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
// src/config/db.ts
const mongoose_1 = __importDefault(require("mongoose"));
const logger_1 = require("../utils/logger");
async function connectDB(uri) {
    try {
        await mongoose_1.default.connect(uri, {});
        logger_1.Logger.info("MongoDB connected.");
    }
    catch (err) {
        logger_1.Logger.error("MongoDB connection error", err);
        throw err;
    }
}
