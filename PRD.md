# VulnReport

## Product Requirements Document (PRD) & Technical Architecture (TAD)

**Document version:** 1.0.0  
**Date:** December 9, 2026  
**Product type:** Cybersecurity SaaS  
**Primary audience:** Students, junior penetration testers, independent security consultants, and professional security teams  
**Initial deployment:** Web application  
**Future deployment options:** Desktop application and self-hosted enterprise edition

---

# PART I — PRODUCT REQUIREMENTS DOCUMENT

## 1. Executive Summary

VulnReport is a vulnerability analysis, management, and professional security-reporting platform that transforms existing vulnerability scan results into structured, actionable security assessments.

Security professionals frequently collect scan results from tools such as Nmap and other vulnerability scanners but must manually organize assets, investigate vulnerabilities, verify findings, calculate risk, document evidence, track remediation, and produce professional reports.

VulnReport consolidates this workflow into one application.

Users will import scan files, organize assessment targets, review discovered services, investigate candidate vulnerabilities, validate findings, attach evidence, prioritize remediation, track retests, and generate reports suitable for clients, employers, educational assignments, and internal security teams.

The product will support individual users and multi-user organizations, with a configurable subscription system and centrally managed feature entitlements.

### 1.1 Product vision

Become a practical, accessible platform that helps security practitioners move from raw scan output to defensible vulnerability findings and professional reports.

### 1.2 Product mission

Reduce the time and effort required to interpret scan results, manage vulnerability findings, document evidence, and communicate security risks.

### 1.3 Core value proposition

**Import scan results. Understand the risks. Validate findings. Document remediation. Deliver professional reports.**

### 1.4 Product boundaries

VulnReport's initial version is an analysis and reporting platform.

It will:

- Import scan files produced by external security tools.
- Normalize discovered hosts, services, ports, and findings.
- Enrich candidate vulnerabilities with external intelligence.
- Help users assess and prioritize risk.
- Support manual validation and evidence collection.
- Track remediation and retesting.
- Generate professional reports.
- Provide subscription, organization, and administration features.

It will not initially:

- Execute port scans or vulnerability scans against targets.
- Exploit vulnerabilities.
- Run arbitrary shell commands on user systems.
- Automatically declare every software-version match a confirmed vulnerability.
- Replace a full penetration-testing framework.
- Guarantee that a target is secure because no findings were imported.

These boundaries keep the initial product manageable and reduce operational and security risks.

---

## 2. Target Users

### 2.1 Student or learner

A cybersecurity student needs to analyze lab scan results, understand vulnerabilities, document evidence, and produce a professional report for an assignment or portfolio.

Needs:

- Affordable access.
- Simple scan imports.
- Explanations of technical findings.
- Guided remediation recommendations.
- Professional PDF reports.
- A history of completed assessments.

### 2.2 Junior penetration tester

A junior practitioner needs a structured workflow for reviewing scanner output, validating candidate findings, and preparing client deliverables.

Needs:

- Asset and service inventories.
- Finding validation.
- CVE and CVSS information.
- Evidence management.
- Remediation tracking.
- Multiple report formats.

### 2.3 Independent security consultant

A consultant handles multiple assessments and clients and needs consistent reporting and a professional presentation.

Needs:

- Separate client workspaces.
- Reusable report templates.
- Custom branding where permitted by the subscription.
- Assessment comparisons.
- Client-ready reports.
- Reliable exports and historical records.

### 2.4 Security team or organization

A team needs collaboration, role-based permissions, consistent assessment processes, and administrative oversight.

Needs:

- Organization workspaces.
- Invitations and membership management.
- Shared assessments.
- Audit logs.
- Team reporting.
- Subscription and usage administration.

### 2.5 Platform super administrator

The platform operator needs to manage the SaaS product itself.

Needs:

- User and organization administration.
- Subscription plans and pricing.
- Feature entitlements and usage limits.
- Payment monitoring.
- Abuse and security monitoring.
- Support tools and platform audit logs.

---

## 3. Product Goals and Success Metrics

### 3.1 Primary goals

1. Turn supported scan files into normalized assessment data.
2. Help users distinguish candidate vulnerabilities from validated findings.
3. Provide a complete finding lifecycle from discovery through retesting.
4. Produce consistent, professional security reports.
5. Support individual and organizational subscriptions.
6. Enforce plan limits and permissions on the server.
7. Maintain strict isolation between customers and organizations.
8. Create a technical foundation that supports future desktop and self-hosted deployments.

### 3.2 Initial success metrics

The following are proposed targets, not measured results.

| Metric                                     | Initial target                                            |
| ------------------------------------------ | --------------------------------------------------------- |
| Successful import of valid supported files | At least 98%                                              |
| Successful generation of valid reports     | At least 99%                                              |
| Unauthorized cross-tenant data access      | Zero                                                      |
| API and authorization test coverage        | All critical authorization paths tested                   |
| Import-to-results experience               | Clear progress and actionable errors                      |
| Report generation                          | Background processing for jobs that exceed request limits |
| User retention                             | Track 30-day active-user retention                        |
| Conversion                                 | Track free-to-paid conversion                             |
| Reliability                                | Track API availability, job failures, and recovery        |

Performance targets must be validated using representative datasets and the chosen deployment environment before being treated as service-level commitments.

---

## 4. Product Scope

### 4.1 Initial release: MVP

The first usable release must include:

- Public landing page.
- Registration, login, and account recovery.
- User dashboard.
- Assessment creation and management.
- Nmap XML import.
- Asset, host, port, and service inventories.
- Finding creation and editing.
- Candidate CVE enrichment.
- Risk prioritization.
- Evidence attachments.
- Remediation tracking.
- PDF reporting.
- Free and paid plan enforcement.
- Billing integration.
- User settings.
- Super-admin console.
- Audit logging.
- Basic operational monitoring.

### 4.2 Full product scope

The complete planned product adds:

- Multiple scanner import adapters.
- Assessment comparisons.
- Finding deduplication and history.
- Retesting and remediation verification.
- Advanced report templates.
- DOCX, XLSX, PPTX, CSV, and HTML exports.
- Team workspaces and invitations.
- Organization branding.
- Advanced analytics.
- Notifications.
- Usage analytics.
- Promotions and configurable subscription plans.
- Desktop packaging.
- Optional self-hosted enterprise deployment.

### 4.3 Out of scope for the initial release

- Active scanning.
- Automated exploitation.
- Autonomous penetration testing.
- A built-in virtual machine or Kali Linux distribution.
- A full endpoint detection and response platform.
- A proprietary vulnerability database replacing established intelligence sources.
- Offline desktop functionality requiring extensive synchronization.
- Native mobile applications.

---

## 5. Functional Requirements

Priority definitions:

- **P0:** Required for the initial usable release.
- **P1:** Required for the expanded commercial product.
- **P2:** Future enhancement.

### 5.1 Public website and onboarding

**P0**

The public website must provide:

- Product overview.
- Feature descriptions.
- Pricing.
- Report examples using synthetic data.
- Documentation.
- Contact and support information.
- Privacy policy, terms of service, and acceptable-use policy.
- Registration and login entry points.

