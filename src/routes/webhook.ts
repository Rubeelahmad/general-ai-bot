import express from "express";
import { Logger } from "../utils/logger";
import { deterministicParse } from "../utils/parser";
import { createEmbedding, chatCompletion } from "../services/openaiClient";
import { querySimilar } from "../services/vector";
import { createOrder } from "../services/orderService";
import { sendWhatsApp } from "../services/whatsapp";
import Conversation from "../models/Conversation";

const router = express.Router();

router.get("/whatsapp", (req, res) => {
  Logger.info("Webhook GET hit", { query: req.query });
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    Logger.info("Webhook GET verified", { challenge });
    return res.status(200).send(challenge);
  }
  Logger.warn("Webhook GET forbidden", { mode, token });
  return res.status(403).send("forbidden");
});

router.post("/whatsapp", async (req, res) => {
  Logger.info("Webhook POST received", { keys: Object.keys(req.body || {}) });
  try {
    // basic Meta Cloud structure: entry[0].changes[0].value.messages[0]
    const entry = req.body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const messages = value?.messages;
    if (!messages || messages.length === 0) {
      Logger.warn("Webhook POST no messages", { body: req.body });
      return res.sendStatus(200);
    }

    const message = messages[0];
    const from = message.from;
    const text = message.text?.body || message.button?.text || "";
    Logger.info("Webhook message parsed", { from, text });

    // determine businessId from phone id mapping (value.metadata.phone_number_id)
    const phoneId = value.metadata?.phone_number_id;
    // naive mapping: find business with contact.whatsappPhoneId === phoneId
    const Business = (await import("../models/Business")).default;
    const biz = await Business.findOne({ "contact.whatsappPhoneId": phoneId });
    const businessId = biz?.businessId ?? "unknown";

    // store conversation
    await Conversation.create({ businessId, userPhone: from, messages: [{ direction: "in", payload: message }] });

    // 1) deterministic parser
    const parse = await deterministicParse(businessId, text);
    if (parse.items && parse.items.length > 0) {
      // if deterministic parse found items, try to create order via function calling logic
      // Build function call arguments shape
      const fnArgs = { intent: "order_create", items: parse.items.map(i => ({ itemId: i.itemId, qty: i.qty })) };
      // Validate & create order
      try {
        const ord = await createOrder(businessId, from, { items: parse.items.map(i => ({ itemId: i.itemId, qty: i.qty })), delivery: "unspecified" });
        await Conversation.create({ businessId, userPhone: from, messages: [{ direction: "system", payload: { msg: `Order created ${ord._id}` } }] });
        await sendWhatsApp(from, `Got it — I created order #${ord._id}. Items: ${ord.items.map((x:any)=>x.name+" x"+x.qty).join(", ")}. Total AED ${ord.total}. Reply 'confirm' to finalize or 'cancel'.`);
        return res.sendStatus(200);
      } catch (err:any) {
        await sendWhatsApp(from, `Sorry — I couldn't create the order: ${err.message}`);
        return res.sendStatus(200);
      }
    }

    // 2) RAG path: embed user text, retrieve top docs
    Logger.info("RAG starting", { from, businessId, text });
    let emb: number[] = [];
    let results: any[] = [];
    try {
      emb = await createEmbedding(text);
      Logger.info("Embedding created", { from, embDim: emb.length });
      results = await querySimilar(businessId, emb, 5);
      Logger.info("RAG search complete", { from, resultCount: results.length });
    } catch (ragErr: any) {
      Logger.error("RAG error", { from, message: ragErr?.message });
      results = [];
    }
    const contextText = results.map(r => `SOURCE: ${JSON.stringify(r.payload)}\n${r.payload?.type}\n${r.payload || ""}`).join("\n---\n");
    Logger.info("Context built", { from, contextLength: contextText.length });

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

    Logger.info("OpenAI request", { 
      from, 
      userText: text, 
      contextResults: results.length,
      businessId 
    });

    const openaiResp = await chatCompletion({ messages: messagesForOpenAI, functions, function_call: "auto" });
    Logger.info("OpenAI response received", { from, choiceCount: openaiResp?.choices?.length });
    const choice = openaiResp.choices?.[0];
    const msg = choice?.message;
    Logger.info("Message extracted", { from, hasFunction: !!msg?.function_call, hasContent: !!msg?.content, contentPreview: msg?.content?.substring(0, 50) });

    if (msg?.function_call) {
      const fname = msg.function_call.name;
      const rawArgs = msg.function_call.arguments ? JSON.parse(msg.function_call.arguments) : {};
      if (fname === "create_order") {
        try {
          const ord = await createOrder(businessId, from, { items: rawArgs.items, delivery: rawArgs.delivery, address: rawArgs.address });
          await sendWhatsApp(from, `Order created: #${ord._id}. Items: ${ord.items.map((x:any)=>x.name+" x"+x.qty).join(", ")}. Total AED ${ord.total}. Reply 'confirm' to finalize.`);
        } catch (err:any) {
          await sendWhatsApp(from, `Unable to create order: ${err.message}`);
        }
      } else if (fname === "ask_for_info") {
        const q = rawArgs.question || "Could you clarify?";
        Logger.info("Sending clarification", { from, question: q });
        await sendWhatsApp(from, q);
      }
    } else if (msg?.content) {
      const textReply = msg.content;
      Logger.info("Sending text reply", { from, reply: textReply.substring(0, 100) });
      await sendWhatsApp(from, textReply);
    } else {
      Logger.warn("No response from OpenAI", { from });
      await sendWhatsApp(from, "Sorry, I didn't understand that. Can you rephrase?");
    }

    res.sendStatus(200);
  } catch (err) {
    Logger.error("Webhook error: " + String(err));
    return res.sendStatus(500);
  }
});

export default router;
