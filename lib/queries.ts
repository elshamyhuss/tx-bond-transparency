import { db } from "./db";

export type LeaRow = {
  cdn: string; name: string; lea_type: "district" | "charter"; esc_region_id: number; county: string;
  latitude: number; longitude: number; region_city: string;
  latest_mo: number | null; latest_is: number | null; bonds_authorized: number; elections: number;
};

const num = (v: unknown) => (v == null ? null : Number(v));

export async function listLeas(f: { q?: string; region?: number; type?: string; purpose?: string } = {}): Promise<LeaRow[]> {
  const d = await db();
  const where: string[] = ["l.active"];
  const params: unknown[] = [];
  if (f.q) { params.push(`%${f.q.toLowerCase()}%`); where.push(`(lower(l.name) like $${params.length} or l.cdn like $${params.length})`); }
  if (f.region) { params.push(f.region); where.push(`l.esc_region_id = $${params.length}`); }
  if (f.type === "district" || f.type === "charter") { params.push(f.type); where.push(`l.lea_type = $${params.length}`); }
  if (f.purpose) {
    params.push(f.purpose);
    where.push(`exists (select 1 from election e join proposition p on p.election_id = e.id where e.cdn = l.cdn and p.purpose = $${params.length})`);
  }
  const rows = await d.query<Record<string, unknown>>(`
    select l.cdn, l.name, l.lea_type, l.esc_region_id, l.county, l.latitude, l.longitude, r.city as region_city,
      (select mo_rate from tax_rate t where t.cdn = l.cdn order by fy desc limit 1) latest_mo,
      (select is_rate from tax_rate t where t.cdn = l.cdn order by fy desc limit 1) latest_is,
      coalesce((select sum(p.amount) from election e join proposition p on p.election_id = e.id where e.cdn = l.cdn and p.passed and e.election_type = 'bond'), 0)
        + coalesce((select sum(par_amount) from bond_issue b where b.cdn = l.cdn), 0) bonds_authorized,
      (select count(*) from election e where e.cdn = l.cdn)::int elections
    from lea l join esc_region r on r.id = l.esc_region_id
    where ${where.join(" and ")}
    order by l.name`, params);
  return rows.map((r) => ({
    ...(r as unknown as LeaRow),
    latitude: Number(r.latitude), longitude: Number(r.longitude),
    latest_mo: num(r.latest_mo), latest_is: num(r.latest_is), bonds_authorized: Number(r.bonds_authorized),
  }));
}

export async function regions() {
  const d = await db();
  return d.query<{ id: number; name: string; city: string }>("select id, name, city from esc_region order by id");
}

export type Profile = Awaited<ReturnType<typeof leaProfile>>;

export async function leaProfile(cdn: string) {
  const d = await db();
  const [lea] = await d.query<Record<string, unknown>>(
    "select l.*, r.name region_name, r.city region_city from lea l join esc_region r on r.id = l.esc_region_id where l.cdn = $1", [cdn]);
  if (!lea) return null;
  const rates = (await d.query<Record<string, unknown>>(
    "select t.fy, f.tax_year, t.mo_rate, t.is_rate, t.voter_approval_mo_rate, t.source, t.confirmed_at from tax_rate t join fiscal_year f using (fy) where cdn = $1 order by fy", [cdn]))
    .map((r) => ({ fy: Number(r.fy), taxYear: Number(r.tax_year), mo: Number(r.mo_rate), is: Number(r.is_rate), varRate: num(r.voter_approval_mo_rate), source: String(r.source), confirmed: r.confirmed_at != null }));
  const elections = await d.query<Record<string, unknown>>(
    "select id, fy, to_char(election_date, 'YYYY-MM-DD') election_date, election_type, source from election where cdn = $1 order by election_date", [cdn]);
  const props = await d.query<Record<string, unknown>>(
    "select p.* from proposition p join election e on e.id = p.election_id where e.cdn = $1 order by p.letter", [cdn]);
  const projects = (await d.query<Record<string, unknown>>(
    "select c.*, p.letter from capital_project c left join proposition p on p.id = c.proposition_id where c.cdn = $1 order by c.fy, c.estimated_cost desc nulls last", [cdn]))
    .map((p) => ({ ...p, estimated_cost: num(p.estimated_cost), budget: num(p.budget), fy: Number(p.fy) }));
  const bonds = (await d.query<Record<string, unknown>>("select * from bond_issue where cdn = $1 order by fy", [cdn]))
    .map((b) => ({ ...b, par_amount: Number(b.par_amount), fy: Number(b.fy) }));
  return {
    lea: lea as { cdn: string; name: string; lea_type: "district" | "charter"; county: string; region_name: string; region_city: string; esc_region_id: number },
    rates,
    elections: elections.map((e) => ({
      id: Number(e.id), fy: Number(e.fy), date: String(e.election_date), type: String(e.election_type), source: String(e.source),
      propositions: props.filter((p) => Number(p.election_id) === Number(e.id)).map((p) => ({
        letter: String(p.letter), ballot: String(p.ballot_language), purpose: String(p.purpose), amount: num(p.amount),
        projectedIs: num(p.projected_is_rate), proposedMo: num(p.proposed_mo_rate),
        votesFor: Number(p.votes_for), votesAgainst: Number(p.votes_against), passed: Boolean(p.passed),
      })),
    })),
    projects: projects as unknown as { id: number; fy: number; name: string; project_type: string; funding_source: string; estimated_cost: number | null; budget: number | null; square_feet: number | null; status: string; letter: string | null }[],
    bonds: bonds as unknown as { id: number; fy: number; series_name: string; par_amount: number; fasrg_function: string | null; use_of_proceeds: string | null }[],
  };
}

export const money = (n: number | null | undefined) =>
  n == null ? "—" : n >= 1_000_000_000 ? `$${(n / 1_000_000_000).toLocaleString("en-US", { maximumFractionDigits: 2 })}B` : n >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString("en-US", { maximumFractionDigits: 1 })}M` : `$${n.toLocaleString("en-US")}`;
export const rate = (n: number | null | undefined) => (n == null ? "—" : `$${n.toFixed(4)}`);
export const PURPOSE_LABEL: Record<string, string> = {
  instructional_facilities: "School facilities", technology: "Technology", stadium: "Stadium / athletics",
  recreation: "Recreation", housing: "Teacher housing", refunding: "Refunding", mo_tax: "M&O tax rate", other: "Other",
};
export const TYPE_LABEL: Record<string, string> = { bond: "Bond election", vatre: "Voter-approval tax rate election (VATRE)", mo_tax: "M&O tax election" };