New users must be able to register, verify their email where configured, accept applicable terms, and access their workspace.

The application must support account recovery and secure session termination.

### 5.2 Dashboard

**P0**

The dashboard must summarize:

- Total assessments.
- Assets discovered.
- Imported scans.
- Findings by severity.
- Findings by status.
- Overdue remediation items.
- Recent activity.
- Recent reports.
- Current subscription and usage.

All displayed statistics must respect the current user's permissions and organization context.

### 5.3 Assessment management

**P0**

Users must be able to:

- Create an assessment.
- Name and describe it.
- Associate it with a client or organization.
- Record authorized scope information.
- Set assessment dates and status.
- Upload scan files.
- View imported assets and findings.
- Assign findings to team members where permitted.
- Archive or close an assessment.

Each assessment should maintain a record of its scope, data sources, imports, and relevant timestamps.

Assessment scope is documentation; it does not authorize VulnReport to scan a target.

### 5.4 Scan import engine

**P0**

The first supported import format is Nmap XML.

The importer must:

1. Validate file type and size.
2. Parse XML safely.
3. Reject malformed or unsupported structures with actionable errors.
4. Normalize hosts, IP addresses, hostnames, ports, protocols, service names, versions, and scan timestamps where available.
5. Record import metadata and processing status.
6. Associate imported records with the correct organization and assessment.
7. Identify duplicate records.
8. Report partial import errors without silently losing data.
9. Preserve source provenance for important imported fields.
10. Produce a summary of the import.

Import statuses:

- Uploaded.
- Queued.
- Processing.
- Completed.
- Completed with warnings.
- Failed.
- Cancelled, where cancellation is supported.

The system must not trust XML content, embedded filenames, hostnames, or service banners as executable instructions.

**P1**

Additional scanner adapters may support formats from established vulnerability scanners, subject to licensing, format availability, and validation.

Each adapter must implement a common interface so that the rest of the application is independent of the source scanner.

### 5.5 Asset and service inventory

**P0**

The platform must maintain normalized records for:

- Hosts and IP addresses.
- Hostnames.
- Ports and protocols.
- Detected services.
- Software and version information.
- Operating-system guesses where supplied by the source.
- Source scans and observation dates.

Users must be able to search, filter, and sort inventory data.

The system must distinguish between a newly observed service, a previously observed service, and a service not observed in a later scan. Absence from a scan is not sufficient proof that a service has been removed.

### 5.6 Vulnerability intelligence engine

**P0**

The engine must enrich candidate vulnerabilities using reputable external sources, initially the National Vulnerability Database (NVD).

Where available, records may include:

- CVE identifier.
- Description.
- CVSS version and score.
- CVSS vector.
- Severity.
- Publication and modification dates.
- Reference URLs.
- Known-exploitation status from a trusted feed such as CISA KEV.
- Data source and last synchronization time.

The engine must:

- Cache external intelligence.
- Respect external API limits.
- Retry transient failures safely.
- Track enrichment status.
- Preserve the source of imported or enriched information.
- Distinguish unavailable intelligence from a negative match.

A product-version match is only a candidate match. VulnReport must not label a vulnerability confirmed solely because the version appears in a CVE record.

Users must be able to validate, reject, or mark a candidate as requiring further investigation.

### 5.7 Findings management

**P0**

Each finding must support:

- Title.
- Description.
- Affected asset and service.
- Source scan or discovery method.
- Candidate CVEs, where relevant.
- Severity.
- Original CVSS score, version, and vector where available.
- Contextual risk score.
- Evidence.
- Validation status.
- Remediation recommendation.
- References.
- Owner or assignee.
- Status.
- Created and updated timestamps.

Suggested validation states:

- Candidate.
- Needs review.
- Confirmed.
- False positive.
- Accepted risk.

Suggested lifecycle states:

- Open.
- In progress.
- Remediated.
- Retest required.
- Closed.

Validation state and lifecycle state must be separate. For example, a confirmed finding can be open or remediated.

The platform must preserve meaningful history when severity, validation, ownership, or status changes.

### 5.8 Risk scoring engine

**P0**

The risk engine must distinguish:

1. Source-provided severity.
2. CVSS-based severity.
3. VulnReport's contextual risk prioritization.

The contextual score may consider:

- CVSS base score.
- Known exploitation.
- Asset criticality.
- Exposure information available from the imported evidence.
- Business impact.
- Finding validation status.
- Environmental context entered by the user.

The engine must document its methodology and explain why findings are prioritized.

It must not present a proprietary contextual score as an official CVSS score.

Missing data must be handled explicitly. The engine must not fabricate confidence or silently assign a high-confidence result when the evidence is insufficient.

### 5.9 Evidence management

**P0**

Users must be able to attach evidence to findings, including:

- Screenshots.
- Text notes.
- Relevant excerpts.
- Supporting files.
- References and URLs.

Evidence must support timestamps, descriptions, authorship, and links to the relevant finding.

Evidence files must be stored privately. Access must be authorized on every retrieval or download.

The application must not render untrusted uploaded HTML or execute uploaded content.

### 5.10 Remediation and retesting

**P0**

Users must be able to:

- Record remediation recommendations.
- Assign remediation owners.
- Set due dates.
- Update remediation status.
- Record implementation notes.
- Schedule or request a retest.
- Attach retest evidence.
- Record whether the finding persists, is resolved, or cannot be verified.

A finding must not automatically be marked remediated simply because a newer scan does not contain it.

**P1**

Add remediation dashboards, overdue notifications, and assessment comparisons.

### 5.11 Reporting engine

**P0**

Generate PDF reports containing:

- Cover page.
- Assessment metadata.
- Scope and limitations.
- Executive summary.
- Methodology.
- Risk distribution.
- Prioritized findings.
- Technical details.
- Evidence references.
- Remediation recommendations.
- Conclusion.
- Report generation date.

Reports must accurately describe the source data and distinguish confirmed findings from unverified candidates.

**P1**

Additional formats:

- DOCX for editable narrative reports.
- XLSX for structured findings and asset exports.
- PPTX for management presentations.
- CSV for data interchange.
- HTML for browser-based reports.

Report templates must be versioned. A generated report should retain its source snapshot and template version so that later edits to a template do not silently change an existing report.

Report generation must run in a background job when it may exceed the web request's execution limits.

### 5.12 Search, analytics, and comparison

**P1**

Provide filters for:

- Assessment.
- Asset.
- Severity.
- Validation status.
- Lifecycle status.
- CVE.
- Assignee.
- Date range.
- Remediation status.

Analytics may include:

- Findings by severity.
- Open versus resolved findings.
- Risk distribution by assessment.
- Repeated findings across imports.
- Remediation progress.
- Time to remediation.
- Assessment-to-assessment changes.

Comparison logic must account for asset identity, observation timestamps, and scan coverage. It must not infer remediation from missing observations alone.

### 5.13 Team workspaces

**P1**

Organizations must be able to:

