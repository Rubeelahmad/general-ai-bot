"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendWhatsApp = sendWhatsApp;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
async function sendWhatsApp(to, message) {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    const apiUrl = `https://graph.facebook.com/v22.0/${phoneId}/messages`;
    if (!token || !phoneId) {
        logger_1.Logger.error("WhatsApp config missing", { tokenSet: !!token, phoneId });
        throw new Error("WhatsApp credentials not configured");
    }
    try {
        logger_1.Logger.info("WhatsApp send attempt", { to, apiUrl, tokenSet: !!token });
        const res = await axios_1.default.post(apiUrl, {
            messaging_product: "whatsapp",
            to,
            text: { body: message }
        }, {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });
        logger_1.Logger.info("WhatsApp send success", { to, messageId: res.data?.messages?.[0]?.id });
        return res.data;
    }
    catch (err) {
        logger_1.Logger.error("WhatsApp send failed", {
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
