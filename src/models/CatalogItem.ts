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

export default mongoose.model("CatalogItem", CatalogItemSchema);