- Create a workspace.
- Invite members.
- Assign roles.
- Manage membership.
- Share assessments.
- Assign findings.
- Review team activity.

Initial roles:

- Organization owner.
- Organization administrator.
- Security analyst.
- Read-only reviewer.

Permissions must be enforced server-side and must not depend on hiding interface elements.

### 5.14 Authentication and account security

**P0**

Use Supabase Auth for authentication, subject to the selected deployment and security configuration.

Required capabilities:

- Email-based registration.
- Login and logout.
- Email verification.
- Password recovery where applicable.
- Session management.
- Organization membership checks.
- Role-based access control.
- Rate limiting on sensitive endpoints.

Additional authentication options may be introduced later.

Authentication proves a user's identity; authorization determines which resources that user may access. Both must be checked.

### 5.15 Subscription and entitlement management

**P0**

The platform must support configurable subscription tiers.

Proposed tiers:

**Free**

- Limited assessments and imports.
- Basic finding management.
- Limited history.
- Basic PDF reporting.
- Individual workspace.

**Student / Learner Pro**

- Higher quotas.
- More assessment history.
- Expanded reporting.
- Enhanced vulnerability enrichment.
- Portfolio-friendly exports as configured.

**Professional**

- Higher limits.
- Advanced report formats.
- Custom report branding.
- Advanced analytics.
- Expanded storage and history.

**Team / Business**

- Multiple members.
- Shared workspaces.
- Team permissions.
- Organization-level reporting.
- Audit history and higher quotas.
- Additional administrative controls.

These tiers and their exact entitlements are initial proposals. All prices and numerical limits must be configurable by authorized administrators.

Entitlements may include:

- Imports per billing period.
- Import size.
- Assets per assessment.
- Findings or analysis operations.
- Historical retention.
- Reports per period.
- Export formats.
- Team members.
- Storage usage.
- Branding.
- Advanced analytics.

The backend must enforce entitlements. Frontend restrictions are only a user-experience aid.

The system must distinguish daily quotas, monthly quotas, concurrent-job limits, storage limits, and billing-period limits.

Usage must be recorded consistently, with defined rules for when a quota is consumed, released, or refunded after a failed operation.

### 5.16 Payments and billing

**P0**

Integrate a payment provider appropriate to the target market and merchant eligibility.

Evaluate Paystack, Flutterwave, and Stripe based on supported countries, currencies, merchant eligibility, settlement, recurring billing, and fees.

The billing system must support:

- Plan selection.
- Checkout.
- Payment confirmation.
- Subscription activation.
- Renewal and expiry.
- Failed-payment handling.
- Cancellation.
- Payment history.
- Provider webhook processing.

Never activate a paid subscription solely because the browser redirects to a success page.

Verify provider notifications using the provider's prescribed signature-verification mechanism. Process webhooks idempotently and store event identifiers to prevent duplicate actions.

### 5.17 Super-admin console

**P0**

The super-admin console must support:

- User administration.
- Organization administration.
- Account status management.
- Plan creation and modification.
- Price management.
- Feature entitlement management.
- Usage-limit management.
- Subscription and payment monitoring.
- Promotions and coupons, where supported.
- Platform announcements.
- Audit-log review.
- Import and report job monitoring.
- Operational configuration.
- Support actions.

Sensitive actions must require appropriate authorization, audit logging, and confirmation.

Platform administrators must not be able to access customer evidence or reports merely because they can access the admin interface. Any exceptional support access must be explicitly authorized, limited, and audited.

Price changes should create versioned records. Existing subscriptions must follow a defined migration policy rather than changing unpredictably when an administrator edits a plan.

---

## 6. Non-Functional Requirements

### 6.1 Security

- Enforce server-side authorization on every protected operation.
- Isolate organizations and their resources.
- Validate all inputs.
- Apply request-size and file-size limits.
- Use safe XML parsing.
- Keep service-role keys and payment secrets server-side.
- Use private storage for scans and evidence.
- Restrict report generation and download access.
- Apply rate limits to authentication and expensive operations.
- Log security-sensitive actions.
- Maintain dependency updates and vulnerability monitoring.
- Implement backups and recovery procedures.

### 6.2 Privacy

- Collect only necessary user data.
- Explain how scan files, evidence, and reports are stored and processed.
- Define retention and deletion policies.
- Provide account and organization data export or deletion processes as applicable.
- Avoid exposing customer scan contents in application logs.
- Document any external services that receive data for enrichment.

### 6.3 Reliability

- Retry transient job failures with bounded exponential backoff.
- Prevent duplicate job execution from creating duplicate findings or reports.
- Track job state and failure reasons.
- Support recovery from interrupted processing.
- Monitor database, storage, queue, and provider failures.

### 6.4 Performance

- Paginate large tables.
- Index common search and filtering fields.
- Move intensive processing into workers.
- Avoid repeatedly calling external intelligence APIs for identical records.
- Cache data when appropriate.
- Measure import and report-generation performance using representative workloads.

### 6.5 Accessibility and usability

- Responsive interface.
- Keyboard-accessible navigation.
- Clear form validation.
- Readable charts and tables.
- Explicit loading, empty, error, and success states.
- Clear explanation of quota exhaustion and required plan upgrades.

### 6.6 Maintainability

- Modular code structure.
- Shared validation schemas.
- Centralized authorization utilities.
- Database migrations for schema changes.
- Automated testing.
- Consistent API error formats.
- Environment-specific configuration.
- Version-controlled report templates and entitlement definitions.

---

# PART II — TECHNICAL ARCHITECTURE

## 7. Technology Stack

### 7.1 Core stack

| Layer                  | Technology                                                  |
| ---------------------- | ----------------------------------------------------------- |
| Frontend               | Next.js App Router + TypeScript                             |
| UI                     | Tailwind CSS + shadcn/ui                                    |
| Charts                 | Recharts                                                    |
| Database               | Supabase PostgreSQL                                         |
| Authentication         | Supabase Auth                                               |
| Database access        | Supabase client and/or a typed PostgreSQL data-access layer |
| Input validation       | Zod                                                         |
| Background jobs        | Redis + BullMQ                                              |
| Worker runtime         | Node.js + TypeScript                                        |
| File storage           | Supabase Storage or private S3-compatible object storage    |
| PDF reports            | Playwright/Chromium or a suitable PDF library               |
| DOCX reports           | `docx`                                                      |
| XLSX reports           | ExcelJS                                                     |
| PPTX reports           | PptxGenJS                                                   |
| CSV reports            | `csv-stringify`                                             |
| API documentation      | OpenAPI                                                     |
| Unit/integration tests | Vitest + suitable integration tooling                       |
| End-to-end tests       | Playwright                                                  |
| Local development      | Docker Compose                                              |
| Error monitoring       | A suitable application monitoring service                   |
| CI/CD                  | GitHub Actions or equivalent                                |

Use a consistent supported Node.js LTS release across local development, the application, and workers.

### 7.2 Why PostgreSQL rather than MongoDB?

VulnReport contains many relationships:

