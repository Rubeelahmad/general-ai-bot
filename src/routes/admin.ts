import express from "express";
import Business from "../models/Business";
import { ingestBusiness } from "../services/ingest";
import { Logger } from "../utils/logger";
import { sendWhatsApp } from "../services/whatsapp";

const router = express.Router();

/**
 * POST /admin/business
 * Body: business JSON
 */
router.post("/business", async (req, res) => {
  try {
    const body = req.body;
    if (!body.businessId) return res.status(400).json({ error: "businessId required" });
    const up = await Business.findOneAndUpdate({ businessId: body.businessId }, body, { upsert: true, new: true });
    res.json(up);
  } catch (err) {
    Logger.error(String(err));
    res.status(500).json({ error: "server error" });
  }
});

/**
 * POST /admin/business/:id/ingest
 */
router.post("/business/:id/ingest", async (req, res) => {
  try {
    const id = req.params.id;
    await ingestBusiness(id);
    res.json({ ok: true });
  } catch (err) {
    Logger.error(String(err));
    res.status(500).json({ error: "ingest failed" });
  }
});

export default router;

/**
 * GET /admin/test-send
 * Query: to (E.164 number), text (message body)
 */
router.get("/test-send", async (req, res) => {
  try {
    const to = String(req.query.to || "").trim();
    const text = String(req.query.text || "").trim() || "Hello from test-send";
    if (!to) return res.status(400).json({ error: "query param 'to' is required (E.164)" });
    Logger.info("Admin test-send invoked", { to, text });
    const result = await sendWhatsApp(to, text);
    res.json({ ok: true, result });
  } catch (err: any) {
    Logger.error("Admin test-send failed", { message: err?.message });
    res.status(err?.response?.status || 500).json(err?.response?.data || { error: "send failed" });
  }
});

/**
 * GET /admin/rag-test
 * Query: query (text to search), businessId (optional)
 * Test RAG: embed query, search Qdrant, return results
 */
router.get("/rag-test", async (req, res) => {
  try {
    const query = String(req.query.query || "").trim();
    const businessId = String(req.query.businessId || "biz001").trim();
    if (!query) return res.status(400).json({ error: "query param 'query' is required" });
    
    const { createEmbedding } = await import("../services/openaiClient");
    const { querySimilar } = await import("../services/vector");
    
    Logger.info("RAG test started", { query, businessId });
    const embedding = await createEmbedding(query);
    const results = await querySimilar(businessId, embedding, 5);
    
    res.json({
      query,
      businessId,
      embeddingDim: embedding.length,
      resultsCount: results.length,
      results: results.map(r => ({
        score: r.score,
        payload: r.payload,
        id: r.id
      }))
    });
  } catch (err: any) {
    Logger.error("RAG test failed", { message: err?.message });
    res.status(500).json({ error: err?.message || "RAG test failed" });
  }
});
