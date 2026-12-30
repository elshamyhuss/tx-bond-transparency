import LeaMapLoader from "./components/LeaMapLoader";
import { listLeas, money, PURPOSE_LABEL, rate, regions } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Search = Promise<{ q?: string; region?: string; type?: string; purpose?: string }>;

export default async function Home({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const region = sp.region ? Number(sp.region) : undefined;
  const [leas, regs] = await Promise.all([listLeas({ q: sp.q, region, type: sp.type, purpose: sp.purpose }), regions()]);
  const total = leas.reduce((s, l) => s + l.bonds_authorized, 0);
  const query = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <h1>Find a school district or charter school</h1>
      <p className="usa-intro">See each local education agency&rsquo;s tax rates, bond and tax elections, ballot language and the projects voters approved.</p>

      <form className="usa-form usa-form--large maxw-none" role="search" aria-label="Find an LEA" method="get">
        <div className="grid-row grid-gap">
          <div className="tablet:grid-col-4">
            <label className="usa-label" htmlFor="q">Name or county-district number</label>
            <input className="usa-input" id="q" name="q" defaultValue={sp.q ?? ""} placeholder="e.g. Caprock or 914914" />
          </div>
          <div className="tablet:grid-col-3">
            <label className="usa-label" htmlFor="region">Education Service Center region</label>
            <select className="usa-select" id="region" name="region" defaultValue={sp.region ?? ""}>
              <option value="">All regions</option>
              {regs.map((r) => <option key={r.id} value={r.id}>Region {r.id} ({r.city})</option>)}
            </select>
          </div>
          <div className="tablet:grid-col-2">
            <label className="usa-label" htmlFor="type">Type</label>
            <select className="usa-select" id="type" name="type" defaultValue={sp.type ?? ""}>
              <option value="">Districts and charters</option>
              <option value="district">School districts</option>
              <option value="charter">Charter schools</option>
            </select>
          </div>
          <div className="tablet:grid-col-3">
            <label className="usa-label" htmlFor="purpose">Election or project type</label>
            <select className="usa-select" id="purpose" name="purpose" defaultValue={sp.purpose ?? ""}>
              <option value="">Any</option>
              {Object.entries(PURPOSE_LABEL).filter(([k]) => ["instructional_facilities", "technology", "stadium", "mo_tax"].includes(k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
        <button className="usa-button margin-top-2" type="submit">Search</button>
        <a className="usa-button usa-button--unstyled margin-left-2" href="/">Clear</a>
      </form>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="value">{leas.length}</span><span className="label">matching LEAs</span></div>
        <div className="stat"><span className="value">{money(total)}</span><span className="label">bonds approved or issued (FY2025–FY2026)</span></div>
        <div className="stat"><span className="value">{leas.reduce((s, l) => s + l.elections, 0)}</span><span className="label">bond and tax elections</span></div>
      </div>

      <LeaMapLoader points={leas.map((l) => ({ cdn: l.cdn, name: l.name, lat: l.latitude, lng: l.longitude, type: l.lea_type, detail: `Region ${l.esc_region_id} · ${l.lea_type === "charter" ? "Charter school" : "School district"}` }))} />

      <h2>Results</h2>
      <p><a href={`/api/v1/leas?format=csv${query ? `&${query}` : ""}`}>Download these results (CSV)</a></p>
      <div className="usa-table-container--scrollable" tabIndex={0}>
        <table className="usa-table usa-table--striped width-full">
          <caption className="usa-sr-only">Matching local education agencies</caption>
          <thead><tr><th scope="col">LEA</th><th scope="col">CDN</th><th scope="col">Type</th><th scope="col">ESC region</th><th scope="col">M&amp;O rate</th><th scope="col">I&amp;S rate</th><th scope="col">Bonds approved / issued</th></tr></thead>
          <tbody>
            {leas.map((l) => (
              <tr key={l.cdn}>
                <th scope="row"><a href={`/lea/${l.cdn}`}>{l.name}</a></th>
                <td>{l.cdn}</td><td>{l.lea_type === "charter" ? "Charter" : "District"}</td><td>{l.esc_region_id} ({l.region_city})</td>
                <td>{rate(l.latest_mo)}</td><td>{rate(l.latest_is)}</td><td>{money(l.bonds_authorized)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {leas.length === 0 && <p>No LEAs match. Try fewer filters.</p>}
    </>
  );
}
