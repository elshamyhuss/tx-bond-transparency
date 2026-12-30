import { notFound } from "next/navigation";
import { fiscalYearLabel } from "@/lib/fiscal";
import { leaProfile, money, PURPOSE_LABEL, rate, TYPE_LABEL } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ cdn: string }> }) {
  const p = await leaProfile((await params).cdn);
  return { title: p?.lea.name ?? "Not found" };
}

export default async function LeaPage({ params }: { params: Promise<{ cdn: string }> }) {
  const { cdn } = await params;
  const p = await leaProfile(cdn);
  if (!p) notFound();
  const { lea, rates, elections, projects, bonds } = p;
  const maxTotal = Math.max(1.5, ...rates.map((r) => r.mo + r.is));

  return (
    <>
      <nav className="usa-breadcrumb" aria-label="Breadcrumbs"><ol className="usa-breadcrumb__list">
        <li className="usa-breadcrumb__list-item"><a className="usa-breadcrumb__link" href="/">Find an LEA</a></li>
        <li className="usa-breadcrumb__list-item usa-current" aria-current="page">{lea.name}</li>
      </ol></nav>
      <h1 className="margin-bottom-0">{lea.name}</h1>
      <p className="margin-top-1">{lea.lea_type === "charter" ? "Open-enrollment charter school" : "Independent school district"} · CDN {lea.cdn} · {lea.county} · ESC Region {lea.esc_region_id} ({lea.region_city})</p>
      <p>
        <a className="usa-button usa-button--outline" href={`/api/v1/leas/${lea.cdn}?format=csv`}>Download this LEA&rsquo;s data (CSV)</a>
        <a className="usa-button usa-button--outline" href={`/api/v1/leas/${lea.cdn}`}>JSON (open data API)</a>
        <a className="usa-button usa-button--secondary" href={`/lea/${lea.cdn}/correct`}>Propose a correction</a>
      </p>

      {lea.lea_type === "district" && (
        <section aria-labelledby="rates">
          <h2 id="rates">Property tax rates</h2>
          <p>Per $100 of taxable value. The rate set in a tax year funds the following state fiscal year.</p>
          <div className="bars" aria-hidden="true">
            {rates.map((r) => (
              <div className="bar" key={r.fy}>
                <div className="seg-is" style={{ height: `${(r.is / maxTotal) * 120}px` }} />
                <div className="seg-mo" style={{ height: `${(r.mo / maxTotal) * 120}px` }} />
                <div>FY{r.fy}</div>
              </div>
            ))}
          </div>
          <p className="legend font-body-2xs" aria-hidden="true"><span className="seg-mo" />Maintenance &amp; operations (M&amp;O)<span className="seg-is" />Interest &amp; sinking (I&amp;S, pays bond debt)</p>
          <table className="usa-table">
            <caption>Tax rates by fiscal year</caption>
            <thead><tr><th scope="col">Fiscal year</th><th scope="col">M&amp;O</th><th scope="col">Voter-approval M&amp;O rate</th><th scope="col">I&amp;S</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
            <tbody>{rates.map((r) => (
              <tr key={r.fy}><th scope="row">{fiscalYearLabel(r.fy)}</th><td>{rate(r.mo)}</td><td>{rate(r.varRate)}</td><td>{rate(r.is)}</td><td>{rate(r.mo + r.is)}</td>
                <td>{r.confirmed ? "Confirmed by LEA" : <span className="badge badge--pending">Pre-loaded from agency file, awaiting LEA confirmation</span>}</td></tr>
            ))}</tbody>
          </table>
        </section>
      )}

      <section aria-labelledby="elections">
        <h2 id="elections">Elections</h2>
        {elections.length === 0 && <p>No bond or tax elections reported for FY2025–FY2026.</p>}
        {elections.map((e) => (
          <div key={e.id} className="margin-bottom-4">
            <h3>{TYPE_LABEL[e.type]}: {new Date(`${e.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })} <span className="text-normal font-body-sm">(FY{e.fy})</span></h3>
            {e.propositions.map((pr) => {
              const total = pr.votesFor + pr.votesAgainst;
              return (
                <div key={pr.letter} className="margin-bottom-2">
                  <h4 className="margin-bottom-1">Proposition {pr.letter}: {PURPOSE_LABEL[pr.purpose]} {pr.amount != null && `· ${money(pr.amount)}`} <span className={`badge ${pr.passed ? "badge--pass" : "badge--fail"}`}>{pr.passed ? "Passed" : "Failed"}</span></h4>
                  <blockquote className="ballot">{pr.ballot}</blockquote>
                  <p className="font-body-xs">
                    For {pr.votesFor.toLocaleString()} ({total ? Math.round((pr.votesFor / total) * 100) : 0}%) · Against {pr.votesAgainst.toLocaleString()}
                    {pr.projectedIs != null && <> · Projected I&amp;S rate {rate(pr.projectedIs)}</>}
                    {pr.proposedMo != null && <> · Proposed M&amp;O rate {rate(pr.proposedMo)}</>}
                  </p>
                </div>
              );
            })}
          </div>
        ))}
      </section>

      {bonds.length > 0 && (
        <section aria-labelledby="bonds">
          <h2 id="bonds">Bonds issued</h2>
          <table className="usa-table"><thead><tr><th scope="col">FY</th><th scope="col">Series</th><th scope="col">Par amount</th><th scope="col">FASRG function</th><th scope="col">Use of proceeds</th></tr></thead>
            <tbody>{bonds.map((b) => <tr key={b.id}><td>{b.fy}</td><td>{b.series_name}</td><td>{money(b.par_amount)}</td><td>{b.fasrg_function}</td><td>{b.use_of_proceeds}</td></tr>)}</tbody></table>
        </section>
      )}

      <section aria-labelledby="projects">
        <h2 id="projects">Capital projects</h2>
        {projects.length === 0 ? <p>No capital projects reported.</p> : (
          <div className="usa-table-container--scrollable" tabIndex={0}>
            <table className="usa-table usa-table--striped">
              <thead><tr><th scope="col">FY</th><th scope="col">Project</th><th scope="col">Funded by</th><th scope="col">Estimated cost</th><th scope="col">Budget</th><th scope="col">Size (sq ft)</th><th scope="col">Status</th></tr></thead>
              <tbody>{projects.map((c) => (
                <tr key={c.id}><td>{c.fy}</td><th scope="row">{c.name}</th><td>{c.funding_source === "bond" ? `Bond${c.letter ? `, Prop. ${c.letter}` : ""}` : c.funding_source}</td>
                  <td>{money(c.estimated_cost)}</td><td>{money(c.budget)}</td><td>{c.square_feet?.toLocaleString() ?? "—"}</td><td>{c.status}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