- Organizations and memberships.
- Assessments and assets.
- Scans and discovered services.
- Findings and evidence.
- Findings and remediation history.
- Users and subscriptions.
- Plans and entitlements.
- Reports and their source snapshots.

PostgreSQL provides relational integrity, transactions, constraints, indexing, and JSONB for flexible scanner-specific metadata.

The application can store normalized data relationally while preserving source-specific information in JSONB fields where appropriate.

Supabase adds integrated authentication, object storage, database management, and row-level security.

### 7.3 Avoid unnecessary infrastructure

Do not introduce Kubernetes, microservices, or multiple backend frameworks at the beginning.

Start with:

1. One Next.js application.
2. One PostgreSQL database.
3. Private file storage.
4. One Redis-backed worker service when background processing is required.

The worker is not a second public API. It performs queued tasks such as imports, enrichment, and report generation.

---

## 8. High-Level System Architecture

```text
                         USERS
                           |
                           v
                  Next.js Web Application
                  /          |           \
                 /           |            \
            UI Pages     Route Handlers   Admin UI
                              |
                              v
                       Application Modules
                              |
            +-----------------+------------------+
            |                 |                  |
            v                 v                  v
      Authorization     Domain Services     Entitlements
            |                 |                  |
            +-----------------+------------------+
                              |
                              v
                    PostgreSQL / Supabase
                              |
             +----------------+----------------+
             |                |                |
             v                v                v
        Auth service      Private storage   Audit events

Next.js server
      |
      +---- Enqueue jobs ----> Redis / BullMQ
                                   |
                                   v
                            Worker process
                             /     |      \
                            v      v       v
                         Imports  CVE    Reports
                                  feeds
                                   |
                                   v
                             PostgreSQL
```

The web application handles user interactions and ordinary API requests.

The worker handles long-running or resource-intensive operations. It should use the same domain modules where practical, without duplicating business rules.

---

## 9. Application Architecture

Use a modular monolith.

A modular monolith means the product is deployed as a small number of cooperating processes, but its business logic is organized into well-defined modules rather than a single collection of tightly coupled files.

### 9.1 Architectural rules

1. Route handlers translate HTTP requests into application operations.
2. Services contain business rules.
3. Repositories or data-access modules handle database operations.
4. Validation schemas define acceptable inputs.
5. Authorization is performed before sensitive data is read or changed.
6. Background workers call the same application services used by the web application.
7. Modules communicate through explicit interfaces.
8. External providers are accessed through adapters.
9. Database and provider credentials are never exposed to the browser.
10. Critical workflows use transactions or idempotent processing where appropriate.

### 9.2 Module responsibilities

**Auth**

Identity integration, session-related helpers, authentication callbacks, and account security.

**Users**

Profiles, preferences, account status, and personal settings.

**Organizations**

Workspace creation, membership, invitations, and roles.

**Assessments**

Assessment metadata, scope records, lifecycle, and ownership.

**Scan imports**

File validation, job creation, parser adapters, normalization, deduplication, and import results.

**Assets**

Hosts, addresses, services, ports, software observations, and inventory history.

**Vulnerability intelligence**

CVE synchronization, source adapters, caching, candidate matching, and enrichment history.

**Findings**

Finding records, validation, severity, workflow state, comments, and history.

**Risk scoring**

Versioned scoring methodology, prioritization factors, score explanations, and recalculation.

**Evidence**

Private file metadata, authorization, retention, and evidence associations.

**Remediation**

Tasks, due dates, ownership, retest records, and status transitions.

**Reports**

Report templates, snapshots, queued generation, export adapters, and downloads.

**Billing**

Plans, prices, subscriptions, payments, webhook processing, and invoices or receipts as supported by the payment provider.

**Entitlements**

Feature flags, plan limits, usage accounting, overrides, and quota enforcement.

**Administration**

Platform-level permissions, user and plan management, operational controls, and audited support actions.

**Notifications**

In-app notifications and optional email delivery.

---

## 10. Suggested Repository Structure

```text
vulnreport/
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/
│   │   │   ├── assessments/
│   │   │   ├── assets/
│   │   │   ├── findings/
│   │   │   ├── reports/
│   │   │   ├── remediation/
│   │   │   ├── team/
│   │   │   ├── billing/
│   │   │   └── settings/
│   │   ├── admin/
│   │   └── api/
│   │       └── v1/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── forms/
│   │   ├── charts/
│   │   └── tables/
│   ├── modules/
│   │   ├── users/
│   │   ├── organizations/
│   │   ├── assessments/
│   │   ├── scan-imports/
│   │   ├── assets/
│   │   ├── vulnerability-intelligence/
│   │   ├── findings/
│   │   ├── risk-scoring/
│   │   ├── evidence/
│   │   ├── remediation/
│   │   ├── reports/
│   │   ├── subscriptions/
│   │   ├── entitlements/
│   │   ├── notifications/
│   │   └── admin/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── env/
│   │   ├── validation/
│   │   ├── security/
│   │   ├── errors/
│   │   └── observability/
│   └── server/
│       ├── authorization/
│       ├── database/
│       ├── jobs/
│       └── providers/
├── workers/
│   ├── src/
│   │   ├── index.ts
│   │   ├── queues/
│   │   ├── processors/
│   │   └── providers/
│   └── Dockerfile
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── tests/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── authorization/
│   └── e2e/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── SECURITY.md
│   └── DEPLOYMENT.md
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── package.json
└── README.md
```

Keep server-only code in clearly marked server modules. Never import database administration credentials or payment secrets into client components.

---

## 11. Database Design

Use PostgreSQL as the system of record. Supabase Auth manages identities; application tables reference the corresponding authenticated user IDs.

Use UUID primary keys, timestamps, foreign keys, constraints, and appropriate indexes.

### 11.1 Identity and organizations

**`profiles`**

- `id` — references the authentication user.
- `display_name`.
- `avatar_path`.
- `preferences`.
- `created_at`.
- `updated_at`.

**`organizations`**

- `id`.
- `name`.
- `slug`.
- `status`.
- `created_by`.
- `created_at`.
- `updated_at`.

**`organization_memberships`**

- `id`.
- `organization_id`.
- `user_id`.
- `role`.
- `status`.
- `joined_at`.

Enforce uniqueness for each organization/user membership pair.

**`invitations`**

- `id`.
- `organization_id`.
- `email`.
- `role`.
- `token_hash`.
- `expires_at`.
- `accepted_at`.
- `invited_by`.

Invitation tokens must be high entropy, stored as hashes where appropriate, and expire.

### 11.2 Assessments and imports

**`assessments`**

- `id`.
- `organization_id`.
- `name`.
- `description`.
- `status`.
- `scope_description`.
- `started_at`.
- `completed_at`.
- `created_by`.
- `created_at`.
- `updated_at`.

**`scan_imports`**

- `id`.
- `organization_id`.
- `assessment_id`.
- `source_type`.
- `original_filename`.
- `storage_path`.
- `file_size_bytes`.
- `checksum`.
- `status`.
- `parser_version`.
- `job_id`.
- `warnings`.
- `created_by`.
- `created_at`.
- `completed_at`.

