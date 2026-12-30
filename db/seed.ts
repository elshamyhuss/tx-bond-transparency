import type { Db } from "../lib/db";

// FICTIONAL SAMPLE DATA. Every LEA, CDN, rate, election and project below is invented for the prototype.
// County codes 901–920 do not exist in Texas, so no CDN here can collide with a real district or charter.

export const ESC_REGIONS: [number, string, string, number, number][] = [
  [1, "Region One ESC", "Edinburg", 26.30, -98.16], [2, "Region 2 ESC", "Corpus Christi", 27.80, -97.40],
  [3, "Region 3 ESC", "Victoria", 28.81, -97.00], [4, "Region 4 ESC", "Houston", 29.76, -95.37],
  [5, "Region 5 ESC", "Beaumont", 30.08, -94.10], [6, "Region 6 ESC", "Huntsville", 30.72, -95.55],
  [7, "Region 7 ESC", "Kilgore", 32.39, -94.88], [8, "Region 8 ESC", "Mount Pleasant", 33.16, -94.97],
  [9, "Region 9 ESC", "Wichita Falls", 33.91, -98.49], [10, "Region 10 ESC", "Richardson", 32.95, -96.73],
  [11, "Region 11 ESC", "Fort Worth", 32.76, -97.33], [12, "Region 12 ESC", "Waco", 31.55, -97.15],
  [13, "Region 13 ESC", "Austin", 30.27, -97.74], [14, "Region 14 ESC", "Abilene", 32.45, -99.73],
  [15, "Region 15 ESC", "San Angelo", 31.46, -100.44], [16, "Region 16 ESC", "Amarillo", 35.22, -101.83],
  [17, "Region 17 ESC", "Lubbock", 33.58, -101.86], [18, "Region 18 ESC", "Midland", 31.99, -102.08],
  [19, "Region 19 ESC", "El Paso", 31.76, -106.49], [20, "Region 20 ESC", "San Antonio", 29.42, -98.49],
];

const DISTRICT_NAMES = [
  "Bluebonnet Creek", "Mesquite Hollow", "Pecan Bayou", "Caddo Prairie", "Lone Oak Valley", "Sabine Bend",
  "Red Bluff", "Copper Ridge", "Cedar Draw", "Llano Springs", "Gulf Breeze", "Prickly Pear", "Brazos Crossing",
  "Caprock", "Agave Flats", "Live Oak Hills", "Big Thicket", "Palo Duro Plains", "Rio Vista", "Comanche Trace",
  "Starlight Mesa", "Twin Windmills", "Cypress Landing", "Painted Canyon",
];
const CHARTER_NAMES = ["Horizon Scholars Academy", "Lantern STEM Charter", "Pathfinder Collegiate", "Northstar Arts Academy"];

// Small deterministic PRNG so the demo looks the same on every start.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const ballot = (amount: number, purpose: string) =>
  purpose === "instructional_facilities"
    ? `The issuance of $${amount.toLocaleString("en-US")} of bonds for the construction, acquisition, renovation, and equipment of school facilities, and the purchase of necessary sites for school facilities, and levying the tax in payment thereof. THIS IS A PROPERTY TAX INCREASE.`
    : purpose === "technology"
      ? `The issuance of $${amount.toLocaleString("en-US")} of bonds for technology equipment and infrastructure, and levying the tax in payment thereof. THIS IS A PROPERTY TAX INCREASE.`
      : `The issuance of $${amount.toLocaleString("en-US")} of bonds for the construction and renovation of a stadium and athletic facilities, and levying the tax in payment thereof. THIS IS A PROPERTY TAX INCREASE.`;

