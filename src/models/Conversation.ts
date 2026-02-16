import mongoose from "mongoose";

const ConvSchema = new mongoose.Schema({
  businessId: String,
  userPhone: String,
  messages: [mongoose.Schema.Types.Mixed], // store Whatsapp payload + assistant replies
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Conversation", ConvSchema);
