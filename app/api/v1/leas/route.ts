import { toCsv } from "@/lib/csv";
import { listLeas } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Open-data API: GET /api/v1/leas?q=&region=&type=&purpose=&format=json|csv */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const region = u.searchParams.get("region");
  const leas = await listLeas({
    q: u.searchParams.get("q") ?? undefined, region: region ? Number(region) : undefined,
    type: u.searchParams.get("type") ?? undefined, purpose: u.searchParams.get("purpose") ?? undefined,
  });
  if (u.searchParams.get("format") === "csv") {
    const rows = [["cdn", "name", "lea_type", "esc_region", "county", "latest_mo_rate", "latest_is_rate", "bonds_approved_or_issued", "elections"],
      ...leas.map((l) => [l.cdn, l.name, l.lea_type, l.esc_region_id, l.county, l.latest_mo, l.latest_is, l.bonds_authorized, l.elections])];
    return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="leas.csv"' } });
  }
  return Response.json({ data: leas, note: "Fictional prototype data." });
}