export async function seed(d: Db) {
  const r = rng(45114);
  for (const [id, name, city] of ESC_REGIONS) await d.query("insert into esc_region values ($1,$2,$3)", [id, name, city]);

  await d.query(`insert into fiscal_year (fy, collection_opens, collection_closes, status) values
    (2025, '2025-09-01', '2025-12-15', 'published'),
    (2026, '2026-09-01', '2026-12-15', 'closed'),
    (2027, '2027-01-15', '2027-04-30', 'open')`);

  await d.query(`insert into validation_rule (code, severity, message, params) values
    ('IS_RATE_HIGH', 'warning', 'I&S rate above the 50-cent debt test threshold', '{"maxIsRate": 0.50}'),
    ('MO_RATE_HIGH', 'warning', 'M&O rate above the usual maximum', '{"maxMoRate": 1.17}'),
    ('MO_ABOVE_VAR_NO_VATRE', 'error', 'M&O above voter-approval rate without a VATRE', '{}'),
    ('BUDGET_OVER', 'warning', 'Project budget more than 25% above estimate', '{"ratio": 1.25}'),
    ('FASRG_REQUIRED', 'error', 'Charter use of proceeds needs a FASRG function code', '{}')`);

  await d.query(`insert into app_user (email, display_name, role, cdn) values
    ('reviewer@example.org', 'Sample TEA Reviewer', 'tea_reviewer', null)`);

  const leas: { cdn: string; type: "district" | "charter"; region: number }[] = [];
  DISTRICT_NAMES.forEach((n, i) => leas.push({ cdn: `${901 + (i % 20)}${String(901 + i).slice(-3)}`, type: "district", region: (i % 20) + 1 }));
  CHARTER_NAMES.forEach((n, i) => leas.push({ cdn: `${905 + i * 4}8${String(i + 1).padStart(2, "0")}`, type: "charter", region: [4, 10, 13, 20][i] }));

  for (const [i, l] of leas.entries()) {
    const [, , city, lat, lng] = ESC_REGIONS[l.region - 1];
    const name = l.type === "district" ? `${DISTRICT_NAMES[i]} ISD` : CHARTER_NAMES[i - DISTRICT_NAMES.length];
    await d.query(
      "insert into lea (cdn, name, lea_type, esc_region_id, county, latitude, longitude, website) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [l.cdn, name, l.type, l.region, `${city} (sample) County`, (lat + (r() - 0.5) * 0.9).toFixed(5), (lng + (r() - 0.5) * 0.9).toFixed(5), null],
    );
    await d.query("insert into app_user (email, display_name, role, cdn) values ($1,$2,'lea_submitter',$3)",
      [`submitter.${l.cdn}@example.org`, `Sample submitter, ${name}`, l.cdn]);

    if (l.type === "district") {
      let mo = 0.6669 + Math.round(r() * 1000) / 10000;
      let is = Math.round((0.12 + r() * 0.3) * 10000) / 10000;
      for (const fy of [2025, 2026]) {
        const vatre = fy === 2026 && i % 9 === 4;
        const varRate = Math.round(mo * 10000) / 10000;
        if (vatre) mo = Math.round((mo + 0.06) * 10000) / 10000;
        await d.query(
          "insert into tax_rate (cdn, fy, mo_rate, is_rate, voter_approval_mo_rate, source, confirmed_at) values ($1,$2,$3,$4,$5,$6,$7)",
          [l.cdn, fy, mo, is, varRate, fy === 2026 && i % 5 === 3 ? "tea_file" : "lea", fy === 2026 && i % 5 === 3 ? null : `${fy - 1}-12-01`],
        );
        if (vatre) {
          const [e] = await d.query<{ id: number }>("insert into election (cdn, fy, election_date, election_type) values ($1,$2,'2025-11-04','vatre') returning id", [l.cdn, fy]);
          const yes = 2000 + Math.floor(r() * 4000);
          await d.query("insert into proposition (election_id, letter, ballot_language, purpose, proposed_mo_rate, votes_for, votes_against) values ($1,'A',$2,'mo_tax',$3,$4,$5)",
            [e.id, `Approving the ad valorem tax rate of $${mo.toFixed(4)} per $100 valuation in the district for the current year, a rate that is higher than the voter-approval tax rate, for the purpose of maintenance and operations. THIS IS A PROPERTY TAX INCREASE.`, mo, yes, Math.floor(yes * (0.6 + r() * 0.6))]);
        }
        is = Math.round((is + (r() - 0.4) * 0.03) * 10000) / 10000;
      }
    }

    // Bond elections: about half the LEAs, alternating May 2025 (FY2025) and November 2025 (FY2026).
    if (i % 2 === 0 || l.type === "charter") {
      const fy = i % 4 === 0 ? 2025 : 2026;
      const date = fy === 2025 ? "2025-05-03" : "2025-11-04";
      if (l.type === "charter") {
        const par = 15_000_000 + Math.floor(r() * 30) * 1_000_000;
        await d.query("insert into bond_issue (cdn, fy, series_name, par_amount, issue_date, fasrg_function, use_of_proceeds) values ($1,$2,$3,$4,$5,'81',$6)",
          [l.cdn, fy, `Education Revenue Bonds, Series ${fy - 1}A (sample)`, par, `${fy - 1}-10-15`, "Acquisition and renovation of a campus building"]);
        await d.query("insert into capital_project (cdn, fy, name, project_type, funding_source, estimated_cost, budget, square_feet, status) values ($1,$2,$3,'renovation','bond',$4,$5,$6,'construction')",
          [l.cdn, fy, "Campus acquisition and renovation", par, par, 60000 + Math.floor(r() * 40000)]);
        continue;
      }
      const [e] = await d.query<{ id: number }>("insert into election (cdn, fy, election_date, election_type) values ($1,$2,$3,'bond') returning id", [l.cdn, fy, date]);
      const props: [string, string, number][] = [["A", "instructional_facilities", (40 + Math.floor(r() * 260)) * 1_000_000]];
      if (r() > 0.5) props.push(["B", "technology", (5 + Math.floor(r() * 20)) * 1_000_000]);
      if (r() > 0.6) props.push(["C", "stadium", (15 + Math.floor(r() * 45)) * 1_000_000]);
      for (const [letter, purpose, amount] of props) {
        const votesFor = 1500 + Math.floor(r() * 9000);
        const votesAgainst = Math.floor(votesFor * (purpose === "stadium" ? 0.8 + r() * 0.6 : 0.4 + r() * 0.7));
        const [p] = await d.query<{ id: number; passed: boolean }>(
          "insert into proposition (election_id, letter, ballot_language, purpose, amount, projected_is_rate, votes_for, votes_against) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id, passed",
          [e.id, letter, ballot(amount, purpose), purpose, amount, Math.round((0.2 + r() * 0.25) * 10000) / 10000, votesFor, votesAgainst],
        );
        if (!p.passed) continue;
        const projects: [string, string, number][] =
          purpose === "instructional_facilities"
            ? [["New elementary school", "new_campus", 0.45], ["High school career and technical wing", "addition", 0.3], ["District-wide roof and HVAC renovations", "renovation", 0.2], ["Land for future middle school", "land", 0.05]]
            : purpose === "technology" ? [["Student devices and campus networks", "technology", 1]]
              : [["Stadium renovation", "athletics", 1]];
        for (const [name, type, share] of projects) {
          const est = Math.round(amount * share);
          await d.query(
            "insert into capital_project (cdn, fy, proposition_id, name, project_type, funding_source, estimated_cost, budget, square_feet, status) values ($1,$2,$3,$4,$5,'bond',$6,$7,$8,$9)",
            [l.cdn, fy, p.id, name, type, est, Math.round(est * (0.95 + r() * 0.2)), type === "technology" || type === "land" ? null : 20000 + Math.floor(r() * 120000), fy === 2025 ? "construction" : "design"],
          );
        }
      }
    }
  }

  // FY2027 collection is open: a realistic spread of statuses for the completeness dashboard.
  for (const [i, l] of leas.entries()) {
    const status = i % 6 === 0 ? null : i % 6 === 1 ? "draft" : i % 6 === 2 ? "submitted" : "certified";
    if (!status) continue;
    await d.query("insert into submission (cdn, fy, status, submitted_at, certified_at) values ($1, 2027, $2, $3, $4)",
      [l.cdn, status, status === "draft" ? null : "2027-02-10", status === "certified" ? "2027-02-14" : null]);
  }

  await d.query(`insert into correction_request (tracking_code, cdn, fy, field_label, current_value, proposed_value, reason, requester_name, status, created_at) values
    ('BTD-7Q2K-91', $1, 2026, 'Proposition A votes against', $2, '4,118', 'The county canvass report shows 4,118 votes against.', 'Sample resident', 'new', now() - interval '2 days'),
    ('BTD-3M8X-44', $3, 2025, 'I&S tax rate', '0.2900', '0.2950', 'Adopted rate order lists $0.2950.', null, 'in_review', now() - interval '6 days')`,
    [leas[0].cdn, "3,982", leas[2].cdn]);

  await d.query("insert into import_batch (source, file_name, row_count) values ('tea_tax_rates', 'sample-tax-rates-fy2026.xlsx', 24), ('brb', 'sample-brb-elections-2025.xlsx', 31)");
}
