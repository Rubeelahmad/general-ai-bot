"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureCollection = ensureCollection;
exports.upsertVectors = upsertVectors;
exports.querySimilar = querySimilar;
const js_client_rest_1 = require("@qdrant/js-client-rest");
const logger_1 = require("../utils/logger");
const QDRANT_URL = process.env.QDRANT_URL || "http://localhost:6333";
const client = new js_client_rest_1.QdrantClient({ url: QDRANT_URL });
const COLLECTION = "business_docs";
async function ensureCollection() {
    try {
        const exists = await client.getCollections();
        const names = exists.collections?.map(c => c.name) || [];
        if (!names.includes(COLLECTION)) {
            await client.createCollection(COLLECTION, {
                vectors: { size: 3072, distance: "Cosine" } // embedding dim for text-embedding-3-large = 3072
            });
            logger_1.Logger.info("Qdrant collection created.");
        }
    }
    catch (err) {
        logger_1.Logger.error("Qdrant ensure error", err);
        throw err;
    }
}
async function upsertVectors(vectors) {
    await client.upsert(COLLECTION, {
        points: vectors.map(v => ({ id: v.id, vector: v.vector, payload: v.payload }))
    });
}
async function querySimilar(businessId, vector, top = 5) {
    const res = await client.search(COLLECTION, {
        vector,
        limit: top,
        filter: { must: [{ key: "businessId", match: { value: businessId } }] }
    });
    return res;
}
