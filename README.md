# Fahim Finance Manager

A responsive personal finance manager. The application source is stored in GitHub; private financial records belong in a secured Supabase PostgreSQL database, **not in Git commits**.

## Architecture migration
- GitHub: source code, SQL migrations, version history.
- Supabase: PostgreSQL data store and user authentication.
- Row Level Security (RLS): each signed-in user can access only their own rows.
- Base currency: AED; manual exchange rates support AED, BDT, USD, EUR and other currencies.
- Interface target: responsive mobile and desktop, dark purple theme.

## Supabase setup (one-time owner action)
1. Create a Supabase account and a new project on the Free plan: https://supabase.com/dashboard
2. Choose a strong database password and keep it private.
3. Open SQL Editor in the new project.
4. Run the SQL in `supabase/schema.sql`.
5. Open Project Settings → API (or Connect/API keys) and copy the Project URL and publishable/anon key.
6. Share **only** the Project URL and publishable/anon key in this chat for app configuration. Never share the database password, secret key, or service_role key.

Free plan currently includes 500 MB database storage; free projects may pause after one week of inactivity. Review current limits before relying on it for important records: https://supabase.com/pricing

## Important
- GitHub is not a secure database for personal financial records. Do not commit bank balances, transaction history, passwords, access tokens, or private keys.
- The previous Google Apps Script + Sheets version is retained temporarily while the Supabase migration is prepared. Do not enter real financial data into the old version.
- Before launch, test authentication, RLS isolation, CRUD, transfers, reports, backup/restore and mobile layout using sample data.
- Keep independent backups. Supabase Free does not include automatic database backups.

## Repository
- `Code.gs`, `Index.html`: previous Apps Script prototype (not the new Supabase app).
- `supabase/schema.sql`: secured database schema for the Supabase version.
