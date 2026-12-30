-- Texas school bond, tax and election transparency database: PostgreSQL schema.
-- Keys follow TEA conventions: an LEA is identified by its six-digit county-district number (CDN);
-- every collected value belongs to one state fiscal year (FY). Tax year (TY) = FY - 1.

create table esc_region (
  id          smallint primary key check (id between 1 and 20),
  name        text not null,
  city        text not null
);

create table lea (
  cdn           char(6) primary key check (cdn ~ '^[0-9]{6}$'),
  name          text not null,
  lea_type      text not null check (lea_type in ('district', 'charter')),
  esc_region_id smallint not null references esc_region(id),
  county        text not null,
  latitude      numeric(8,5),
  longitude     numeric(8,5),
  website       text,
  active        boolean not null default true
);
create index lea_region_idx on lea (esc_region_id);
create index lea_name_idx on lea (lower(name));

-- One row per collection year. New years are configuration, not code.
create table fiscal_year (
  fy                 smallint primary key check (fy >= 2025),
  tax_year           smallint generated always as (fy - 1) stored,
  collection_opens   date not null,
  collection_closes  date not null,
  status             text not null default 'planned' check (status in ('planned', 'open', 'closed', 'published')),
  check (collection_closes > collection_opens)
);

create table app_user (
  id            bigserial primary key,
  teal_subject  text unique,              -- subject claim from TEA Login (TEAL) single sign-on
  email         text not null unique,
  display_name  text not null,
  role          text not null check (role in ('lea_submitter', 'lea_certifier', 'tea_reviewer', 'tea_admin')),
  cdn           char(6) references lea(cdn),
  check ((role like 'lea_%') = (cdn is not null))
);

-- An LEA's annual report. Draft until submitted; certified by a superintendent or delegate.
create table submission (
  id            bigserial primary key,
  cdn           char(6) not null references lea(cdn),
  fy            smallint not null references fiscal_year(fy),
  status        text not null default 'draft' check (status in ('draft', 'submitted', 'returned', 'certified')),
  answers       jsonb not null default '{}'::jsonb,   -- branching-survey answers, saved as the user goes
  submitted_by  bigint references app_user(id),
  submitted_at  timestamptz,
  certified_by  bigint references app_user(id),
  certified_at  timestamptz,
  updated_at    timestamptz not null default now(),
  unique (cdn, fy)
);

create table tax_rate (
  cdn                    char(6) not null references lea(cdn),
  fy                     smallint not null references fiscal_year(fy),
  mo_rate                numeric(7,5) not null check (mo_rate >= 0),       -- maintenance & operations, per $100 valuation
  is_rate                numeric(7,5) not null check (is_rate >= 0),       -- interest & sinking (debt service)
  voter_approval_mo_rate numeric(7,5),
  rate_status            text not null default 'adopted' check (rate_status in ('proposed', 'adopted')),
  source                 text not null default 'lea' check (source in ('lea', 'tea_file', 'comptroller', 'brb')),
  confirmed_at           timestamptz,                                      -- null = pre-loaded, awaiting LEA confirmation
  primary key (cdn, fy)
);

create table election (
  id             bigserial primary key,
  cdn            char(6) not null references lea(cdn),
  fy             smallint not null references fiscal_year(fy),
  election_date  date not null,
  election_type  text not null check (election_type in ('bond', 'vatre', 'mo_tax')),
  source         text not null default 'lea' check (source in ('lea', 'comptroller', 'brb')),
  confirmed_at   timestamptz,
  -- Texas uniform election dates: bond elections in May or November; VATREs in November only.
  check (extract(month from election_date) in (5, 11)),
  check (election_type <> 'vatre' or extract(month from election_date) = 11)
);
create index election_lea_idx on election (cdn, fy);

