# Picnic Board

A Jira-style, mobile-friendly web app for organizing annual picnics—featuring a 5-stage collection pipeline, dual-mode expenditure tracking (`Per-Person` and `Aggregated`) in INR (`₹`), carry-forward balances from prior years, automatic annual member migration, a 1-tap Final Paid List, and Supabase persistence ready for free static hosting on **Cloudflare Pages** or **GitHub Pages**.

## Features

- **Annual Edition ("Sheet") Generator**: Generate a new sheet every year, automatically migrate all members from a previous year (with optional exclusions), and carry forward closing surplus/deficit balances.
- **Collection Board & List**: `Informed → Tentative → Confirmed → Paid → Cancelled` pipeline with drag-and-drop Kanban on desktop, segmented stage pills on mobile, bulk paste, detail drawer, and 1-tap person deletion.
- **Editable Uniform Fee (`₹`)**: Single uniform per-head fee (no pricing tiers), editable anytime with optional sync for existing paid records.
- **Final Paid List**: Instant numbered roster of only `Paid` participants with seat/phone toggles and one-click Copy Names for WhatsApp or gate check-in.
- **Expenditure Sheet**: Supports both **Per-Person** (`₹/head × auto-synced or custom headcount`) and **Aggregated** (lump-sum shared costs) with live `Total Available Pool = Collected + Carry Forward` reconciliation.
- **Summary & Settlement**: Collection funnel, per-head settlement buffer/deficit check, and out-of-pocket reimbursement breakdown (`paid_by`).

## Local Development

```bash
npm install
npm run dev
```

Without `.env` configured, the app runs in **Local Mode** (persisting to `localStorage` with sample 2025 & 2026 data and JSON/CSV export/import).

## Connecting Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
3. If upgrading an existing database, also run [`supabase/migrations/003_add_participant_veg.sql`](./supabase/migrations/003_add_participant_veg.sql), [`supabase/migrations/004_add_expense_advance_paid.sql`](./supabase/migrations/004_add_expense_advance_paid.sql), [`supabase/migrations/005_add_food_preference.sql`](./supabase/migrations/005_add_food_preference.sql), and [`supabase/migrations/006_add_expense_meal_breakdown.sql`](./supabase/migrations/006_add_expense_meal_breakdown.sql).
4. Since sign-in is currently disabled, also run [`supabase/migrations/002_disable_auth_open_access.sql`](./supabase/migrations/002_disable_auth_open_access.sql) so the frontend can read and edit directly without login.
4. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Click **+ Create First Year Sheet** to start your first annual sheet.

## Free Static Hosting

### Cloudflare Pages
- Connect your repository in Cloudflare Pages.
- Build command: `npm run build`
- Build output directory: `dist`
- Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

### GitHub Pages
- Add repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Enable **GitHub Pages → Source: GitHub Actions**.
- Push to `main` to deploy automatically using [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).
