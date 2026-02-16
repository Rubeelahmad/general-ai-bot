"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const Business_1 = __importDefault(require("../models/Business"));
const ingest_1 = require("../services/ingest");
const logger_1 = require("../utils/logger");
const whatsapp_1 = require("../services/whatsapp");
const router = express_1.default.Router();
/**
 * POST /admin/business
 * Body: business JSON
 */
router.post("/business", async (req, res) => {
    try {
        const body = req.body;
        if (!body.businessId)
            return res.status(400).json({ error: "businessId required" });
        const up = await Business_1.default.findOneAndUpdate({ businessId: body.businessId }, body, { upsert: true, new: true });
        res.json(up);
    }
    catch (err) {
        logger_1.Logger.error(String(err));
        res.status(500).json({ error: "server error" });
    }
});
/**
 * POST /admin/business/:id/ingest
 */
router.post("/business/:id/ingest", async (req, res) => {
    try {
        const id = req.params.id;
        await (0, ingest_1.ingestBusiness)(id);
        res.json({ ok: true });
    }
    catch (err) {
        logger_1.Logger.error(String(err));
        res.status(500).json({ error: "ingest failed" });
    }
});
exports.default = router;
/**
 * GET /admin/test-send
 * Query: to (E.164 number), text (message body)
 */
router.get("/test-send", async (req, res) => {
    try {
        const to = String(req.query.to || "").trim();
        const text = String(req.query.text || "").trim() || "Hello from test-send";
        if (!to)
            return res.status(400).json({ error: "query param 'to' is required (E.164)" });
        logger_1.Logger.info("Admin test-send invoked", { to, text });
        const result = await (0, whatsapp_1.sendWhatsApp)(to, text);
        res.json({ ok: true, result });
    }
    catch (err) {
        logger_1.Logger.error("Admin test-send failed", { message: err?.message });
        res.status(err?.response?.status || 500).json(err?.response?.data || { error: "send failed" });
    }
});
