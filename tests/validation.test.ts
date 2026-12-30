import { describe, expect, it } from "vitest";
import { blocking, validateSubmission, type SubmissionInput } from "../lib/validation";

const base: SubmissionInput = {
  leaType: "district", moRate: 0.7575, isRate: 0.25, voterApprovalMoRate: 0.7575,
  heldElection: false, elections: [], projects: [],
};
const rules = (s: SubmissionInput) => validateSubmission(s).map((f) => f.rule);

describe("submission validation", () => {
  it("passes a complete district with no election", () => {
    expect(validateSubmission(base)).toEqual([]);
  });
  it("requires both tax rates for districts", () => {
    expect(rules({ ...base, moRate: null, isRate: null })).toEqual(["MO_RATE_REQUIRED", "IS_RATE_REQUIRED"]);
  });
  it("warns, but does not block, on an unusually high I&S rate", () => {
    const f = validateSubmission({ ...base, isRate: 0.62 });
    expect(f.map((x) => x.rule)).toEqual(["IS_RATE_HIGH"]);
    expect(blocking(f)).toBe(false);
  });
  it("requires a VATRE when M&O exceeds the voter-approval rate", () => {
    expect(rules({ ...base, moRate: 0.8, voterApprovalMoRate: 0.7575 })).toContain("MO_ABOVE_VAR_NO_VATRE");
  });
  it("checks each bond proposition", () => {
    const f = rules({
      ...base, heldElection: true,
      elections: [{ type: "bond", date: "2025-05-03", propositions: [{ letter: "A", ballotLanguage: "too short", purpose: "instructional_facilities" }] }],
    });
    expect(f).toEqual(expect.arrayContaining(["BALLOT_LANGUAGE", "BOND_AMOUNT", "PROJECTED_IS", "VOTES_MISSING"]));
  });
  it("requires FASRG codes for charter uses of proceeds", () => {
    expect(rules({ leaType: "charter", heldElection: false, elections: [], projects: [{ name: "Gym" }] })).toEqual(["FASRG_REQUIRED"]);
  });
  it("flags budgets far above the estimate", () => {
    expect(rules({ ...base, projects: [{ name: "HS", estimatedCost: 100, budget: 200 }] })).toEqual(["BUDGET_OVER"]);
  });
});
