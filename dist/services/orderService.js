"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
const Order_1 = __importDefault(require("../models/Order"));
const Business_1 = __importDefault(require("../models/Business"));
async function createOrder(businessId, userPhone, payload) {
    const biz = await Business_1.default.findOne({ businessId });
    if (!biz)
        throw new Error("Business not found");
    // validate and enrich items
    const enriched = [];
    let total = 0;
    for (const it of payload.items) {
        let catalogItem = null;
        if (it.itemId)
            catalogItem = biz.catalog.find(x => x.id === it.itemId);
        if (!catalogItem) {
            const name = it.name?.toLowerCase();
            if (name) {
                catalogItem = biz.catalog.find(x => {
                    const aliases = (x.aliases || []).map(a => a.toLowerCase());
                    return x.name.toLowerCase() === name || aliases.includes(name);
                });
            }
        }
        if (!catalogItem)
            throw new Error(`Item not found: ${it.name || it.itemId}`);
        const price = catalogItem.price || 0;
        enriched.push({ itemId: catalogItem.id, name: catalogItem.name, qty: it.qty, price, size: it.size });
        total += price * it.qty;
        // stock check (basic)
        if (catalogItem.stock !== null && catalogItem.stock !== undefined) {
            if (catalogItem.stock < it.qty)
                throw new Error(`Insufficient stock for ${catalogItem.name}`);
            // decrement stock (atomic update ideally)
            catalogItem.stock -= it.qty;
        }
    }
    // persist updated stock
    await biz.save();
    const order = new Order_1.default({
        businessId,
        userPhone,
        items: enriched,
        total,
        deliveryType: payload.delivery ?? "unspecified",
        address: payload.address
    });
    await order.save();
    return order.toObject();
}
