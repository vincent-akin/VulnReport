# Deploying VulnReport

## 1. Supabase
1. Create a project. Copy the project URL, anon key and service-role key.
2. In the SQL editor (or with the Supabase CLI) run `supabase/migrations/0001` to `0009` in order.
3. Auth settings: enable email sign-in, set Site URL to your app URL, and add `<app url>/auth/callback` to the redirect allow-list. Turn on MFA (TOTP) under Authentication.
4. Make yourself a platform admin (run once in the SQL editor, using your own user id):
   `insert into platform_admins(user_id) values ('<your auth.users id>');`

## 2. Environment variables (see `.env.example`)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public.
- `SUPABASE_SERVICE_ROLE_KEY`: server only. Bypasses row-level security. Never expose it.
- `CRON_SECRET`: long random string protecting `/api/worker`.
- `NEXT_PUBLIC_SITE_URL`: the deployed URL, used in invite, reset and checkout links.
- `BILLING_PROVIDER`: `paystack` (default), `stripe` or `flutterwave`.
  - Paystack: `PAYSTACK_SECRET_KEY`; webhook URL `<app url>/api/webhooks/paystack`. Supports automatic renewals with the saved card.
  - Stripe: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`; webhook `<app url>/api/webhooks/stripe` (event `checkout.session.completed`). One payment per period.
  - Flutterwave: `FLW_SECRET_KEY`, `FLW_SECRET_HASH`; webhook `<app url>/api/webhooks/flutterwave`. One payment per period.
- `RESEND_API_KEY` and `EMAIL_FROM`: optional. Enables invite emails and billing reminder emails.
- `NVD_API_KEY`: optional, raises the CVE lookup rate limit.

## 3. Hosting
Deploy to Vercel (or any Node host). `vercel.json` schedules the worker every minute; if your plan does not allow that, call `GET /api/worker` with header `Authorization: Bearer $CRON_SECRET` from any scheduler.

## 4. Before going live
- Run `npm test` and `npm run test:db` (needs a local Postgres).
- Run through sign-up, import, process, match, validate, report, invite and checkout on a staging project with Paystack test keys.
- Review plan prices and limits in `/admin/plans`. Seeded values are placeholders.
- Set up database backups and decide log retention.
