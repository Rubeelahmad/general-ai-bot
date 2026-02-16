"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const OrderItem = new mongoose_1.default.Schema({
    itemId: String,
    name: String,
    qty: Number,
    size: String,
    price: Number
}, { _id: false });
const OrderSchema = new mongoose_1.default.Schema({
    businessId: String,
    userPhone: String,
    items: [OrderItem],
    total: Number,
    deliveryType: { type: String, enum: ["delivery", "pickup", "unspecified"], default: "unspecified" },
    address: String,
    status: { type: String, default: "pending" },
    createdAt: { type: Date, default: Date.now }
});
exports.default = mongoose_1.default.model("Order", OrderSchema);
