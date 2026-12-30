import { toCsv } from "@/lib/csv";
import { leaProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** GET /api/v1/leas/{cdn}?format=json|csv: rates, elections, propositions, bonds and projects for one LEA. */
export async function GET(req: Request, { params }: { params: Promise<{ cdn: string }> }) {
  const p = await leaProfile((await params).cdn);
  if (!p) return Response.json({ error: "Unknown CDN" }, { status: 404 });
  if (new URL(req.url).searchParams.get("format") !== "csv") return Response.json({ data: p, note: "Fictional prototype data." });
  const rows: (string | number | null)[][] = [["record", "fiscal_year", "item", "detail", "amount_or_rate", "votes_for", "votes_against", "result"]];
  for (const r of p.rates) {
    rows.push(["tax_rate", r.fy, "M&O rate", r.confirmed ? "confirmed" : "awaiting LEA confirmation", r.mo, null, null, null]);
    rows.push(["tax_rate", r.fy, "I&S rate", r.confirmed ? "confirmed" : "awaiting LEA confirmation", r.is, null, null, null]);
  }
  for (const e of p.elections) for (const pr of e.propositions)
    rows.push(["proposition", e.fy, `${e.type} ${e.date} Prop ${pr.letter}`, pr.ballot, pr.amount ?? pr.proposedMo, pr.votesFor, pr.votesAgainst, pr.passed ? "passed" : "failed"]);
  for (const b of p.bonds) rows.push(["bond_issue", b.fy, b.series_name, `FASRG ${b.fasrg_function ?? ""} ${b.use_of_proceeds ?? ""}`.trim(), b.par_amount, null, null, null]);
  for (const c of p.projects) rows.push(["capital_project", c.fy, c.name, `${c.project_type}; ${c.funding_source}; ${c.status}`, c.estimated_cost, null, null, null]);
  return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="lea-${p.lea.cdn}.csv"` } });
}
