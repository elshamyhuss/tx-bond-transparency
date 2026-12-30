# Design artifacts

User flows and screens from the working prototype. All data shown is fictional. These are the starting point for the research in the [user research plan](../user-research/PLAN.md), not final designs.

## Flow 1: an LEA files its annual report

```mermaid
flowchart TD
  A[Reminder email: FY collection is open] --> B[Sign in with TEA Login]
  B --> C{District or charter?}
  C -->|District| D[Tax rates: last year pre-filled, confirm or change]
  C -->|Charter| E
  D --> E{Held a bond or tax election / issued bonds this FY?}
  E -->|No| G[Capital projects]
  E -->|Yes| F[For each election: type, date, each proposition with ballot language, amount, projected I&S, canvassed votes]
  F --> G[Capital projects: upload the CSV template or add rows]
  G --> H[Review: errors must be fixed, warnings need a short explanation]
  H -->|Errors left| D
  H -->|Clean| I[Submit]
  I --> J[Superintendent or delegate certifies]
  J --> K[Published on the public site]
```

Design decisions to test:
- **Confirm, don't retype.** Pre-filled values with a clear "pre-filled from the agency file" notice.
- **Errors are specific and placed next to the field**, using the same wording as the server message.
- **Warnings don't block.** A high I&S rate can be correct, so the LEA explains it in a sentence instead of calling the help desk.
- **The election date picker enforces uniform election dates**, and VATREs are November only, so a wrong date is caught where it's typed.

## Flow 2: a resident checks a bond and asks for a correction

```mermaid
flowchart TD
  A[Search by name or CDN, or browse the map / ESC region] --> B[LEA profile]
  B --> C[Tax rate history, FY and tax year together]
  B --> D[Each election: full ballot language, votes, result]
  B --> E[Projects funded]
  B --> F[Download CSV / JSON]
  B --> G[Propose a correction with a source]
  G --> H[Tracking code and status page]
  H --> I[Agency review: in review, accepted, rejected]
  I -->|Accepted| J[LEA confirms; published data updates; audit log entry]
```

## Screens

| | |
|---|---|
| **1. Find an LEA.** Search, ESC region, type and purpose filters; totals; map with a full list alternative. | ![Find an LEA](screens/01-find-an-lea.jpg) |
| **2. LEA profile.** Rates by fiscal year with the tax year alongside; pre-loaded figures flagged until confirmed; every proposition with its ballot language and result. | ![LEA profile](screens/02-lea-profile.jpg) |
| **3. LEA survey, elections step.** The yes/no answer opens the election editor; propositions added one at a time. | ![Survey](screens/03-lea-survey-elections.jpg) |
| **4. Propose a correction.** Asks for the source of the correct value; contact details optional. | ![Correction](screens/04-propose-correction.jpg) |
| **5. Agency review.** Completeness by ESC region, unconfirmed pre-loads, and the corrections queue. | ![Agency review](screens/05-agency-review.jpg) |

## Accessibility notes

- Every control has a visible label. Hints and errors are tied to the field.
- The map has a text alternative, and every marker's LEA is also in the results table below it.
- Tables have captions and header scopes.
- Colour is never the only signal: Passed and Failed are words, not just green and red.
- A skip link and USWDS focus styles are used throughout.