Store files privately. Keep a checksum for integrity and duplicate detection, but do not assume identical files always represent the same assessment event.

### 11.3 Asset inventory

**`assets`**

- `id`.
- `organization_id`.
- `asset_type`.
- `primary_identifier`.
- `display_name`.
- `criticality`.
- `created_at`.
- `updated_at`.

**`asset_identifiers`**

- `id`.
- `organization_id`.
- `asset_id`.
- `identifier_type`.
- `identifier_value`.
- `first_observed_at`.
- `last_observed_at`.

**`services`**

- `id`.
- `organization_id`.
- `asset_id`.
- `port`.
- `protocol`.
- `service_name`.
- `product_name`.
- `version`.
- `state`.
- `source_metadata` — JSONB.
- `first_observed_at`.
- `last_observed_at`.

The identity model must account for shared IP addresses, changing addresses, virtual hosts, and ambiguous asset matches. Do not automatically merge two assets merely because their IP addresses match.

### 11.4 Vulnerability intelligence

**`vulnerability_references`**

- `id`.
- `source`.
- `external_id`.
- `description`.
- `published_at`.
- `modified_at`.
- `cvss_version`.
- `cvss_score`.
- `cvss_vector`.
- `severity`.
- `known_exploited`.
- `references_json` — JSONB.
- `source_payload` — optional, minimized JSONB.
- `last_synced_at`.

Add a unique constraint on source plus external identifier.

**`finding_vulnerability_references`**

- `finding_id`.
- `vulnerability_reference_id`.
- `match_type`.
- `match_confidence`.
- `review_status`.
- `created_at`.

A match must not be represented as a confirmed vulnerability without appropriate evidence.

### 11.5 Findings and evidence

**`findings`**

- `id`.
- `organization_id`.
- `assessment_id`.
- `asset_id`.
- `service_id`, nullable.
- `title`.
- `description`.
- `severity`.
- `cvss_score`, nullable.
- `cvss_version`, nullable.
- `cvss_vector`, nullable.
- `contextual_risk_score`, nullable.
- `validation_status`.
- `lifecycle_status`.
- `remediation_summary`.
- `assignee_id`, nullable.
- `first_observed_at`.
- `last_observed_at`.
- `created_by`.
- `created_at`.
- `updated_at`.

**`evidence`**

- `id`.
- `organization_id`.
- `finding_id`.
- `evidence_type`.
- `storage_path`, nullable.
- `text_content`, nullable.
- `description`.
- `checksum`, nullable.
- `created_by`.
- `created_at`.

**`finding_history`**

- `id`.
- `organization_id`.
- `finding_id`.
- `actor_id`.
- `event_type`.
- `previous_values` — JSONB.
- `new_values` — JSONB.
- `created_at`.

**`comments`**

- `id`.
- `organization_id`.
- `finding_id`.
- `author_id`.
- `body`.
- `created_at`.
- `updated_at`.

### 11.6 Remediation

**`remediation_records`**

- `id`.
- `organization_id`.
- `finding_id`.
- `owner_id`.
- `status`.
- `recommendation`.
- `due_at`.
- `completed_at`.
- `created_at`.
- `updated_at`.

**`retests`**

- `id`.
- `organization_id`.
- `finding_id`.
- `scan_import_id`, nullable.
- `result`.
- `notes`.
- `verified_by`.
- `verified_at`.
- `created_at`.

A retest result must retain its evidence and provenance.

### 11.7 Reports

**`report_templates`**

- `id`.
- `organization_id`, nullable for platform templates.
- `name`.
- `format`.
- `template_version`.
- `configuration` — JSONB.
- `created_by`.
- `created_at`.

**`reports`**

- `id`.
- `organization_id`.
- `assessment_id`.
- `format`.
- `status`.
- `template_id`, nullable.
- `template_version`, nullable.
- `snapshot_path`, nullable.
- `output_path`, nullable.
- `checksum`, nullable.
- `job_id`.
- `requested_by`.
- `created_at`.
- `completed_at`.
- `expires_at`, nullable.

### 11.8 Plans, prices, and usage

**`plans`**

- `id`.
- `code`.
- `name`.
- `status`.
- `description`.
- `created_at`.
- `updated_at`.

**`plan_price_versions`**

- `id`.
- `plan_id`.
- `currency`.
- `amount_minor_units`.
- `billing_interval`.
- `effective_from`.
- `effective_until`.
- `provider_price_reference`, nullable.

Store money in integer minor units and use explicit currencies.

**`plan_entitlements`**

- `id`.
- `plan_id`.
- `feature_key`.
- `enabled`.
- `limit_value`, nullable.
- `limit_period`, nullable.

**`subscriptions`**

- `id`.
- `organization_id`, nullable for individual subscriptions.
- `user_id`, nullable for organization subscriptions.
- `plan_id`.
- `price_version_id`.
- `provider`.
- `provider_subscription_id`.
- `status`.
- `current_period_start`.
- `current_period_end`.
- `cancel_at_period_end`.
- `created_at`.
- `updated_at`.

Define a constraint or service-level rule that prevents a subscription from being ambiguously assigned to both an individual and an organization.

**`payments`**

- `id`.
- `subscription_id`, nullable.
- `provider`.
- `provider_payment_id`.
- `amount_minor_units`.
- `currency`.
- `status`.
- `created_at`.

**`usage_events`**

- `id`.
- `organization_id`, nullable.
- `user_id`.
- `feature_key`.
- `quantity`.
- `idempotency_key`.
- `occurred_at`.
- `metadata` — JSONB.

**`entitlement_overrides`**

- `id`.
- `user_id`, nullable.
- `organization_id`, nullable.
- `feature_key`.
- `override_value` — JSONB.
- `reason`.
- `created_by`.
- `expires_at`, nullable.
- `created_at`.

### 11.9 Audit and operations

**`audit_logs`**

- `id`.
- `actor_id`, nullable for system events.
- `organization_id`, nullable.
- `action`.
- `resource_type`.
- `resource_id`.
- `request_id`.
- `metadata` — minimized JSONB.
- `created_at`.

**`webhook_events`**

- `id`.
- `provider`.
- `external_event_id`.
- `event_type`.
- `processing_status`.
- `received_at`.
- `processed_at`.

**`notifications`**

- `id`.
- `user_id`.
- `organization_id`, nullable.
- `type`.
- `payload` — JSONB.
- `read_at`.
- `created_at`.

**`promotions`**

- `id`.
- `code`.
- `discount_configuration` — JSONB.
- `starts_at`.
- `expires_at`.
- `usage_limit`, nullable.
- `status`.

Additional tables may be introduced as workflows mature, but relationships and constraints should be defined explicitly.

---

## 12. Multi-Tenancy and Authorization

Multi-tenancy is a critical security boundary.

A user must not be able to access another organization's assessments, scan files, findings, reports, billing records, or evidence by changing an ID in a URL or API request.

### 12.1 Required controls

