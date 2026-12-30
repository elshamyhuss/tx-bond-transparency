# School Bond Transparency: prototype

A working prototype of a statewide database of school district and open-enrollment charter school **bonds, maintenance & operations (M&O) and interest & sinking (I&S) tax rates, bond and tax-rate elections, and capital projects**, as described by Texas Education Code §45.114.

> **All data in this repository is fictional.** No district, charter, county-district number, rate, vote count or project is real. The county codes used (901–920) do not exist in Texas. This is not a Texas Education Agency system.

Built by **Miami Solutions LLC** (Austin, Texas) as the code sample for TEA RFO 701-26-015.

## What it does

| Area | Features |
|---|---|
| **Public portal** | Find an LEA by name, CDN, Education Service Center region, type or election/project type · Leaflet map with an accessible list alternative · LEA profile with tax-rate history (fiscal year and tax year shown together), every election and proposition with full ballot language and canvassed votes, bonds issued, capital projects · CSV downloads and a JSON open-data API · FAQ |
| **Corrections** | Anyone can propose a correction with a source. They receive a tracking code and a status page. Agency reviewers mark it in review, accept it or reject it, and every step is audited |
| **LEA submission** | Sign-in through TEA Login (TEAL) in production (a demo stand-in here) · branching survey: districts report rates, then elections, then projects; charters skip tax rates and must code uses of proceeds to FASRG · last year's rates are **pre-filled** for confirmation · project list upload from a fixed CSV template, with row-level errors · validation rules from the database: errors block submission, warnings need a written explanation · save-and-resume drafts |
| **Agency review** | FY completeness by ESC region · pre-loaded figures awaiting LEA confirmation · corrections queue |

## Stack

- **TypeScript** throughout; **Next.js 16** (React 19) as one deployable Node service with the public site, the LEA tool and the API
- **PostgreSQL 16**: schema in [`db/schema.sql`](db/schema.sql), diagram in [`docs/ERD.md`](docs/ERD.md)
- **U.S. Web Design System 3** components and **WCAG 2.1 AA** patterns (labels, error text tied to fields, skip link, captions, keyboard-reachable list for every map marker)
- **Leaflet + OpenStreetMap** for the map: open source, no licence cost
- **Vitest** unit and integration tests; **GitHub Actions** CI runs type checks, tests, the schema against a real PostgreSQL 16 service, a production build and a dependency audit
- **Docker** image (`output: standalone`, non-root user, health check) for a DCS public-cloud container service

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, on an embedded in-memory PostgreSQL (PGlite) seeded with fictional data
npm test             # 23 tests: rules, CSV template, schema constraints, submission and correction workflows
npm run build
```

To use a real PostgreSQL, set `DATABASE_URL` and apply `db/schema.sql` first.

## Repository map

```
db/schema.sql            PostgreSQL schema (source of truth for the ERD)
db/seed.ts               fictional sample data
lib/fiscal.ts            fiscal year / tax year rules and uniform election dates
lib/validation.ts        submission rules (errors and warnings)
lib/csv.ts               CSV reader/writer and the capital-project template parser
lib/submissions.ts       save, submit and audit an LEA report
lib/corrections.ts       public correction requests and review
app/                     pages and API routes
tests/                   Vitest suites
docs/                    ERD, architecture, user research plan, design artifacts
```

## Documentation

- [Entity relationship diagram](docs/ERD.md)
- [Architecture and DCS deployment](docs/ARCHITECTURE.md)
- [User research plan](docs/user-research/PLAN.md)
- [Design artifacts: user flows and screens](docs/design/README.md)

## Licence

MIT. Code delivered under a state contract would be owned by the agency.
