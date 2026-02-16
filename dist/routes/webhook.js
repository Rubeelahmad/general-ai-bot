"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const logger_1 = require("../utils/logger");
const parser_1 = require("../utils/parser");
const openaiClient_1 = require("../services/openaiClient");
const vector_1 = require("../services/vector");
const orderService_1 = require("../services/orderService");
const whatsapp_1 = require("../services/whatsapp");
const Conversation_1 = __importDefault(require("../models/Conversation"));
const router = express_1.default.Router();
router.get("/whatsapp", (req, res) => {
    logger_1.Logger.info("Webhook GET hit", { query: req.query });
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === process.env.WEBHOOK_VERIFY_TOKEN) {
        logger_1.Logger.info("Webhook GET verified", { challenge });
        return res.status(200).send(challenge);
    }
    logger_1.Logger.warn("Webhook GET forbidden", { mode, token });
    return res.status(403).send("forbidden");
});
router.post("/whatsapp", async (req, res) => {
    logger_1.Logger.info("Webhook POST received", { keys: Object.keys(req.body || {}) });
    try {
        // basic Meta Cloud structure: entry[0].changes[0].value.messages[0]
        const entry = req.body?.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const messages = value?.messages;
        if (!messages || messages.length === 0) {
            logger_1.Logger.warn("Webhook POST no messages", { body: req.body });
            return res.sendStatus(200);
        }
        const message = messages[0];
        const from = message.from;
        const text = message.text?.body || message.button?.text || "";
        logger_1.Logger.info("Webhook message parsed", { from, text });
        // determine businessId from phone id mapping (value.metadata.phone_number_id)
        const phoneId = value.metadata?.phone_number_id;
        // naive mapping: find business with contact.whatsappPhoneId === phoneId
        const Business = (await Promise.resolve().then(() => __importStar(require("../models/Business")))).default;
        const biz = await Business.findOne({ "contact.whatsappPhoneId": phoneId });
        const businessId = biz?.businessId ?? "unknown";
        // store conversation
        await Conversation_1.default.create({ businessId, userPhone: from, messages: [{ direction: "in", payload: message }] });
        // 1) deterministic parser
        const parse = await (0, parser_1.deterministicParse)(businessId, text);
        if (parse.items && parse.items.length > 0) {
            // if deterministic parse found items, try to create order via function calling logic
            // Build function call arguments shape
            const fnArgs = { intent: "order_create", items: parse.items.map(i => ({ itemId: i.itemId, qty: i.qty })) };
            // Validate & create order
            try {
                const ord = await (0, orderService_1.createOrder)(businessId, from, { items: parse.items.map(i => ({ itemId: i.itemId, qty: i.qty })), delivery: "unspecified" });
                await Conversation_1.default.create({ businessId, userPhone: from, messages: [{ direction: "system", payload: { msg: `Order created ${ord._id}` } }] });
                await (0, whatsapp_1.sendWhatsApp)(from, `Got it — I created order #${ord._id}. Items: ${ord.items.map((x) => x.name + " x" + x.qty).join(", ")}. Total AED ${ord.total}. Reply 'confirm' to finalize or 'cancel'.`);
                return res.sendStatus(200);
            }
            catch (err) {
                await (0, whatsapp_1.sendWhatsApp)(from, `Sorry — I couldn't create the order: ${err.message}`);
                return res.sendStatus(200);
            }
        }
        // 2) RAG path: embed user text, retrieve top docs
        logger_1.Logger.info("RAG starting", { from, businessId, text });
        let emb = [];
        let results = [];
        try {
            emb = await (0, openaiClient_1.createEmbedding)(text);
            logger_1.Logger.info("Embedding created", { from, embDim: emb.length });
            results = await (0, vector_1.querySimilar)(businessId, emb, 5);
            logger_1.Logger.info("RAG search complete", { from, resultCount: results.length });
        }
        catch (ragErr) {
            logger_1.Logger.error("RAG error", { from, message: ragErr?.message });
            results = [];
        }
        const contextText = results.map(r => `SOURCE: ${JSON.stringify(r.payload)}\n${r.payload?.type}\n${r.payload || ""}`).join("\n---\n");
        logger_1.Logger.info("Context built", { from, contextLength: contextText.length });
        // 3) Chat with function definitions
        const functions = [
            {
                name: "create_order",
                description: "Create an order with validated item ids and quantities",
                parameters: {
                    type: "object",
                    properties: {
                        intent: { type: "string", enum: ["order_create"] },
                        items: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    itemId: { type: "string" },
                                    qty: { type: "integer", minimum: 1 },
                                    size: { type: "string" }
                                },
                                required: ["itemId", "qty"]
                            }
                        },
                        delivery: { type: "string", enum: ["delivery", "pickup", "unspecified"] },
                        address: { type: "string" }
                    },
                    required: ["intent", "items"]
                }
            },
            {
                name: "ask_for_info",
                description: "Ask user for missing info like address or quantity",
                parameters: {
                    type: "object",
                    properties: { question: { type: "string" } },
                    required: ["question"]
                }
            }
        ];
        const system = `You are a friendly, helpful customer service bot for a business. Be warm, conversational, and human-like. Keep responses short for WhatsApp (2-3 sentences max). Use the business context below to answer questions. If the user wants to order something, use the create_order function. If something is unclear, ask clarifying questions. Be encouraging and enthusiastic!`;
        const messagesForOpenAI = [
            { role: "system", content: system },
            { role: "system", content: `BUSINESS CONTEXT:\n${contextText || "No specific info found, respond generally and helpfully."}` },
            { role: "user", content: text }
        ];
        logger_1.Logger.info("OpenAI request", {
            from,
            userText: text,
            contextResults: results.length,
            businessId
        });
        const openaiResp = await (0, openaiClient_1.chatCompletion)({ messages: messagesForOpenAI, functions, function_call: "auto" });
        logger_1.Logger.info("OpenAI response received", { from, choiceCount: openaiResp?.choices?.length });
        const choice = openaiResp.choices?.[0];
        const msg = choice?.message;
        logger_1.Logger.info("Message extracted", { from, hasFunction: !!msg?.function_call, hasContent: !!msg?.content, contentPreview: msg?.content?.substring(0, 50) });
        if (msg?.function_call) {
            const fname = msg.function_call.name;
            const rawArgs = msg.function_call.arguments ? JSON.parse(msg.function_call.arguments) : {};
            if (fname === "create_order") {
                try {
                    const ord = await (0, orderService_1.createOrder)(businessId, from, { items: rawArgs.items, delivery: rawArgs.delivery, address: rawArgs.address });
                    await (0, whatsapp_1.sendWhatsApp)(from, `Order created: #${ord._id}. Items: ${ord.items.map((x) => x.name + " x" + x.qty).join(", ")}. Total AED ${ord.total}. Reply 'confirm' to finalize.`);
                }
                catch (err) {
                    await (0, whatsapp_1.sendWhatsApp)(from, `Unable to create order: ${err.message}`);
                }
            }
            else if (fname === "ask_for_info") {
                const q = rawArgs.question || "Could you clarify?";
                logger_1.Logger.info("Sending clarification", { from, question: q });
                await (0, whatsapp_1.sendWhatsApp)(from, q);
            }
        }
        else if (msg?.content) {
            const textReply = msg.content;
            logger_1.Logger.info("Sending text reply", { from, reply: textReply.substring(0, 100) });
            await (0, whatsapp_1.sendWhatsApp)(from, textReply);
        }
        else {
            logger_1.Logger.warn("No response from OpenAI", { from });
            await (0, whatsapp_1.sendWhatsApp)(from, "Sorry, I didn't understand that. Can you rephrase?");
        }
        res.sendStatus(200);
    }
    catch (err) {
        logger_1.Logger.error("Webhook error: " + String(err));
        return res.sendStatus(500);
    }
});
exports.default = router;
