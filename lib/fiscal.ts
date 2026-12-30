// Texas state fiscal years run September 1 to August 31 and are named for the year they end in.
// School-district tax years are calendar years, and the rate adopted in tax year N funds fiscal year N + 1.

export const FIRST_FISCAL_YEAR = 2025;

export function taxYearFor(fy: number): number {
  return fy - 1;
}

export function fiscalYearFor(taxYear: number): number {
  return taxYear + 1;
}

/** The state fiscal year that contains a date. */
export function fiscalYearOfDate(d: Date): number {
  const month = d.getUTCMonth() + 1;
  return month >= 9 ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
}

export function fiscalYearLabel(fy: number): string {
  return `FY${fy} (Sep ${fy - 1} – Aug ${fy}) · tax year ${taxYearFor(fy)}`;
}

export type ElectionType = "bond" | "vatre" | "mo_tax";

/**
 * Uniform election dates: bond and M&O tax elections in May or November;
 * voter-approval tax rate elections (VATREs) in November only.
 */
export function electionDateProblem(type: ElectionType, isoDate: string): string | null {
  const d = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "Enter a valid date.";
  const month = d.getUTCMonth() + 1;
  if (type === "vatre" && month !== 11) return "Voter-approval tax rate elections are held in November only.";
  if (month !== 5 && month !== 11) return "School bond and tax elections are held on the May or November uniform election date.";
  return null;
}

export function fiscalYearsThrough(lastFy: number): number[] {
  const out: number[] = [];
  for (let fy = FIRST_FISCAL_YEAR; fy <= lastFy; fy++) out.push(fy);
  return out;
}
