# National Glass & Aluminium: business system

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
