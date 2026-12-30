import { audit, db } from "./db";
import { blocking, validateSubmission, type Finding, type SubmissionInput } from "./validation";

export const OPEN_FY = 2027;

export type Answers = SubmissionInput & { acknowledgements?: Record<string, string>; confirmedPrior?: boolean };

export async function loadSubmission(cdn: string) {
  const d = await db();
  const [lea] = await d.query<{ cdn: string; name: string; lea_type: "district" | "charter" }>("select cdn, name, lea_type from lea where cdn = $1", [cdn]);
  if (!lea) return null;
  const [sub] = await d.query<{ status: string; answers: Answers; updated_at: string }>("select status, answers, updated_at from submission where cdn = $1 and fy = $2", [cdn, OPEN_FY]);
  const [prior] = await d.query<{ mo_rate: string; is_rate: string; voter_approval_mo_rate: string | null; source: string }>(
    "select mo_rate, is_rate, voter_approval_mo_rate, source from tax_rate where cdn = $1 order by fy desc limit 1", [cdn]);
  return {
    lea,
    status: sub?.status ?? "not_started",
    answers: (sub?.answers && Object.keys(sub.answers).length ? sub.answers : null) as Answers | null,
    prior: prior ? { mo: Number(prior.mo_rate), is: Number(prior.is_rate), varRate: prior.voter_approval_mo_rate == null ? null : Number(prior.voter_approval_mo_rate), source: prior.source } : null,
  };
}

export type SaveResult = { ok: boolean; status: string; findings: Finding[]; message: string };

/** Save a draft, or submit. Submitting re-runs every rule on the server: errors block, warnings need a written explanation. */
export async function saveSubmission(cdn: string, answers: Answers, action: "save" | "submit", userId: number | null): Promise<SaveResult> {
  const findings = validateSubmission(answers);
  const d = await db();
  return d.transaction(async (t) => {
    const [before] = await t.query<{ id: number; status: string; answers: unknown }>("select id, status, answers from submission where cdn = $1 and fy = $2", [cdn, OPEN_FY]);
    if (before && (before.status === "submitted" || before.status === "certified"))
      return { ok: false, status: before.status, findings, message: "This report was already submitted. Ask the agency to return it if a change is needed." };
    if (action === "submit") {
      if (blocking(findings)) return { ok: false, status: before?.status ?? "not_started", findings, message: "Fix the errors before submitting." };
      const unexplained = findings.filter((f) => f.severity === "warning" && !(answers.acknowledgements?.[`${f.rule}:${f.field}`] ?? "").trim());
      if (unexplained.length) return { ok: false, status: before?.status ?? "not_started", findings, message: "Explain each warning before submitting." };
    }
    const status = action === "submit" ? "submitted" : "draft";
    const [row] = await t.query<{ id: number }>(
      `insert into submission (cdn, fy, status, answers, submitted_by, submitted_at, updated_at) values ($1,$2,$3,$4,$5,$6, now())
       on conflict (cdn, fy) do update set status = excluded.status, answers = excluded.answers, submitted_by = excluded.submitted_by, submitted_at = excluded.submitted_at, updated_at = now()
       returning id`,
      [cdn, OPEN_FY, status, JSON.stringify(answers), userId, action === "submit" ? new Date().toISOString() : null]);
    await t.query("delete from validation_result where submission_id = $1", [row.id]);
    for (const f of findings)
      await t.query("insert into validation_result (submission_id, rule_code, field_path, message, acknowledgement) select $1,$2,$3,$4,$5 where exists (select 1 from validation_rule where code = $2)",
        [row.id, f.rule, f.field, f.message, answers.acknowledgements?.[`${f.rule}:${f.field}`] ?? null]);
    await audit(t, { actorId: userId, channel: "lea", entity: "submission", entityId: `${cdn}:${OPEN_FY}`, action: before ? "update" : "insert", before: before?.answers ?? null, after: answers });
    return { ok: true, status, findings, message: action === "submit" ? "Submitted. Your superintendent or delegate will be asked to certify it." : "Draft saved." };
  });
}
