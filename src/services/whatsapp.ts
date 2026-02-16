import axios from "axios";
import { Logger } from "../utils/logger";

export async function sendWhatsApp(to: string, message: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  const apiUrl = `https://graph.facebook.com/v22.0/${phoneId}/messages`;

  if (!token || !phoneId) {
    Logger.error("WhatsApp config missing", { tokenSet: !!token, phoneId });
    throw new Error("WhatsApp credentials not configured");
  }
  try {
    Logger.info("WhatsApp send attempt", { to, apiUrl, tokenSet: !!token });
    const res = await axios.post(apiUrl, {
      messaging_product: "whatsapp",
      to,
      text: { body: message }
    }, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });
    Logger.info("WhatsApp send success", { to, messageId: res.data?.messages?.[0]?.id });
    return res.data;
  } catch (err: any) {
    Logger.error("WhatsApp send failed", {
      status: err?.response?.status,
      statusText: err?.response?.statusText,
      errorData: JSON.stringify(err?.response?.data),
      message: err?.message,
      url: apiUrl,
      to
    });
    throw err;
  }
}
