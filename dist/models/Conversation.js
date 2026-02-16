"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const ConvSchema = new mongoose_1.default.Schema({
    businessId: String,
    userPhone: String,
    messages: [mongoose_1.default.Schema.Types.Mixed], // store Whatsapp payload + assistant replies
    createdAt: { type: Date, default: Date.now }
});
exports.default = mongoose_1.default.model("Conversation", ConvSchema);
