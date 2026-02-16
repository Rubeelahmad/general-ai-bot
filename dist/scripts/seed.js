"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const Business_1 = __importDefault(require("../models/Business"));
const ingest_1 = require("../services/ingest");
const logger_1 = require("../utils/logger");
dotenv_1.default.config();
const defaultMongoUri = "mongodb://localhost:27017/general_ai_bot";
const mongoUri = process.env.MONGODB_URI || defaultMongoUri;
async function connectMongo() {
    try {
        await mongoose_1.default.connect(mongoUri);
    }
    catch (err) {
        if (mongoUri.includes("//mongo") && mongoUri !== defaultMongoUri) {
            logger_1.Logger.warn("Mongo host 'mongo' not reachable; retrying localhost...");
            await mongoose_1.default.connect(defaultMongoUri);
            return;
        }
        throw err;
    }
}
async function seed() {
    await connectMongo();
    const b1 = {
        businessId: "alnoor_rest",
        name: "Al Noor Restaurant",
        type: "restaurant",
        locale: "en-AE",
        currency: "AED",
        contact: { whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || "12345", metaToken: process.env.WHATSAPP_TOKEN || "" },
        hours: { mon: "09:00-23:00", tue: "09:00-23:00" },
        policies: "No refunds for perishable items. Delivery 30-45 mins.",
        catalog: [
            { id: "shawarma_ch", name: "Shawarma (Chicken)", aliases: ["shawarma", "chicken shawarma"], price: 12, available: true, stock: 20 },
            { id: "coke_330", name: "Coke 330ml", aliases: ["coke", "coca cola"], price: 4, available: true, stock: 50 }
        ]
    };
    const b2 = {
        businessId: "rose_salon",
        name: "Rose Salon",
        type: "salon",
        locale: "en-AE",
        currency: "AED",
        contact: { whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || "12345", metaToken: "" },
        hours: { mon: "10:00-20:00" },
        policies: "Cancellations allowed 24h prior.",
        catalog: [
            { id: "haircut_m", name: "Men Haircut", aliases: ["haircut", "men haircut"], price: 60, available: true },
            { id: "haircut_w", name: "Women Haircut", aliases: ["women haircut"], price: 100, available: true }
        ]
    };
    await Business_1.default.deleteMany({});
    await Business_1.default.create([b1, b2]);
    logger_1.Logger.info("Businesses seeded to MongoDB.");
    // ingest into vector DB (requires OpenAI embeddings)
    if (!process.env.OPENAI_API_KEY) {
        logger_1.Logger.warn("OPENAI_API_KEY missing; skipping vector ingestion.");
    }
    else {
        try {
            await (0, ingest_1.ingestBusiness)("alnoor_rest");
            await (0, ingest_1.ingestBusiness)("rose_salon");
        }
        catch (err) {
            logger_1.Logger.error("Vector ingestion failed; seed completed without embeddings.", err);
        }
    }
    logger_1.Logger.info("Seeding complete.");
    process.exit(0);
}
seed().catch(err => {
    logger_1.Logger.error(String(err));
    process.exit(1);
});
