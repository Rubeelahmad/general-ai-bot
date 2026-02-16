import Business from "../models/Business";
import { createEmbedding } from "./openaiClient";
import { upsertVectors, ensureCollection } from "./vector";
import { Logger } from "../utils/logger";
import crypto from "crypto";

function chunkText(text: string, size = 500) {
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += size) {
    chunks.push(words.slice(i, i + size).join(" "));
  }
  return chunks;
}

export async function ingestBusiness(businessId: string) {
  await ensureCollection();
  const biz = await Business.findOne({ businessId });
  if (!biz) throw new Error("Business not found");

  const docs: { text: string; payload: any }[] = [];

  // make docs for catalog items
  for (const item of biz.catalog) {
    const t = `ITEM: ${item.name}\nALIAS: ${item.aliases?.join(", ")}\nPRICE: ${item.price} ${biz.currency}\nAVAILABLE: ${item.available}\nMETA: ${JSON.stringify(item.meta || {})}`;
    docs.push({ text: t, payload: { businessId, type: "catalog_item", itemId: item.id } });
  }
  if (biz.policies) docs.push({ text: biz.policies, payload: { businessId, type: "policies" } });
  // add hours, faq if any
  if (biz.hours) docs.push({ text: `HOURS: ${JSON.stringify(biz.hours)}`, payload: { businessId, type: "hours" } });

  // chunk, embed, upsert
  const vectors: { id: string; vector: number[]; payload?: any }[] = [];
  for (const d of docs) {
    const chunks = chunkText(d.text, 200);
    for (const c of chunks) {
      const emb = await createEmbedding(c);
      const id = `${businessId}_${crypto.randomUUID()}`;
      vectors.push({ id, vector: emb, payload: d.payload });
    }
  }
  await upsertVectors(vectors);
  Logger.info(`Ingested business ${businessId} into vector store (${vectors.length} vectors).`);
}
