"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const CatalogItemSchema = new mongoose_1.default.Schema({
    id: String,
    name: String,
    aliases: [String],
    price: Number,
    currency: String,
    available: Boolean,
    stock: Number,
    meta: { type: mongoose_1.default.Schema.Types.Mixed }
}, { _id: false });
exports.default = mongoose_1.default.model("CatalogItem", CatalogItemSchema);