create table proposition (
  id                 bigserial primary key,
  election_id        bigint not null references election(id) on delete cascade,
  letter             text not null,                       -- "A", "B", ...
  ballot_language    text not null,
  purpose            text not null check (purpose in ('instructional_facilities', 'technology', 'stadium', 'recreation', 'housing', 'refunding', 'mo_tax', 'other')),
  amount             numeric(14,2) check (amount >= 0),   -- null for tax-rate propositions
  projected_is_rate  numeric(7,5),
  proposed_mo_rate   numeric(7,5),
  votes_for          integer check (votes_for >= 0),
  votes_against      integer check (votes_against >= 0),
  passed             boolean generated always as (votes_for > votes_against) stored,
  unique (election_id, letter)
);

-- Charter schools report bond-funded uses of proceeds coded to the Financial Accountability System Resource Guide (FASRG).
create table bond_issue (
  id                 bigserial primary key,
  cdn                char(6) not null references lea(cdn),
  fy                 smallint not null references fiscal_year(fy),
  proposition_id     bigint references proposition(id),
  series_name        text not null,
  par_amount         numeric(14,2) not null check (par_amount > 0),
  issue_date         date,
  fasrg_function     char(2),                              -- e.g. 81 = facilities acquisition & construction
  use_of_proceeds    text
);

create table capital_project (
  id              bigserial primary key,
  cdn             char(6) not null references lea(cdn),
  fy              smallint not null references fiscal_year(fy),
  proposition_id  bigint references proposition(id),
  name            text not null,
  project_type    text not null check (project_type in ('new_campus', 'renovation', 'addition', 'athletics', 'technology', 'safety', 'transportation', 'land', 'other')),
  funding_source  text not null check (funding_source in ('bond', 'mo_fund_balance', 'grant', 'other')),
  estimated_cost  numeric(14,2) check (estimated_cost >= 0),
  budget          numeric(14,2) check (budget >= 0),
  square_feet     integer check (square_feet >= 0),
  status          text not null default 'planned' check (status in ('planned', 'design', 'construction', 'complete', 'cancelled'))
);
create index capital_project_lea_idx on capital_project (cdn, fy);

-- Validation thresholds are data that TEA can change each year.
create table validation_rule (
  code      text primary key,
  severity  text not null check (severity in ('error', 'warning')),
  message   text not null,
  params    jsonb not null default '{}'::jsonb,
  active    boolean not null default true
);

create table validation_result (
  id                 bigserial primary key,
  submission_id      bigint not null references submission(id) on delete cascade,
  rule_code          text not null references validation_rule(code),
  field_path         text not null,
  message            text not null,
  acknowledged_by    bigint references app_user(id),
  acknowledgement    text,                                 -- LEA explanation for an accepted warning
  created_at         timestamptz not null default now()
);

-- Members of the public propose corrections; TEA reviews them; the requester can track status.
create table correction_request (
  id              bigserial primary key,
  tracking_code   text not null unique,
  cdn             char(6) not null references lea(cdn),
  fy              smallint references fiscal_year(fy),
  field_label     text not null,
  current_value   text,
  proposed_value  text not null,
  reason          text not null,
  requester_name  text,
  requester_email text,
  status          text not null default 'new' check (status in ('new', 'in_review', 'accepted', 'rejected')),
  reviewer_id     bigint references app_user(id),
  reviewer_note   text,
  created_at      timestamptz not null default now(),
  reviewed_at     timestamptz
);
create index correction_status_idx on correction_request (status, created_at);

create table import_batch (
  id          bigserial primary key,
  source      text not null check (source in ('tea_tax_rates', 'comptroller', 'brb')),
  file_name   text not null,
  row_count   integer not null,
  loaded_by   bigint references app_user(id),
  loaded_at   timestamptz not null default now()
);

-- Every change to collected data, by anyone, through any channel.
create table audit_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  actor_id   bigint references app_user(id),
  channel    text not null check (channel in ('lea', 'tea', 'import', 'correction', 'system')),
  entity     text not null,
  entity_id  text not null,
  action     text not null check (action in ('insert', 'update', 'delete', 'certify', 'return')),
  before     jsonb,
  after      jsonb
);
create index audit_entity_idx on audit_log (entity, entity_id, at desc);
