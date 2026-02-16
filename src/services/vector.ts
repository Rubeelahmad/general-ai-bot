import { QdrantClient } from "@qdrant/js-client-rest";
import { Logger } from "../utils/logger";

const QDRANT_URL = process.env.QDRANT_URL || "http://localhost:6333";
const client = new QdrantClient({ url: QDRANT_URL });

const COLLECTION = "business_docs";

export async function ensureCollection() {
  try {
    const exists = await client.getCollections();
    const names = exists.collections?.map(c => c.name) || [];
    if (!names.includes(COLLECTION)) {
      await client.createCollection(COLLECTION, {
        vectors: { size: 3072, distance: "Cosine" } // embedding dim for text-embedding-3-large = 3072
      });
      Logger.info("Qdrant collection created.");
    }
  } catch (err) {
    Logger.error("Qdrant ensure error", err);
    throw err;
  }
}

export async function upsertVectors(vectors: { id: string; vector: number[]; payload?: any }[]) {
  await client.upsert(COLLECTION, {
    points: vectors.map(v => ({ id: v.id, vector: v.vector, payload: v.payload }))
  });
}

export async function querySimilar(businessId: string, vector: number[], top = 5) {
  const res = await client.search(COLLECTION, {
    vector,
    limit: top,
    filter: { must: [{ key: "businessId", match: { value: businessId } }] }
  });
  return res;
}
