# National Glass & Aluminium: business system

## Three firms (National / Johar Traders / Raj Enterprise)
The same four owners log in once, then pick which firm to work in. Inside each firm the
system, products, rates, cost calculators and recipes are identical and shared. Only the
books are separate: enquiries, site visits, quotations, orders, collections, vendor bills,
expenses, dashboard, reports and reminders show only the selected firm's records, and each
firm has its own letterhead, GSTIN, bank details and quotation numbering (Settings edits
only the selected firm; the profit margin stays shared). Records saved before this module
have no firm stamp and belong to National. **No SQL migration is needed** — firm profiles
live in the existing `settings` table (`company`, `company_johar`, `company_raj`) and the
firm stamp lives inside each record's JSON. See `app/lib/firm.tsx`.

## Run it now (demo mode, no database needed)
1. `npm install`
2. `npm run dev`
3. Open http://localhost:3000 and pick a name on the sign-in screen.

## Connect the real database
Follow SETUP.md. SQL files to run in the Supabase SQL editor, in this order:
1. supabase/migrations/001_init.sql
2. supabase/migrations/002_owner_names.sql  (replace the four example emails first)
3. supabase/migrations/003_activity_names.sql
4. supabase/seed_products.sql

## Cost calculator models (aluminium sliding windows)

Products with a cost model get their selling rate from the **Costing** screen instead of a typed rate.

- `app/lib/costmodel.ts` – the engine and the three models copied from the client's Excel files (Aluminium 2 track, 2 track with grill / Y channel / toughened glass, 3 track).
  A cost line is `quantity formula × rate`; formulas use `H`, `W` (feet), `A` (= H×W) and profile weight names.
- `app/CostModels.tsx` – the Costing screen for these models: edit rates and formulas, see the rate chart, compare with the client's own chart.
- Linking a product to its model(s): `PRODUCT_MODELS` in `costmodel.ts` (product id → model ids; the first is the default, the rest are variants).
- Products page, Rate sheet, quotations and site visits all read the rate from the model. A quotation line recalculates its rate from the exact (3-inch rounded) size; "Special rate" still overrides it.
- **uPVC 82 series** (product "2.5 track UPVC 80 series sliding windows") is also a cost model, but it is *built from the uPVC 82 costing screen's own rates and cutting rules* (the `recipe` settings document), so there is a single place to edit them. Selling price = cost + the profit margin in Settings. Profiles are costed by weight (no whole-bar rounding).
- Edited rates are saved in the `settings` table (key `costmodels`); no database change is needed.
- Models are written to reproduce the client's sheets exactly, including the points flagged ⚠ on the Costing screen (fabrication added twice in the selling price, headings that disagree with formulas, the shutter-weight formula). Correct them there once he confirms.

To add the next product: add a model in `DEFAULT_MODELS`, then map the product id in `PRODUCT_MODELS`.
