import mongoose from "mongoose";
import dotenv from "dotenv";
import Business from "../models/Business";
import { ingestBusiness } from "../services/ingest";
import { Logger } from "../utils/logger";

dotenv.config();

const defaultMongoUri = "mongodb://localhost:27017/general_ai_bot";
const mongoUri = process.env.MONGODB_URI || defaultMongoUri;

async function connectMongo() {
  try {
    await mongoose.connect(mongoUri);
  } catch (err: any) {
    if (mongoUri.includes("//mongo") && mongoUri !== defaultMongoUri) {
      Logger.warn("Mongo host 'mongo' not reachable; retrying localhost...");
      await mongoose.connect(defaultMongoUri);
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
      { id: "shawarma_ch", name: "Shawarma (Chicken)", aliases: ["shawarma","chicken shawarma"], price: 12, available: true, stock: 20 },
      { id: "coke_330", name: "Coke 330ml", aliases: ["coke","coca cola"], price: 4, available: true, stock: 50 }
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
      { id: "haircut_m", name: "Men Haircut", aliases: ["haircut","men haircut"], price: 60, available: true },
      { id: "haircut_w", name: "Women Haircut", aliases: ["women haircut"], price: 100, available: true }
    ]
  };

  await Business.deleteMany({});
  await Business.create([b1, b2]);
  Logger.info("Businesses seeded to MongoDB.");

  // ingest into vector DB (requires OpenAI embeddings)
  if (!process.env.OPENAI_API_KEY) {
    Logger.warn("OPENAI_API_KEY missing; skipping vector ingestion.");
  } else {
    try {
      await ingestBusiness("alnoor_rest");
      await ingestBusiness("rose_salon");
    } catch (err) {
      Logger.error("Vector ingestion failed; seed completed without embeddings.", err);
    }
  }

  Logger.info("Seeding complete.");
  process.exit(0);
}

seed().catch(err => {
  Logger.error(String(err));
  process.exit(1);
});
