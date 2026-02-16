"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const body_parser_1 = __importDefault(require("body-parser"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./config/db");
const admin_1 = __importDefault(require("./routes/admin"));
const webhook_1 = __importDefault(require("./routes/webhook"));
const logger_1 = require("./utils/logger");
dotenv_1.default.config();
logger_1.Logger.info("Env check", {
    whatsappTokenSet: !!process.env.WHATSAPP_TOKEN,
    whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || "<missing>"
});
const app = (0, express_1.default)();
app.use(body_parser_1.default.json({ limit: "1mb" }));
app.use("/admin", admin_1.default);
app.use("/webhook", webhook_1.default);
// app.post("/webhook/whatsapp", (req, res) => {
//   console.log("🔥🔥🔥 WEBHOOK RECEIVED 🔥🔥🔥");
//   console.log(JSON.stringify(req.body, null, 2));
//   res.sendStatus(200);
// });
const PORT = process.env.PORT || 3000;
(0, db_1.connectDB)(process.env.MONGODB_URI || "mongodb://localhost:27017/general_ai_bot")
    .then(() => {
    app.listen(PORT, () => {
        logger_1.Logger.info(`Server listening on ${PORT}`);
    });
})
    .catch(err => {
    logger_1.Logger.error("Startup failed: " + String(err));
    process.exit(1);
});
