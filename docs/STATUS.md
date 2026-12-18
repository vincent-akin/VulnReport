# Build status against the PRD

## Verified here
- TypeScript check and production build pass (31 routes).
- 36 unit tests pass (`npm test`): parsers, CPE conversion, status rules, billing dates, webhook signatures, analytics, all report formats and templates, branding.
- 62 database tests pass on a real PostgreSQL 16 (`npm run test:db`, needs a local Postgres): tenant isolation, roles, invitations, last-owner protection, atomic quotas, daily and monthly usage limits, per-organization job concurrency, entitlements and overrides, coupons, support grants, locked-down service-only functions.

## Not verified here (needs your accounts)
Hosted Supabase (Auth emails, Storage, MFA), Paystack / Stripe / Flutterwave checkout and webhooks, live NVD lookups, Resend email, and the browser UI end to end. Run a staging pass with test keys before launch.

## Design decisions and known limits
- Individual (learner) subscriptions use a personal single-member organization, so there is one subscription model. The `user_id` column on subscriptions is unused.
- Automatic renewal works with Paystack (saved card). Stripe and Flutterwave take one payment per period; the app shows renewal banners and sends reminder emails.
- Plans change immediately on purchase with no proration. Prices and limits are placeholders: edit them in /admin/plans.
- Coupon max-redemptions is checked when the checkout starts and counted when payment succeeds, so simultaneous checkouts could slightly exceed it.
- Retention deletes old generated reports and raw scan files. Findings, evidence and audit logs are kept.
- Report branding covers brand name, accent colour and footer. No logo image.
- Support access shows finding titles, severities and statuses only, and every view is audit-logged.
- Daily limits reset at 00:00 UTC.
- Keyword CVE matches are lower confidence than CPE matches and are labelled as such. All matches start as candidates.
- No browser end-to-end tests yet.
