# VulnReport

Vulnerability assessment workspace: import Nmap scans, build an asset inventory, match CVEs (CPE or keyword), validate findings, attach evidence, retest, and generate branded reports (PDF, DOCX, XLSX, PPTX, CSV, HTML). Multi-user organizations, plans with enforced quotas, billing (Paystack, Stripe, Flutterwave), analytics, a platform admin console and audited support access.

Stack: Next.js 15, Supabase (Auth, Postgres with row-level security, Storage).

- Setup and hosting: `docs/DEPLOYMENT.md`
- What is verified and known limits: `docs/STATUS.md`
- Full spec: `docs/PRD.md`
- Tests: `npm test` (unit), `npm run test:db` (migrations and security rules on a local Postgres)
- Migrations: `supabase/migrations/0001` to `0009`
