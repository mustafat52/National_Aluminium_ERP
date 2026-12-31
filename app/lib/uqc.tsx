/** TallyPrime GST Unit Quantity Codes (UQC) — all 42 units from the client's
 *  TallyPrime_Units_of_Measurement_UQC.xlsx ("Tally UQC List" sheet), exactly as
 *  listed there: code, formal name, category, recommended decimal places.
 *
 *  Calculation kinds for a custom-product line priced "Rate per <unit>":
 *   - "area":    billed area from W x H (existing 3-inch rounding / min area),
 *                converted from sq ft (SQF x1, SQM /10.7639104, SQY /9).
 *   - "length":  width converted to the unit (MTR, CMS, YDS; legacy rft).
 *   - "measure": amount = quantity x rate, quantity is the measure in that unit
 *                (count, packaging, volume, weight, litres, ...).
 *  Legacy line units pc / sqft / rft keep their existing values and behaviour. */
export type UqcKind = "area" | "length" | "measure";
export type Uqc = { code: string; name: string; cat: string; dec: number; kind: UqcKind; short: string };

const C = "Common / Count Units", L = "Length, Area & Volume", W = "Weight", P = "Packaging & Bulk Units";
export const UQC: Uqc[] = [
  { code: "NOS", name: "Numbers", cat: C, dec: 0, kind: "measure", short: "nos" },
  { code: "PCS", name: "Pieces", cat: C, dec: 0, kind: "measure", short: "pcs" },
  { code: "UNT", name: "Units", cat: C, dec: 0, kind: "measure", short: "units" },
  { code: "SET", name: "Sets", cat: C, dec: 0, kind: "measure", short: "sets" },
  { code: "PRS", name: "Pairs", cat: C, dec: 0, kind: "measure", short: "pairs" },
  { code: "DOZ", name: "Dozens", cat: C, dec: 0, kind: "measure", short: "doz" },
  { code: "GRO", name: "Gross", cat: C, dec: 0, kind: "measure", short: "gross" },
  { code: "THD", name: "Thousands", cat: C, dec: 0, kind: "measure", short: "thousands" },
  { code: "MTR", name: "Meters", cat: L, dec: 2, kind: "length", short: "m" },
  { code: "CMS", name: "Centimeters", cat: L, dec: 2, kind: "length", short: "cm" },
  { code: "SQM", name: "Square Meters", cat: L, dec: 2, kind: "area", short: "sq m" },
  { code: "SQF", name: "Square Feet", cat: L, dec: 2, kind: "area", short: "sq ft" },
  { code: "SQY", name: "Square Yards", cat: L, dec: 2, kind: "area", short: "sq yd" },
  { code: "CBM", name: "Cubic Meters", cat: L, dec: 2, kind: "measure", short: "cu m" },
  { code: "CCM", name: "Cubic Centimeters", cat: L, dec: 2, kind: "measure", short: "cu cm" },
  { code: "LTR", name: "Litres", cat: L, dec: 2, kind: "measure", short: "litres" },
  { code: "MLT", name: "Millilitres", cat: L, dec: 0, kind: "measure", short: "ml" },
  { code: "KLR", name: "Kilolitre", cat: L, dec: 2, kind: "measure", short: "kl" },
  { code: "KGS", name: "Kilograms", cat: W, dec: 2, kind: "measure", short: "kg" },
  { code: "GMS", name: "Grams", cat: W, dec: 0, kind: "measure", short: "g" },
  { code: "TON", name: "Tonnes", cat: W, dec: 3, kind: "measure", short: "tonnes" },
  { code: "MTS", name: "Metric Ton", cat: W, dec: 3, kind: "measure", short: "metric ton" },
  { code: "QTL", name: "Quintal", cat: W, dec: 2, kind: "measure", short: "quintal" },
  { code: "BAG", name: "Bags", cat: P, dec: 0, kind: "measure", short: "bags" },
  { code: "BOX", name: "Box", cat: P, dec: 0, kind: "measure", short: "box" },
  { code: "CTN", name: "Cartons", cat: P, dec: 0, kind: "measure", short: "cartons" },
  { code: "BDL", name: "Bundles", cat: P, dec: 0, kind: "measure", short: "bundles" },
  { code: "ROL", name: "Rolls", cat: P, dec: 0, kind: "measure", short: "rolls" },
  { code: "BKL", name: "Buckles", cat: P, dec: 0, kind: "measure", short: "buckles" },
  { code: "BOU", name: "Billion of Units", cat: P, dec: 0, kind: "measure", short: "billion units" },
  { code: "BTL", name: "Bottles", cat: P, dec: 0, kind: "measure", short: "bottles" },
  { code: "BUN", name: "Bunches", cat: P, dec: 0, kind: "measure", short: "bunches" },
  { code: "CAN", name: "Cans", cat: P, dec: 0, kind: "measure", short: "cans" },
  { code: "DRM", name: "Drums", cat: P, dec: 0, kind: "measure", short: "drums" },
  { code: "PAC", name: "Packs", cat: P, dec: 0, kind: "measure", short: "packs" },
  { code: "TBS", name: "Tablets", cat: P, dec: 0, kind: "measure", short: "tablets" },
  { code: "TGM", name: "Ten Gross", cat: P, dec: 0, kind: "measure", short: "ten gross" },
  { code: "TUB", name: "Tubes", cat: P, dec: 0, kind: "measure", short: "tubes" },
  { code: "UGS", name: "US Gallons", cat: P, dec: 2, kind: "measure", short: "US gallons" },
  { code: "YDS", name: "Yards", cat: P, dec: 2, kind: "length", short: "yd" },
  { code: "BAL", name: "Bale", cat: P, dec: 0, kind: "measure", short: "bale" },
  { code: "OTH", name: "Others", cat: P, dec: 2, kind: "measure", short: "others" },
];
export const UQC_CATS = [C, L, W, P];
export const uqcOf = (unit?: string): Uqc | undefined => UQC.find(u => u.code === unit);
export const isUqc = (unit?: string) => !!uqcOf(unit);