- Every organization-owned resource must carry an organization identifier directly or through an enforced relationship.
- Every request must establish the current user identity.
- The application must verify organization membership and role.
- Resource ownership and organization relationships must be checked before reads and writes.
- Database queries must include the relevant organization scope.
- Private files must be authorized before access is granted.
- Sensitive administrative actions must be checked independently from ordinary organization roles.

### 12.2 Supabase Row-Level Security

Enable PostgreSQL Row-Level Security (RLS) for tables exposed through Supabase APIs.

Policies should verify:

- The authenticated user is a member of the relevant organization.
- The role allows the requested operation.
- The resource belongs to the intended organization.

Test policies against users from different organizations and against unauthenticated requests.

Do not assume that enabling RLS automatically secures every server-side query. Privileged credentials can bypass RLS. Any use of the Supabase service-role key must remain server-only and must be protected by explicit authorization checks in the application.

### 12.3 Super-admin authorization

Use a dedicated platform-administrator permission model.

Do not rely on a client-provided `isAdmin` property. Privileged roles must be verified against trusted server-side data or appropriately protected authorization claims.

Audit all changes to plans, entitlements, account status, and support-access permissions.

---

## 13. Scan Import and Analysis Pipeline

### 13.1 Pipeline

1. Authenticate the user.
2. Verify access to the assessment.
3. Check subscription entitlements and upload limits.
4. Validate the file and requested format.
5. Store the upload in private storage.
6. Create the import record.
7. Enqueue an import job.
8. Worker retrieves the file.
9. Parse and normalize records.
10. Match assets and services conservatively.
11. Enrich candidate vulnerabilities.
12. Create or update findings idempotently.
13. Record warnings and processing results.
14. Update job status.
15. Notify the user when complete.

### 13.2 Parser security

The XML parser must be configured to prevent unsafe external entity processing and other dangerous XML features.

Additional controls:

- Maximum file size.
- Maximum decompressed size where compression is supported.
- Maximum nesting depth where supported.
- Maximum record count.
- Processing time limits.
- Strict accepted formats.
- Memory limits.
- Safe temporary-file handling.
- No execution of uploaded content.

If ZIP or other archive imports are introduced later, defend against archive bombs, path traversal, and excessive decompression.

### 13.3 Idempotency

Every import job must have a stable identifier.

Retries must not duplicate assets, findings, usage charges, or reports.

Deduplication should use stable source identifiers and normalized attributes where available. When identity is ambiguous, preserve separate records and flag the ambiguity rather than merging unrelated findings.

### 13.4 Import provenance

Preserve:

- Original file checksum.
- Source scanner and format.
- Parser version.
- Import time.
- Source timestamps.
- Relevant source record identifiers.
- Warnings and transformation metadata.

This information supports troubleshooting, reproducibility, and defensible reporting.

---

## 14. Vulnerability Intelligence and Risk Scoring

### 14.1 External intelligence adapters

Implement provider adapters rather than tying the application directly to one API.

Each adapter should define operations for retrieving, validating, normalizing, and caching vulnerability data.

Initial sources:

- NVD CVE API.
- CISA Known Exploited Vulnerabilities catalog, where useful.

Respect each provider's current terms, API limits, and attribution requirements.

### 14.2 Candidate matching

Use a progressive matching strategy:

1. Match explicit CVE identifiers supplied by the source scan.
2. Normalize product and version identifiers.
3. Use CPE or other recognized identifiers where available.
4. Compare version information against relevant affected-version ranges.
5. Record uncertainty and matching provenance.
6. Request analyst validation when evidence is insufficient.

Do not assume that a product name or banner alone uniquely identifies a vulnerable component.

### 14.3 Risk methodology

Keep official CVSS data separate from VulnReport's contextual prioritization.

A contextual scoring model can be versioned and configured to account for environmental and operational risk.

The interface should explain the factors influencing prioritization, and recalculation must not silently erase the original source score.

---

## 15. Report Generation Architecture

### 15.1 Report workflow

1. User selects an assessment and report format.
2. Server checks authorization and entitlements.
3. Server creates a report job and records the requested configuration.
4. Worker builds a consistent snapshot of the report data.
5. Worker renders the selected template.
6. Worker validates the generated artifact.
7. Worker stores the output privately.
8. Report status is updated.
9. User receives a completion notification.
10. Authorized users can download the report.

### 15.2 Report consistency

The snapshot must include the assessment data and relevant finding states used to produce the report.

The report must record its generation time, template version, and relevant data-source provenance.

If the assessment changes while the report is being generated, the report must still represent a coherent snapshot rather than an inconsistent mixture of old and new values.

### 15.3 Export formats

Use a common report data model and separate renderers for each format.

- PDF: polished, read-only deliverable.
- DOCX: editable technical narrative.
- XLSX: structured findings and inventory.
- PPTX: executive presentation.
- CSV: data interchange.
- HTML: browser-readable report.

Each renderer must have its own validation tests and must handle large findings sets without exhausting worker memory.

---

## 16. Background Jobs

### 16.1 Queue technology

Use Redis with BullMQ for queued tasks where supported by the deployment environment.

Recommended queues:

- `scan-imports`
- `vulnerability-enrichment`
- `report-generation`
- `notifications`
- `maintenance`

### 16.2 Job requirements

Each job must support:

- A stable job identifier.
- Explicit processing states.
- Bounded retries.
- Exponential backoff for transient failures.
- Idempotent processing.
- Failure recording.
- Monitoring.
- Safe shutdown.
- Concurrency limits.

Do not retry permanent failures indefinitely.

### 16.3 Deployment

The worker can run in a separate Docker container or managed worker service.

The worker should not expose a public HTTP API unless an explicit operational need arises.

Use least-privilege database and storage access wherever practical.

---

## 17. Subscription and Entitlement Architecture

### 17.1 Single entitlement service

Implement a server-side entitlement service that answers questions such as:

- Can this user create another assessment?
- Can this organization upload this file?
- Is this export format available?
- Is there capacity for another background job?
- Is the requested retention period permitted?
- Is the requested team size allowed?

All modules must use this service rather than implementing plan checks independently.

### 17.2 Quota accounting

Define separate counters for:

- Daily operations.
- Billing-period usage.
- Concurrent jobs.
- Stored bytes.
- Assessment counts.
- Report counts.

Use transactions or atomic operations to prevent concurrent requests from exceeding limits.

Every billable or quota-consuming operation must have an idempotency key.

Define whether failed jobs consume quota and whether administrators can grant exceptions.

### 17.3 Admin configuration

Administrators may change plan prices, feature access, and usage limits.

Changes must be:

- Authorized.
- Validated.
- Audited.
- Versioned where applicable.
- Applied according to a documented policy.

Do not allow arbitrary administrator-supplied code to execute as a feature rule. Use validated configuration schemas and predefined entitlement types.

---

## 18. API Design

Use versioned endpoints under `/api/v1`.

Route handlers should be thin and delegate to the appropriate application services.

### 18.1 Authentication and profile

```text
GET    /api/v1/me
PATCH  /api/v1/me
GET    /api/v1/me/entitlements
GET    /api/v1/me/usage
```

