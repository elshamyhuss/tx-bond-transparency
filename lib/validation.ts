import { electionDateProblem, type ElectionType } from "./fiscal";

// Thresholds live in the validation_rule table so TEA can change them without a release.
// These defaults mirror the seeded rows and are used by tests and by the in-browser survey.
export type RuleParams = {
  maxIsRate: number;          // per $100 valuation; new bonds must meet the 50-cent debt test
  maxMoRate: number;          // highest M&O rate a district may levy
  voteSwingWarning: number;   // turnout change between consecutive elections that deserves a second look
};

export const DEFAULT_PARAMS: RuleParams = { maxIsRate: 0.5, maxMoRate: 1.17, voteSwingWarning: 3 };

export type Finding = { rule: string; severity: "error" | "warning"; field: string; message: string };

export type PropositionInput = {
  letter: string;
  ballotLanguage: string;
  purpose: string;
  amount?: number | null;
  projectedIsRate?: number | null;
  votesFor?: number | null;
  votesAgainst?: number | null;
};

export type ElectionInput = { type: ElectionType; date: string; propositions: PropositionInput[] };

export type SubmissionInput = {
  leaType: "district" | "charter";
  moRate?: number | null;
  isRate?: number | null;
  voterApprovalMoRate?: number | null;
  heldElection: boolean;
  elections: ElectionInput[];
  projects: { name: string; estimatedCost?: number | null; budget?: number | null; fasrgFunction?: string | null }[];
};

export function validateSubmission(s: SubmissionInput, p: RuleParams = DEFAULT_PARAMS): Finding[] {
  const f: Finding[] = [];
  const push = (rule: string, severity: Finding["severity"], field: string, message: string) =>
    f.push({ rule, severity, field, message });

  if (s.leaType === "district") {
    if (s.moRate == null) push("MO_RATE_REQUIRED", "error", "moRate", "Enter the adopted maintenance & operations (M&O) tax rate.");
    if (s.isRate == null) push("IS_RATE_REQUIRED", "error", "isRate", "Enter the adopted interest & sinking (I&S) tax rate. Enter 0 if the district has no debt.");
    if (s.moRate != null && s.moRate > p.maxMoRate)
      push("MO_RATE_HIGH", "warning", "moRate", `An M&O rate above $${p.maxMoRate.toFixed(4)} is unusual. Confirm the rate per $100 of valuation.`);
    if (s.isRate != null && s.isRate > p.maxIsRate)
      push("IS_RATE_HIGH", "warning", "isRate", `An I&S rate above $${p.maxIsRate.toFixed(2)} is uncommon because new bonds must meet the 50-cent debt test. Confirm the rate, or explain it.`);
    if (s.moRate != null && s.voterApprovalMoRate != null && s.moRate > s.voterApprovalMoRate) {
      const vatre = s.elections.some((e) => e.type === "vatre");
      if (!vatre)
        push("MO_ABOVE_VAR_NO_VATRE", "error", "moRate", "The M&O rate is above the voter-approval rate, so a November VATRE must be reported.");
    }
  }

  if (s.heldElection && s.elections.length === 0)
    push("ELECTION_MISSING", "error", "elections", "You said the LEA held an election. Add at least one election.");

  s.elections.forEach((e, i) => {
    const dateProblem = electionDateProblem(e.type, e.date);
    if (dateProblem) push("ELECTION_DATE", "error", `elections.${i}.date`, dateProblem);
    if (e.propositions.length === 0) push("PROP_MISSING", "error", `elections.${i}`, "Add each proposition that was on the ballot.");
    e.propositions.forEach((pr, j) => {
      const at = `elections.${i}.propositions.${j}`;
      if (!pr.ballotLanguage || pr.ballotLanguage.trim().length < 20)
        push("BALLOT_LANGUAGE", "error", `${at}.ballotLanguage`, `Proposition ${pr.letter}: paste the full ballot language as printed.`);
      if (e.type === "bond" && !(pr.amount && pr.amount > 0))
        push("BOND_AMOUNT", "error", `${at}.amount`, `Proposition ${pr.letter}: enter the principal amount authorized.`);
      if (e.type === "bond" && s.leaType === "district" && pr.projectedIsRate == null)
        push("PROJECTED_IS", "warning", `${at}.projectedIsRate`, `Proposition ${pr.letter}: the voter information document states a projected I&S rate. Enter it if available.`);
      if (pr.votesFor == null || pr.votesAgainst == null)
        push("VOTES_MISSING", "error", `${at}.votes`, `Proposition ${pr.letter}: enter canvassed votes for and against.`);
      else if (pr.votesFor === pr.votesAgainst)
        push("VOTES_TIE", "warning", `${at}.votes`, `Proposition ${pr.letter}: a tie fails. Confirm the canvassed totals.`);
    });
  });

  s.projects.forEach((pr, i) => {
    const at = `projects.${i}`;
    if (pr.estimatedCost != null && pr.budget != null && pr.budget > pr.estimatedCost * 1.25)
      push("BUDGET_OVER", "warning", `${at}.budget`, `${pr.name}: the budget is more than 25% above the estimated cost. Add a note if this is expected.`);
    if (s.leaType === "charter" && !pr.fasrgFunction)
      push("FASRG_REQUIRED", "error", `${at}.fasrgFunction`, `${pr.name}: charter schools must code each use of proceeds to a FASRG function.`);
  });

  return f;
}

export const blocking = (findings: Finding[]) => findings.some((x) => x.severity === "error");
