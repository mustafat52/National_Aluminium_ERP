/** Quotation dimension modes: sizes in inches / mm / feet, or items priced by weight (kg).
 *  All size maths converts through inches, so in/mm/ft give identical billed area and totals.
 *  "kg" is not a size: weight and rate-per-kg live in their own line fields (wt, rateKg). */
export type Dim = "in" | "mm" | "ft" | "kg";

/** Multiply a size in this mode by this to get inches. */
export const toIn: Record<string, number> = { in: 1, mm: 1 / 25.4, ft: 12, kg: 0 };
/** Multiply a size in this mode by this to get millimetres. */
export const toMm: Record<string, number> = { in: 25.4, mm: 1, ft: 304.8, kg: 0 };

/** Convert a size value between size modes (never to/from kg), keeping the physical size. */
export function convertSize(v: number, from: Dim, to: Dim): number {
  if (!v || from === to || from === "kg" || to === "kg") return v;
  const inches = v * toIn[from];
  const out = inches / toIn[to];
  const dp = to === "mm" ? 100 : 10000;
  return Math.round(out * dp) / dp;
}

/** Parse a feet entry: "4.5", "4'6\"", "4'6", "4 ft 6 in", "4ft", "6\"" -> decimal feet. NaN if unparseable. */
export function parseFeet(s: string): number {
  const t = String(s || "").trim().toLowerCase().replace(/″/g, '"').replace(/′/g, "'");
  if (!t) return NaN;
  let m = t.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet|foot)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)?)?$/);
  if (m) return parseFloat(m[1]) + (m[2] ? parseFloat(m[2]) / 12 : 0);
  m = t.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inch|inches)$/);
  if (m) return parseFloat(m[1]) / 12;
  m = t.match(/^\d+(?:\.\d+)?$/);
  if (m) return parseFloat(t);
  return NaN;
}

/** Decimal feet -> 5'0" / 4'6" / 4'6.5" */
export function fmtFt(v: number): string {
  if (!(v > 0)) return "0'0\"";
  let ft = Math.floor(v);
  let inch = Math.round((v - ft) * 12 * 2) / 2;
  if (inch >= 12) { ft += 1; inch = 0; }
  const ins = Number.isInteger(inch) ? String(inch) : inch.toFixed(1);
  return ft + "'" + ins + '"';
}

/** Display a W x H size in the quote's mode (kg lines are shown by weight, not here). */
export function fmtSize(w: number, h: number, dim?: string): string {
  if (dim === "ft") return fmtFt(w) + " × " + fmtFt(h);
  return w + " × " + h + " " + (dim || "in");
}
