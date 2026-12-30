import { describe, expect, it } from "vitest";
import { correctionByCode, createCorrection, reviewCorrection } from "../lib/corrections";
import { db } from "../lib/db";
import { saveSubmission } from "../lib/submissions";
import type { Answers } from "../lib/submissions";

const clean: Answers = { leaType: "district", moRate: 0.7, isRate: 0.62, voterApprovalMoRate: 0.7, heldElection: false, elections: [], projects: [] };

describe("submission workflow", () => {
  it("saves a draft even with problems", async () => {
    const r = await saveSubmission("901901", { ...clean, moRate: null }, "save", null);
    expect(r).toMatchObject({ ok: true, status: "draft" });
  });
  it("blocks submit on errors and on unexplained warnings, then accepts with an explanation", async () => {
    expect((await saveSubmission("901901", { ...clean, moRate: null }, "submit", null)).ok).toBe(false);
    const warned = await saveSubmission("901901", clean, "submit", null);
    expect(warned).toMatchObject({ ok: false, message: expect.stringMatching(/Explain each warning/) });
    const ok = await saveSubmission("901901", { ...clean, acknowledgements: { "IS_RATE_HIGH:isRate": "Voters approved a 2025 bond; rate per adopted order." } }, "submit", null);
    expect(ok).toMatchObject({ ok: true, status: "submitted" });
    const d = await db();
    const [v] = await d.query<{ acknowledgement: string }>("select acknowledgement from validation_result where rule_code = 'IS_RATE_HIGH'");
    expect(v.acknowledgement).toMatch(/adopted order/);
  });
  it("locks a submitted report", async () => {
    expect((await saveSubmission("901901", clean, "save", null)).ok).toBe(false);
  });
});

describe("public corrections", () => {
  it("creates, tracks and reviews a correction with an audit trail", async () => {
    const code = await createCorrection({ cdn: "903903", fieldLabel: "I&S tax rate", proposedValue: "0.3100", reason: "Board rate order dated Aug 2026." });
    expect(code).toMatch(/^BTD-[2-9A-Z]{4}-\d{2}$/);
    const d = await db();
    const [reviewer] = await d.query<{ id: number }>("select id from app_user where role = 'tea_reviewer'");
    await reviewCorrection(code, "accepted", "LEA confirmed.", reviewer.id);
    expect(await correctionByCode(code.toLowerCase())).toMatchObject({ status: "accepted", reviewer_note: "LEA confirmed." });
    const log = await d.query("select action from audit_log where entity = 'correction_request' and entity_id = $1 order by id", [code]);
    expect(log.map((l) => (l as { action: string }).action)).toEqual(["insert", "update"]);
  });
});
