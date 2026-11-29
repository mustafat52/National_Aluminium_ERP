# Setup (once per client)
1. Create a Supabase project under the client's account (region: Mumbai). Copy the Project URL and the anon key.
2. SQL editor: run `supabase/migrations/001_init.sql`, then `supabase/seed_products.sql`.
3. Open `supabase/migrations/002_owner_names.sql`, replace the four example emails with the owners' real emails, and run it. Then Authentication > Users > Add user, four times (same emails, set a password for each, tick Auto confirm). After login each owner sees: Welcome <their name>.
4. Copy `.env.local.example` to `.env.local` and paste the URL and key. On Vercel add the same two variables.
5. `npm install && npm run dev`. Sign in with an owner account.
Without the two keys the app runs in local demo mode (browser storage, no login).
## Live in the database
Products, enquiries, quotations, orders (payments and production stages), business settings, expenses, site visits, offcut stock, the costing recipe, and the automatic activity log (owner names shown).
Run in order: `001_init.sql`, `002_owner_names.sql`, `003_activity_names.sql`, then `seed_products.sql`.
## Still to build
Recipe builder screen (the 7 recipes in `app/lib/recipe.ts` are not on screen yet), server-side price re-check on save, proper relational tables for quotes/orders/payments before reports grow.
