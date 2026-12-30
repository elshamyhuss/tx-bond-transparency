// Minimal RFC 4180 CSV reader/writer, used for the project-list template upload and public downloads.

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}

export const PROJECT_TEMPLATE_HEADERS = ["project_name", "project_type", "funding_source", "estimated_cost", "budget", "square_feet", "status", "fasrg_function"] as const;

const PROJECT_TYPES = ["new_campus", "renovation", "addition", "athletics", "technology", "safety", "transportation", "land", "other"];
const FUNDING = ["bond", "mo_fund_balance", "grant", "other"];
const STATUSES = ["planned", "design", "construction", "complete", "cancelled"];

export type ProjectRow = {
  name: string; projectType: string; fundingSource: string;
  estimatedCost: number | null; budget: number | null; squareFeet: number | null;
  status: string; fasrgFunction: string | null;
};

/** Parse the fixed project-list template; returns rows plus row-level errors (1-based spreadsheet row numbers). */
export function parseProjectTemplate(text: string): { rows: ProjectRow[]; errors: string[] } {
  const all = parseCsv(text);
  const errors: string[] = [];
  if (all.length === 0) return { rows: [], errors: ["The file is empty."] };
  const header = all[0].map((h) => h.trim().toLowerCase());
  const missing = PROJECT_TEMPLATE_HEADERS.filter((h) => !header.includes(h));
  if (missing.length) return { rows: [], errors: [`The header row is missing: ${missing.join(", ")}. Download the template and keep its first row.`] };
  const col = (r: string[], name: string) => (r[header.indexOf(name)] ?? "").trim();
  const num = (v: string, line: number, label: string) => {
    if (v === "") return null;
    const n = Number(v.replace(/[$,]/g, ""));
    if (!Number.isFinite(n) || n < 0) { errors.push(`Row ${line}: ${label} must be a positive number.`); return null; }
    return n;
  };
  const rows: ProjectRow[] = [];
  all.slice(1).forEach((r, idx) => {
    const line = idx + 2;
    const name = col(r, "project_name");
    if (!name) { errors.push(`Row ${line}: project_name is required.`); return; }
    const projectType = col(r, "project_type") || "other";
    const fundingSource = col(r, "funding_source") || "bond";
    const status = col(r, "status") || "planned";
    if (!PROJECT_TYPES.includes(projectType)) errors.push(`Row ${line}: project_type "${projectType}" is not one of ${PROJECT_TYPES.join(", ")}.`);
    if (!FUNDING.includes(fundingSource)) errors.push(`Row ${line}: funding_source "${fundingSource}" is not one of ${FUNDING.join(", ")}.`);
    if (!STATUSES.includes(status)) errors.push(`Row ${line}: status "${status}" is not one of ${STATUSES.join(", ")}.`);
    const fasrg = col(r, "fasrg_function");
    if (fasrg && !/^\d{2}$/.test(fasrg)) errors.push(`Row ${line}: fasrg_function must be a two-digit FASRG function code.`);
    rows.push({
      name, projectType, fundingSource, status,
      estimatedCost: num(col(r, "estimated_cost"), line, "estimated_cost"),
      budget: num(col(r, "budget"), line, "budget"),
      squareFeet: num(col(r, "square_feet"), line, "square_feet"),
      fasrgFunction: fasrg || null,
    });
  });
  return { rows, errors };
}