Authentication flows are primarily handled through Supabase Auth.

### 18.2 Organizations

```text
GET    /api/v1/organizations
POST   /api/v1/organizations
GET    /api/v1/organizations/:organizationId
PATCH  /api/v1/organizations/:organizationId
GET    /api/v1/organizations/:organizationId/members
POST   /api/v1/organizations/:organizationId/invitations
PATCH  /api/v1/organizations/:organizationId/members/:memberId
```

### 18.3 Assessments

```text
GET    /api/v1/assessments
POST   /api/v1/assessments
GET    /api/v1/assessments/:assessmentId
PATCH  /api/v1/assessments/:assessmentId
DELETE /api/v1/assessments/:assessmentId
GET    /api/v1/assessments/:assessmentId/summary
```

Deletion must follow retention, dependency, and audit requirements. Soft deletion or archival may be preferable for important assessment records.

### 18.4 Scan imports and assets

```text
POST   /api/v1/assessments/:assessmentId/imports
GET    /api/v1/imports/:importId
POST   /api/v1/imports/:importId/retry
GET    /api/v1/assessments/:assessmentId/assets
GET    /api/v1/assets/:assetId
GET    /api/v1/assets/:assetId/services
```

### 18.5 Findings

```text
GET    /api/v1/assessments/:assessmentId/findings
POST   /api/v1/assessments/:assessmentId/findings
GET    /api/v1/findings/:findingId
PATCH  /api/v1/findings/:findingId
GET    /api/v1/findings/:findingId/history
POST   /api/v1/findings/:findingId/comments
POST   /api/v1/findings/:findingId/validate
```

### 18.6 Evidence and remediation

```text
POST   /api/v1/findings/:findingId/evidence
GET    /api/v1/findings/:findingId/evidence
DELETE /api/v1/evidence/:evidenceId

POST   /api/v1/findings/:findingId/remediation
PATCH  /api/v1/remediation/:remediationId
POST   /api/v1/findings/:findingId/retests
GET    /api/v1/findings/:findingId/retests
```

### 18.7 Reports

```text
POST   /api/v1/assessments/:assessmentId/reports
GET    /api/v1/reports
GET    /api/v1/reports/:reportId
POST   /api/v1/reports/:reportId/retry
GET    /api/v1/reports/:reportId/download
```

Downloads must be authorized. Never expose permanent public links to private security reports.

### 18.8 Billing and entitlements

```text
GET    /api/v1/billing/plans
GET    /api/v1/billing/subscription
POST   /api/v1/billing/checkout
POST   /api/v1/billing/cancel
GET    /api/v1/billing/payments
POST   /api/v1/webhooks/:provider
```

Webhook endpoints must verify provider authenticity and handle duplicate events.

### 18.9 Administration

```text
GET    /api/v1/admin/users
PATCH  /api/v1/admin/users/:userId
GET    /api/v1/admin/organizations
GET    /api/v1/admin/plans
POST   /api/v1/admin/plans
PATCH  /api/v1/admin/plans/:planId
GET    /api/v1/admin/subscriptions
GET    /api/v1/admin/payments
GET    /api/v1/admin/audit-logs
GET    /api/v1/admin/jobs
```

Every admin endpoint must enforce platform-admin permissions on the server.

The API list is an initial contract proposal. Request and response schemas, pagination, error formats, and authorization rules must be specified in OpenAPI as implementation proceeds.

---

## 19. Security Architecture

### 19.1 Application security

- Validate all requests with shared schemas.
- Apply request throttling to authentication and expensive operations.
- Use secure session handling and appropriate CSRF protections for cookie-based authentication.
- Configure content security policy and other suitable security headers.
- Prevent injection through parameterized database access.
- Keep privileged keys and provider secrets server-side.
- Apply least-privilege access.
- Audit sensitive changes.
- Avoid returning stack traces or secrets to users.

### 19.2 File security

- Store uploaded scans, evidence, and reports in private buckets.
- Validate actual content rather than trusting extensions.
- Generate internal storage identifiers rather than trusting user filenames.
- Apply size limits and safe parsing.
- Use short-lived signed URLs only after authorization.
- Set safe download headers.
- Avoid rendering untrusted uploaded files inline.
- Apply retention and deletion rules.
- Consider malware scanning for uploaded files where appropriate.

### 19.3 External provider security

- Use timeouts and bounded retries.
- Validate external responses.
- Avoid logging credentials or sensitive payloads.
- Protect against unsafe URL fetching and server-side request forgery if future features fetch user-supplied URLs.
- Keep provider adapters isolated from core domain logic.

### 19.4 Threat model

The primary threats include:

- Cross-tenant data exposure.
- Privilege escalation.
- Malicious or malformed scan files.
- Storage-path manipulation.
- Unauthorized report downloads.
- Quota bypass.
- Forged or replayed payment webhooks.
- Compromised administrator accounts.
- Leakage of sensitive data through logs.
- Dependency or supply-chain compromise.

Each threat must have corresponding preventive controls and automated tests.

---

## 20. Desktop and Self-Hosted Roadmap

### 20.1 Desktop edition

After the web product is stable, evaluate Electron or Tauri to package the interface as a desktop application.

The desktop client may provide:

- Native windowing.
- Desktop notifications.
- Convenient local file selection.
- Optional secure local caching.
- Improved desktop workflow.

A desktop wrapper does not automatically make the product offline-capable. If the application depends on hosted authentication, storage, vulnerability intelligence, or billing, those dependencies remain online.

Keep the domain logic and API contracts independent of browser-only assumptions so the interface can be reused.

### 20.2 Self-hosted enterprise edition

A later edition may allow organizations to deploy VulnReport on their own infrastructure.

Prepare for this by:

- Containerizing the application and workers.
- Externalizing configuration.
- Documenting database migrations.
- Separating provider adapters from core logic.
- Defining backup and restore procedures.
- Documenting upgrades and rollback.
- Defining enterprise licensing and support policies.

Self-hosting requires a deliberate support and security model. It is not simply a Docker deployment toggle.

---

## 21. Testing Strategy

### 21.1 Unit tests

Test:

- Risk-scoring rules.
- Entitlement decisions.
- Quota accounting.
- Scanner parser behavior.
- Finding lifecycle transitions.
- Deduplication rules.
- Report data transformations.
- Provider response normalization.

### 21.2 Integration tests

Test:

- Database constraints.
- Organization membership.
- RLS policies.
- File upload and retrieval.
- Import processing.
- Job retries.
- Payment webhook idempotency.
- Report generation.
- Subscription activation and expiry.

### 21.3 Authorization tests

Create users belonging to separate organizations.

Verify that users cannot:

- Read another organization's assessment.
- Modify another organization's finding.
- Retrieve another organization's evidence.
- Download another organization's report.
- Change subscription entitlements.
- Invoke platform administration endpoints.

Test direct API requests, not just the interface.

### 21.4 End-to-end tests

Test the complete workflow:

