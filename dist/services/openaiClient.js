"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEmbedding = createEmbedding;
exports.chatCompletion = chatCompletion;
const openai_1 = __importDefault(require("openai"));
const logger_1 = require("../utils/logger");
let client = null;
function getClient() {
    if (client)
        return client;
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey)
        throw new Error("OPENAI_API_KEY is not set");
    client = new openai_1.default({ apiKey });
    return client;
}
async function createEmbedding(input) {
    const resp = await getClient().embeddings.create({
        model: "text-embedding-3-large",
        input
    });
    return resp.data[0].embedding;
}
/**
 * Chat completion with function calling. We expect callers to pass:
 * - messages: Chat messages
 * - functions: function definitions JSON
 * - function_call: 'auto' | name
 */
async function chatCompletion(params) {
    const model = params.model ?? "gpt-4o-mini";
    const functionCall = typeof params.function_call === "string" && params.function_call !== "auto" && params.function_call !== "none"
        ? { name: params.function_call }
        : params.function_call ?? "auto";
    const res = await getClient().chat.completions.create({
        model,
        messages: params.messages,
        functions: params.functions,
        function_call: functionCall,
        temperature: params.temperature ?? 0.2,
        max_tokens: 400
    });
    logger_1.Logger.debug(`OpenAI: ${JSON.stringify(res.choices?.[0])}`);
    return res;
}
