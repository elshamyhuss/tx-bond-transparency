# Architecture

## Shape

One TypeScript service (Next.js) serves three audiences from one codebase and one PostgreSQL database:

```mermaid
flowchart LR
  public[Public and press] -->|HTTPS| waf[WAF + load balancer]
  lea[LEA submitters and certifiers] -->|HTTPS| waf
  tea[Agency reviewers and admins] -->|HTTPS| waf
  lea -.->|OpenID Connect| teal[TEA Login / TEAL]
  tea -.->|OpenID Connect| teal
  waf --> app1[App container 1]
  waf --> app2[App container 2]
  app1 --> pg[(Managed PostgreSQL 16, HA, point-in-time recovery)]
  app2 --> pg
  app1 --> mail[Agency mail relay]
  imports[Comptroller / BRB / agency Excel files] -->|import job| app1
```

A modular monolith is deliberate. The workload is small: about 1,200 submitting LEAs, an annual collection window, and public traffic that peaks around May and November elections. One service keeps the hosting bill, the attack surface and the hand-over burden low, and it scales horizontally behind the load balancer if it ever needs to.

## Hosting in DCS

- **Target:** DCS public cloud (AWS or Azure), fully managed, with managed PostgreSQL (PaaS).
- **Image:** the `Dockerfile` builds a standalone Node server, runs as a non-root user and exposes `/api/health` for the load balancer.
- **Environments:** dev, test/UAT and production, each with its own database. Configuration comes only from environment variables (`DATABASE_URL`, OIDC settings, mail relay).

| Environment | App | Database | Storage |
|---|---|---|---|
| Production | 2 × 2 vCPU / 4 GB containers behind a load balancer + WAF | Managed PostgreSQL, 2 vCPU / 8 GB, high availability, PITR (RPO ≤ 1 hour) | 100 GB |
| Test / UAT | 1 × 2 vCPU / 4 GB | 2 vCPU / 4 GB | 50 GB |
| Dev | 1 × 2 vCPU / 4 GB | 2 vCPU / 4 GB | 50 GB |

## Security

- HTTPS only, HSTS (two years, preload), TLS 1.2+ at the load balancer; `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a restrictive permissions policy are set by the app.
- Authentication through TEA Login (OIDC) only. There is no local password store. Roles are `lea_submitter`, `lea_certifier`, `tea_reviewer` and `tea_admin`, and an LEA role is bound to one CDN in the database (`app_user` check constraint).
- Server-side validation re-runs every rule on submit; client checks are for convenience only.
- All SQL is parameterised. Writes run in transactions on a single connection.
- `audit_log` records the actor, channel, before and after of every change. Requester emails on public corrections are withheld from the audit payload.
- Encryption at rest is provided by the managed database and storage; secrets come from the DCS secrets service.
- CI fails on high-severity dependency vulnerabilities.

## Data flows

1. **Reference data:** the LEA list (CDN, name, type, ESC region, county) is loaded from agency files each year.
2. **Pre-load:** prior-year rates from the agency file, and bond and election history from Comptroller and Bond Review Board spreadsheets, are imported with `source` set and `confirmed_at` null. They show as "awaiting LEA confirmation" until the LEA confirms them in the survey.
3. **Collection:** LEAs complete the survey. Drafts save as JSON answers; submitting validates, records findings and explanations, and moves the report to `submitted`. Certification by the superintendent or delegate follows.
4. **Publication:** published data is read by the public pages and the open-data API. Corrections flow back through agency review and LEA confirmation.

## Why these choices

| Choice | Reason |
|---|---|
| PostgreSQL | Open source, offered as a managed service in every DCS public cloud, strong constraints and generated columns that encode the business rules once |
| TypeScript on Node | One language for UI, API and rules. The same validation code runs in the browser (instant feedback) and on the server (enforcement) |
| USWDS | Accessible, tested government components that agency staff and the public already recognise |
| Leaflet + OpenStreetMap | No licence fees or vendor lock-in; the agency's ArcGIS layers can be added as a tile source later |
| PGlite for demo and tests | Real PostgreSQL semantics with no server to install, so tests exercise the actual schema constraints |