1. Register a user.
2. Create an assessment.
3. Import a supported scan file.
4. View assets and services.
5. Review candidate vulnerabilities.
6. Create and validate a finding.
7. Attach evidence.
8. Record remediation.
9. Generate a report.
10. Verify plan limits and access permissions.

Also test failures, malformed imports, interrupted jobs, expired subscriptions, and unavailable external providers.

### 21.5 Security testing

Use dependency auditing, static analysis, secrets detection, and authorized security testing.

Before launch, review the application against relevant OWASP guidance, especially authentication, authorization, file handling, access control, and sensitive-data exposure.

---

## 22. Deployment and Operations

### 22.1 Environments

Maintain separate environments for:

- Local development.
- Automated testing.
- Staging.
- Production.

Use separate credentials and data. Never use production customer scan files as ordinary development fixtures.

### 22.2 Deployment components

Production may include:

- Next.js application hosting.
- Supabase-managed PostgreSQL and authentication.
- Private object storage.
- Redis-compatible queue infrastructure.
- Worker hosting.
- Email provider.
- Payment provider.
- Logging and monitoring.

Choose providers based on actual execution limits, region availability, cost, backup capabilities, and data-handling requirements.

### 22.3 Configuration

Document environment variables in `.env.example`.

Typical configuration categories:

- Application base URL.
- Supabase URL and public key.
- Server-only database or administrative credentials, if required.
- Redis connection.
- Storage configuration.
- Vulnerability intelligence API keys.
- Payment credentials.
- Email provider credentials.
- Monitoring configuration.

Do not commit secrets to Git. Validate required configuration at startup.

### 22.4 Backups and recovery

Define:

- Database backup frequency.
- Point-in-time recovery availability.
- File-storage backup strategy.
- Retention periods.
- Recovery-point objective.
- Recovery-time objective.
- Restore-testing schedule.

A backup is not considered reliable until restoration has been tested.

---

## 23. Implementation Roadmap

The full product is the target, but implementation should proceed through testable modules.

### Phase 1 — Foundation

- Initialize Next.js and TypeScript.
- Configure linting, formatting, and tests.
- Set up Supabase.
- Create initial migrations.
- Configure authentication.
- Implement profiles and organization membership.
- Establish server-side authorization.
- Build the application layout and dashboard shell.

**Exit criteria:** Users can authenticate and access only their own authorized workspace.

### Phase 2 — Assessments and imports

- Build assessment CRUD.
- Implement private scan uploads.
- Add the Nmap XML parser.
- Configure job processing.
- Normalize assets and services.
- Implement import status and warnings.
- Add parser and tenant-isolation tests.

**Exit criteria:** A user can import a supported file and inspect normalized results safely.

### Phase 3 — Findings and intelligence

- Build finding management.
- Integrate CVE enrichment.
- Add candidate matching.
- Implement validation states.
- Build risk prioritization.
- Add evidence and finding history.
- Add remediation and retesting workflows.

**Exit criteria:** Users can review imported data, validate findings, and document remediation.

### Phase 4 — Reporting

- Design the report data model.
- Build the PDF template.
- Implement snapshot generation.
- Add background report jobs.
- Implement secure downloads.
- Add report validation and tests.

**Exit criteria:** Users can generate a coherent report with appropriate provenance and permissions.

### Phase 5 — Commercial functionality

- Implement plans and prices.
- Add the entitlement service.
- Add quota accounting.
- Integrate payment checkout.
- Process webhooks.
- Build subscription and billing screens.
- Add super-admin plan controls.

**Exit criteria:** Paid features and quotas are enforced server-side, including after retries and concurrent requests.

### Phase 6 — Expanded product

- Add DOCX, XLSX, PPTX, CSV, and HTML exports.
- Add team invitations and roles.
- Add analytics and comparisons.
- Add notifications.
- Improve branding and templates.
- Add advanced administration and operational dashboards.

**Exit criteria:** The product supports its defined commercial tiers and collaboration requirements.

### Phase 7 — Production hardening

- Complete authorization review.
- Test RLS policies.
- Validate backup restoration.
- Perform dependency and security audits.
- Test large imports and reports.
- Establish monitoring and alerting.
- Finalize legal and privacy documents.
- Conduct staging acceptance tests.

**Exit criteria:** The product meets its launch checklist and operational requirements.

### Phase 8 — Distribution expansion

- Evaluate desktop packaging.
- Prepare enterprise deployment documentation.
- Validate self-hosted upgrades and recovery.
- Define enterprise licensing and support.

This phase begins only after the core web application is stable enough to support additional deployment models.

---

## 24. Definition of Done

A feature is complete only when:

- Its business requirements are implemented.
- Input validation is present.
- Authorization is enforced server-side.
- Tenant isolation is tested.
- Relevant audit events are recorded.
- Errors are handled explicitly.
- Loading and failure states are implemented.
- Unit or integration tests cover critical behavior.
- Documentation is updated.
- Usage limits are enforced where applicable.
- Sensitive information is not exposed to clients or logs.

A user-interface feature is not complete merely because its screens render.

---

## 25. Key Technical Decisions

| Decision               | Selected approach                               | Rationale                                             |
| ---------------------- | ----------------------------------------------- | ----------------------------------------------------- |
| Application            | Next.js full-stack                              | One primary codebase for UI and server logic          |
| Language               | TypeScript                                      | Safer contracts and maintainable modules              |
| Database               | PostgreSQL through Supabase                     | Relational integrity, transactions, and JSONB         |
| Authentication         | Supabase Auth                                   | Integrated identity management                        |
| Authorization          | Application checks + RLS                        | Defense in depth                                      |
| Background work        | Redis + BullMQ worker                           | Reliable handling of long-running jobs                |
| File storage           | Private object storage                          | Controlled access to sensitive artifacts              |
| Architecture           | Modular monolith                                | Lower initial complexity                              |
| Vulnerability analysis | Import and enrichment pipeline                  | No built-in active scanner in the initial product     |
| Reporting              | Shared report model + format-specific renderers | Consistency across output formats                     |
| Billing                | Provider adapter + entitlement service          | Avoid coupling business rules to one payment provider |
| Future desktop         | Electron or Tauri evaluation                    | Reuse the web product where appropriate               |
| Future self-hosting    | Containerized application and workers           | Portable deployment model                             |

---

## 26. Final Product Definition

VulnReport is a multi-tenant vulnerability analysis and reporting platform that imports existing security scan results, organizes assets and services, enriches candidate vulnerabilities, supports analyst validation and evidence collection, prioritizes remediation, tracks retests, and produces professional security reports.

It will use a Next.js full-stack application, Supabase/PostgreSQL, private file storage, and background workers for resource-intensive tasks.

Subscription plans, prices, usage limits, and premium features will be configurable through a secure super-admin console.

The initial product will not execute scans or exploit targets. Desktop packaging and self-hosted enterprise deployment will be considered after the web product is stable.

**Core engineering principle:** Build the complete product architecture upfront, but implement it incrementally, with clear module boundaries, enforceable security controls, automated tests, and a working deliverable at every phase.
