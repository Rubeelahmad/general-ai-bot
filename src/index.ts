import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { connectDB } from "./config/db";
import adminRoutes from "./routes/admin";
import webhookRoutes from "./routes/webhook";
import { Logger } from "./utils/logger";
import swaggerUi from "swagger-ui-express";
import { buildSwaggerSpec } from "./docs/swagger";

dotenv.config();
Logger.info("Env check", {
  whatsappTokenSet: !!process.env.WHATSAPP_TOKEN,
  whatsappPhoneId: process.env.WHATSAPP_PHONE_ID || "<missing>"
});

const app = express();
app.use(bodyParser.json({ limit: "1mb" }));

const swaggerSpec = buildSwaggerSpec(process.env.BASE_URL);
app.get("/docs.json", (_req, res) => res.json(swaggerSpec));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/admin", adminRoutes);
app.use("/webhook", webhookRoutes);

app.post("/webhook/whatsapp", (req, res) => {
  console.log("🔥🔥🔥 WEBHOOK RECEIVED 🔥🔥🔥");
  console.log(JSON.stringify(req.body, null, 2));
  res.sendStatus(200);
});


const PORT = process.env.PORT || 3000;

connectDB(process.env.MONGODB_URI || "mongodb://localhost:27017/general_ai_bot")
  .then(() => {
    app.listen(PORT, () => {
      Logger.info(`Server listening on ${PORT}`);
    });
  })
  .catch(err => {
    Logger.error("Startup failed: " + String(err));
    process.exit(1);
  });
