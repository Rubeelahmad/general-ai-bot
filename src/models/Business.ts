import mongoose from "mongoose";

export interface CatalogItem {
  id: string;
  name: string;
  aliases?: string[];
  price?: number;
  currency?: string;
  available?: boolean;
  stock?: number | null;
  meta?: Record<string, any>;
}

const CatalogItemSchema = new mongoose.Schema<CatalogItem>({
  id: String,
  name: String,
  aliases: [String],
  price: Number,
  currency: String,
  available: Boolean,
  stock: Number,
  meta: { type: mongoose.Schema.Types.Mixed }
}, { _id: false });

const BusinessSchema = new mongoose.Schema({
  businessId: { type: String, unique: true },
  name: String,
  type: String,
  locale: String,
  currency: String,
  contact: { whatsappPhoneId: String, metaToken: String },
  hours: mongoose.Schema.Types.Mixed,
  policies: String,
  catalog: [CatalogItemSchema],
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Business", BusinessSchema);