/** How a line unit prices: legacy pc/sqft/rft plus the UQC kinds. */
export function unitKind(unit?: string): "pc" | UqcKind {
  if (unit === "pc") return "pc";
  if (unit === "sqft") return "area";
  if (unit === "rft") return "length";
  return uqcOf(unit)?.kind || "measure";
}
/** Billed sq ft -> measure in this area unit. */
export const areaMeasure = (unit: string, billSqft: number) =>
  unit === "SQM" ? billSqft / 10.7639104 : unit === "SQY" ? billSqft / 9 : billSqft;
/** Width in inches (already 3-inch rounded, as running foot always was) -> length in this unit. */
export const lengthMeasure = (unit: string, widthIn: number) =>
  unit === "MTR" ? widthIn * 0.0254 : unit === "CMS" ? widthIn * 2.54 : unit === "YDS" ? widthIn / 36 : widthIn / 12;
/** Kilograms in one of this weight unit (0 if not a weight unit). */
export const kgFactor = (unit?: string) =>
  unit === "KGS" || unit === "kg" ? 1 : unit === "GMS" ? 0.001 : unit === "TON" || unit === "MTS" ? 1000 : unit === "QTL" ? 100 : 0;

/** "Kilograms (KGS)" for UQC, friendly label for legacy units. */
export function unitLabel(unit?: string): string {
  if (unit === "pc") return "Window / piece";
  if (unit === "sqft") return "Square foot";
  if (unit === "rft") return "Running foot";
  const u = uqcOf(unit);
  return u ? u.name + " (" + u.code + ")" : String(unit || "");
}
export const unitShort = (unit?: string): string =>
  unit === "pc" ? "pcs" : unit === "sqft" ? "sq ft" : unit === "rft" ? "rft" : uqcOf(unit)?.short || String(unit || "");
/** Quantity formatted with the Excel decimal places for the unit (display only). */
export function fmtQty(unit: string | undefined, v: number): string {
  const dec = uqcOf(unit)?.dec;
  if (dec === undefined) return String(Math.round((v || 0) * 100) / 100);
  return (v || 0).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

/** All 42 UQC options grouped by Excel category. */
export const UqcOptGroups = () => <>{UQC_CATS.map(cat =>
  <optgroup key={cat} label={cat}>{UQC.filter(u => u.cat === cat).map(u =>
    <option key={u.code} value={u.code}>{u.name} ({u.code})</option>)}</optgroup>)}</>;
