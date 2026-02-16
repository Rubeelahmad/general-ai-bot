"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ingestBusiness = ingestBusiness;
const Business_1 = __importDefault(require("../models/Business"));
const openaiClient_1 = require("./openaiClient");
const vector_1 = require("./vector");
const logger_1 = require("../utils/logger");
const crypto_1 = __importDefault(require("crypto"));
function chunkText(text, size = 500) {
    const words = text.split(/\s+/);
    const chunks = [];
    for (let i = 0; i < words.length; i += size) {
        chunks.push(words.slice(i, i + size).join(" "));
    }
    return chunks;
}
async function ingestBusiness(businessId) {
    await (0, vector_1.ensureCollection)();
    const biz = await Business_1.default.findOne({ businessId });
    if (!biz)
        throw new Error("Business not found");
    const docs = [];
    // make docs for catalog items
    for (const item of biz.catalog) {
        const t = `ITEM: ${item.name}\nALIAS: ${item.aliases?.join(", ")}\nPRICE: ${item.price} ${biz.currency}\nAVAILABLE: ${item.available}\nMETA: ${JSON.stringify(item.meta || {})}`;
        docs.push({ text: t, payload: { businessId, type: "catalog_item", itemId: item.id } });
    }
    if (biz.policies)
        docs.push({ text: biz.policies, payload: { businessId, type: "policies" } });
    // add hours, faq if any
    if (biz.hours)
        docs.push({ text: `HOURS: ${JSON.stringify(biz.hours)}`, payload: { businessId, type: "hours" } });
    // chunk, embed, upsert
    const vectors = [];
    for (const d of docs) {
        const chunks = chunkText(d.text, 200);
        for (const c of chunks) {
            const emb = await (0, openaiClient_1.createEmbedding)(c);
            const id = `${businessId}_${crypto_1.default.randomUUID()}`;
            vectors.push({ id, vector: emb, payload: d.payload });
        }
    }
    await (0, vector_1.upsertVectors)(vectors);
    logger_1.Logger.info(`Ingested business ${businessId} into vector store (${vectors.length} vectors).`);
}
