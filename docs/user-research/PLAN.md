# User research plan

This plan shows how user research shapes the product from the first sprint to statewide go-live and through every annual collection cycle. It is written for the Bond Transparency Database but applies to the prototype in this repository.

## 1. Who we design for

| Group | Who | What they need | Main risk |
|---|---|---|---|
| **LEA submitters** | District business managers, CFOs, bond counsel liaisons; charter finance staff | Report once, quickly, from documents they already have (rate order, canvass, official statement) | Re-keying data; confusion between fiscal year and tax year; fear of public errors |
| **LEA certifiers** | Superintendents or delegates | Confidence that what they certify is complete and correct | Certifying without seeing warnings |
| **Agency staff** | School finance and data reviewers | Know who has not reported, check unusual figures, resolve corrections | Chasing 1,200 LEAs by email |
| **The public** | Taxpayers, parents, journalists, legislative staff, researchers | Find their district, understand what voters approved and what it costs | Jargon (M&O, I&S, VATRE); trusting the figures |
| **Assistive-technology users** | Anyone using a screen reader, magnifier, voice control or keyboard only | Full access without the map | Map-only interfaces |

## 2. Research questions

1. Which documents do LEAs already hold for each data element, and in what format?
2. Where do submitters hesitate or make errors: fiscal versus tax year, proposition-level versus election-level data, use-of-proceeds coding for charters?
3. What does a member of the public expect to find first on a district page?
4. Which plain-language labels make M&O, I&S and VATRE understandable without a glossary?
5. What evidence makes the public trust a correction process?
6. Which validation warnings are useful, and which are noise?

## 3. Methods and schedule

| When (from contract start) | Method | Participants | Output |
|---|---|---|---|
| Days 1–20 | **Stakeholder interviews** with agency program, finance, legal and communications staff | 6–8 | Goals, constraints, success measures; input to business requirements (Deliverable 1.4) |
| Days 1–25 | **Contextual inquiry**: watch LEA staff gather the documents they would use, at their desks (remote screen share) | 8–10 LEAs across ESC regions, sizes and both LEA types | Document-to-field map; pain points; input to the data dictionary |
| Days 10–30 | **Public intercept interviews and a short survey** (linked from partner sites) | 10 interviews, 100+ survey responses | Top tasks for the public site; vocabulary |
| Days 20–45 | **Card sorting and tree testing** of the public site navigation | 30+ (unmoderated) | Information architecture and sitemap (Deliverable 1.2) |
| Days 30–60 | **Moderated usability testing** of clickable prototypes, then of the pilot build | 5–6 per round, 3 rounds | Prioritised findings fed straight into the backlog (Deliverable 1.5) |
| Day 60–90 | **Pilot diary study**: 6–10 pilot LEAs complete the real collection and log friction | 6–10 LEAs | Go/no-go evidence for statewide launch |
| Before go-live | **Accessibility testing** with screen-reader, magnifier and keyboard-only users, plus automated and manual WCAG 2.1 AA audit | 3–5 | Fixes and VPAT (Deliverable 1.16) |
| Every collection cycle | **Analytics and support review**: completion times, drop-off by step, warnings shown vs. explained, help-desk tickets, correction volume | All users | 90-day analytics report (Deliverable 1.19) and next year's backlog |
| Every cycle | **Post-collection survey and 3–5 follow-up interviews** | LEA submitters | Changes for the next survey year and webinar |

Recruiting goes through the agency and ESCs. Sessions are remote by default, last 30–60 minutes, and are recorded only with consent. No student data is ever used. Participants see only fictional or their own LEA's data.

## 4. How findings reach the product

- Each finding is logged in Jira against the user story it affects, with severity (blocks a task / causes errors / slows people down / cosmetic) and the number of participants affected.
- The product manager and UX lead review findings in each sprint's refinement session. Anything that blocks a task goes into the next sprint.
- Every release note lists the research findings it addresses, so agency staff can trace a change to evidence.
- Research summaries are kept in the project repository next to the design artifacts.

## 5. Measures of success

| Measure | Target |
|---|---|
| LEAs completing the survey without contacting the help desk | ≥ 85% |
| Median time to complete a district report with one bond election | ≤ 30 minutes |
| Submissions with unexplained warnings at certification | 0 (enforced) |
| Public users who find a named district's bond results in a usability test | ≥ 90% within 2 minutes |
| WCAG 2.1 AA issues open at go-live | 0 critical, 0 serious |

## 6. What the prototype already reflects

The prototype encodes assumptions this research would test first:

- **Pre-filled prior-year values** to confirm rather than retype (contextual inquiry question 1).
- **Fiscal year and tax year always shown together** (question 2).
- **Full ballot language and vote counts on the district page** as the public's first need (question 3).
- **Plain-language FAQ** for M&O, I&S and VATRE (question 4).
- **A tracking code and status page for corrections** (question 5).
- **Warnings that need a short written explanation instead of blocking** (question 6).
