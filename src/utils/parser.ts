import Business, { default as BusinessModel } from "../models/Business";
import { Logger } from "./logger";

/**
 * Quick deterministic parse: checks for aliases and quantities.
 * Returns { items: [{ itemId, name, qty }], unmatched: string[] }
 */
export async function deterministicParse(businessId: string, text: string) {
  const biz = await BusinessModel.findOne({ businessId });
  if (!biz) return { items: [], unmatched: [] };

  const normalized = text.toLowerCase();
  const items: { itemId: string; name: string; qty: number }[] = [];
  for (const it of biz.catalog) {
    const names = [it.name, ...(it.aliases || [])].map(s => s.toLowerCase());
    for (const nm of names) {
      const idx = normalized.indexOf(nm);
      if (idx !== -1) {
        // look behind for quantity (e.g., "2 shawarmas")
        const before = normalized.slice(Math.max(0, idx - 20), idx);
        const qtyMatch = before.match(/(\d+)\s*$/);
        const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;
        items.push({ itemId: it.id, name: it.name, qty });
        break;
      }
    }
  }
  return { items, unmatched: [] };
}
