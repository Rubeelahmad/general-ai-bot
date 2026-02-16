import OrderModel from "../models/Order";
import BusinessModel from "../models/Business";

export async function createOrder(businessId: string, userPhone: string, payload: {
  items: { itemId?: string; name?: string; qty: number; size?: string }[];
  delivery?: "delivery" | "pickup" | "unspecified";
  address?: string;
}) {
  const biz = await BusinessModel.findOne({ businessId });
  if (!biz) throw new Error("Business not found");

  // validate and enrich items
  const enriched: any[] = [];
  let total = 0;
  for (const it of payload.items) {
    let catalogItem = null;
    if (it.itemId) catalogItem = biz.catalog.find(x => x.id === it.itemId);
    if (!catalogItem) {
      const name = it.name?.toLowerCase();
      if (name) {
        catalogItem = biz.catalog.find(x => {
          const aliases = (x.aliases || []).map(a => a.toLowerCase());
          return x.name.toLowerCase() === name || aliases.includes(name);
        });
      }
    }
    if (!catalogItem) throw new Error(`Item not found: ${it.name || it.itemId}`);
    const price = catalogItem.price || 0;
    enriched.push({ itemId: catalogItem.id, name: catalogItem.name, qty: it.qty, price, size: it.size });
    total += price * it.qty;
    // stock check (basic)
    if (catalogItem.stock !== null && catalogItem.stock !== undefined) {
      if (catalogItem.stock < it.qty) throw new Error(`Insufficient stock for ${catalogItem.name}`);
      // decrement stock (atomic update ideally)
      catalogItem.stock -= it.qty;
    }
  }

  // persist updated stock
  await biz.save();

  const order = new OrderModel({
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
