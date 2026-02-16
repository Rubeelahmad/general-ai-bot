import OpenAI from "openai";
import { Logger } from "../utils/logger";

let client: OpenAI | null = null;

function getClient() {
  if (client) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  client = new OpenAI({ apiKey });
  return client;
}

export async function createEmbedding(input: string) {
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
export async function chatCompletion(params: {
  model?: string;
  messages: any[];
  functions?: any[];
  function_call?: "auto" | "none" | { name: string } | string;
  temperature?: number;
}) {
  const model = params.model ?? "gpt-4o-mini";
  const functionCall: "auto" | "none" | { name: string } =
    typeof params.function_call === "string" && params.function_call !== "auto" && params.function_call !== "none"
      ? { name: params.function_call }
      : (params.function_call as "auto" | "none" | { name: string }) ?? "auto";
  const res = await getClient().chat.completions.create({
    model,
    messages: params.messages,
    functions: params.functions,
    function_call: functionCall,
    temperature: params.temperature ?? 0.2,
    max_tokens: 400
  });
  Logger.debug(`OpenAI: ${JSON.stringify(res.choices?.[0])}`);
  return res;
}
