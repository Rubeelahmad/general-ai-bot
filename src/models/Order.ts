import mongoose from "mongoose";

const OrderItem = new mongoose.Schema({
  itemId: String,
  name: String,
  qty: Number,
  size: String,
  price: Number
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  businessId: String,
  userPhone: String,
  items: [OrderItem],
  total: Number,
  deliveryType: { type: String, enum: ["delivery", "pickup", "unspecified"], default: "unspecified" },
  address: String,
  status: { type: String, default: "pending" },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Order", OrderSchema);
