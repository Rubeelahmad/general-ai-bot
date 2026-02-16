"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deterministicParse = deterministicParse;
const Business_1 = __importDefault(require("../models/Business"));
/**
 * Quick deterministic parse: checks for aliases and quantities.
 * Returns { items: [{ itemId, name, qty }], unmatched: string[] }
 */
async function deterministicParse(businessId, text) {
    const biz = await Business_1.default.findOne({ businessId });
    if (!biz)
        return { items: [], unmatched: [] };
    const normalized = text.toLowerCase();
    const items = [];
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
