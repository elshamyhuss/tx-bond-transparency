import { describe, expect, it } from "vitest";
import { electionDateProblem, fiscalYearFor, fiscalYearOfDate, taxYearFor } from "../lib/fiscal";

describe("fiscal and tax years", () => {
  it("maps FY2025 to tax year 2024 and back", () => {
    expect(taxYearFor(2025)).toBe(2024);
    expect(fiscalYearFor(2024)).toBe(2025);
  });
  it("starts a new fiscal year on September 1", () => {
    expect(fiscalYearOfDate(new Date("2025-08-31T12:00:00Z"))).toBe(2025);
    expect(fiscalYearOfDate(new Date("2025-09-01T12:00:00Z"))).toBe(2026);
  });
});

describe("uniform election dates", () => {
  it("accepts May and November bond elections", () => {
    expect(electionDateProblem("bond", "2025-05-03")).toBeNull();
    expect(electionDateProblem("bond", "2025-11-04")).toBeNull();
  });
  it("rejects other months", () => {
    expect(electionDateProblem("bond", "2025-03-04")).toMatch(/May or November/);
  });
  it("allows VATREs in November only", () => {
    expect(electionDateProblem("vatre", "2025-05-03")).toMatch(/November only/);
    expect(electionDateProblem("vatre", "2025-11-04")).toBeNull();
  });
});
