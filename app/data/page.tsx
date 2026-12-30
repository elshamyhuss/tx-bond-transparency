export const metadata = { title: "Download data" };

export default function Data() {
  return (
    <>
      <h1>Download data</h1>
      <p className="usa-intro">Every figure on this site can be downloaded or read through the open-data API. No account is needed.</p>
      <ul className="usa-list">
        <li><a href="/api/v1/leas?format=csv">All LEAs, latest rates and bond totals (CSV)</a></li>
        <li><a href="/api/v1/leas">All LEAs (JSON)</a></li>
        <li>One LEA: <code>/api/v1/leas/&#123;cdn&#125;</code> (JSON) or <code>/api/v1/leas/&#123;cdn&#125;?format=csv</code></li>
        <li>Filters work on every list endpoint: <code>q</code>, <code>region</code> (1–20), <code>type</code> (district or charter), <code>purpose</code>.</li>
      </ul>
      <h2>Templates for LEAs</h2>
      <p><a href="/templates/capital-projects.csv">Capital project list template (CSV)</a>. Excel files saved as CSV upload the same way.</p>
    </>
  );
}
