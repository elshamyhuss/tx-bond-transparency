# Entity relationship diagram

The source of truth is [`db/schema.sql`](../db/schema.sql). GitHub renders the diagram below.

```mermaid
erDiagram
    esc_region ||--o{ lea : "serves"
    lea ||--o{ submission : "files one per FY"
    fiscal_year ||--o{ submission : "collects"
    lea ||--o{ tax_rate : "adopts"
    fiscal_year ||--o{ tax_rate : ""
    lea ||--o{ election : "holds"
    fiscal_year ||--o{ election : ""
    election ||--|{ proposition : "puts on ballot"
    proposition ||--o{ bond_issue : "authorizes"
    proposition ||--o{ capital_project : "funds"
    lea ||--o{ capital_project : "builds"
    lea ||--o{ bond_issue : "issues"
    submission ||--o{ validation_result : "raises"
    validation_rule ||--o{ validation_result : "defines"
    lea ||--o{ correction_request : "is subject of"
    app_user ||--o{ correction_request : "reviews"
    app_user ||--o{ audit_log : "acts"
    lea ||--o{ app_user : "employs (LEA roles)"

    esc_region { smallint id PK  text name  text city }
    lea { char6 cdn PK  text name  text lea_type "district | charter"  smallint esc_region_id FK  text county  numeric latitude  numeric longitude }
    fiscal_year { smallint fy PK  smallint tax_year "FY - 1 (generated)"  date collection_opens  date collection_closes  text status }
    submission { bigint id PK  char6 cdn FK  smallint fy FK  text status "draft | submitted | returned | certified"  jsonb answers  timestamptz certified_at }
    tax_rate { char6 cdn PK  smallint fy PK  numeric mo_rate  numeric is_rate  numeric voter_approval_mo_rate  text source  timestamptz confirmed_at }
    election { bigint id PK  char6 cdn FK  smallint fy FK  date election_date "May or Nov"  text election_type "bond | vatre | mo_tax"  text source }
    proposition { bigint id PK  bigint election_id FK  text letter  text ballot_language  text purpose  numeric amount  numeric projected_is_rate  int votes_for  int votes_against  bool passed "generated" }
    bond_issue { bigint id PK  char6 cdn FK  bigint proposition_id FK  text series_name  numeric par_amount  char2 fasrg_function "charters" }
    capital_project { bigint id PK  char6 cdn FK  bigint proposition_id FK  text name  text project_type  text funding_source  numeric estimated_cost  numeric budget  int square_feet  text status }
    validation_rule { text code PK  text severity "error | warning"  text message  jsonb params }
    validation_result { bigint id PK  bigint submission_id FK  text rule_code FK  text field_path  text acknowledgement }
    correction_request { bigint id PK  text tracking_code UK  char6 cdn FK  text field_label  text proposed_value  text status "new | in_review | accepted | rejected" }
    app_user { bigint id PK  text teal_subject UK  text email  text role  char6 cdn FK }
    import_batch { bigint id PK  text source "tea_tax_rates | comptroller | brb"  text file_name  int row_count }
    audit_log { bigint id PK  timestamptz at  bigint actor_id FK  text channel  text entity  text entity_id  jsonb before  jsonb after }
```

## Design notes

- **CDN + fiscal year is the spine.** Every collected value hangs off an LEA's six-digit county-district number and a state fiscal year. `fiscal_year.tax_year` is generated (`FY − 1`), so the FY/TY offset is defined once and never re-derived in application code.
- **Collection years are rows, not code.** Opening FY2028 means inserting one `fiscal_year` row, with no release.
- **Election law is enforced by the database.** Elections must fall in May or November, and voter-approval tax rate elections (VATREs) only in November. `proposition.passed` is computed from the vote counts, so it can never disagree with them.
- **Pre-loaded history is visibly unconfirmed.** Rows imported from TEA, Comptroller or Bond Review Board files carry a `source` and a null `confirmed_at` until the LEA confirms or corrects them.
- **Districts and charters share one model.** Charter-specific fields (FASRG function code on `bond_issue`) are nullable rather than split into parallel tables, so statewide reports need no unions.
- **Validation thresholds are data.** `validation_rule.params` holds limits such as the maximum I&S rate, so TEA can change a threshold without a code change.
- **Nothing changes silently.** `audit_log` records the before and after of every change, the actor and the channel (LEA, TEA, import or public correction).
