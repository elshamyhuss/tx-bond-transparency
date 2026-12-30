import { randomBytes } from "node:crypto";
import { z } from "zod";
import { audit, db } from "./db";

export const CorrectionInput = z.object({
  cdn: z.string().regex(/^\d{6}$/),
  fy: z.coerce.number().int().min(2025).max(2100).optional(),
  fieldLabel: z.string().trim().min(3, "Say which figure is wrong.").max(200),
  currentValue: z.string().trim().max(500).optional(),
  proposedValue: z.string().trim().min(1, "Enter the correct value.").max(500),
  reason: z.string().trim().min(10, "Tell us where the correct value comes from (at least 10 characters).").max(4000),
  requesterName: z.string().trim().max(200).optional(),
  requesterEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid email address, or leave it blank.")]).optional(),
});

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O or 1/I/L, so codes read cleanly over the phone

export function trackingCode(): string {
  const b = randomBytes(6);
  const ch = (i: number) => ALPHABET[b[i] % ALPHABET.length];
  return `BTD-${ch(0)}${ch(1)}${ch(2)}${ch(3)}-${(b[4] % 90) + 10}`;
}

export async function createCorrection(input: z.infer<typeof CorrectionInput>) {
  const d = await db();
  return d.transaction(async (t) => {
    const code = trackingCode();
    await t.query(
      `insert into correction_request (tracking_code, cdn, fy, field_label, current_value, proposed_value, reason, requester_name, requester_email)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [code, input.cdn, input.fy ?? null, input.fieldLabel, input.currentValue || null, input.proposedValue, input.reason, input.requesterName || null, input.requesterEmail || null],
    );
    await audit(t, { channel: "correction", entity: "correction_request", entityId: code, action: "insert", after: { ...input, requesterEmail: input.requesterEmail ? "(withheld)" : null } });
    return code;
  });
}

export async function correctionByCode(code: string) {
  const d = await db();
  const [r] = await d.query<Record<string, unknown>>(
    "select c.*, l.name lea_name from correction_request c join lea l using (cdn) where tracking_code = $1", [code.trim().toUpperCase()]);
  return r ?? null;
}

export async function reviewCorrection(code: string, status: "in_review" | "accepted" | "rejected", note: string, reviewerId: number) {
  const d = await db();
  return d.transaction(async (t) => {
    const [before] = await t.query<Record<string, unknown>>("select status, reviewer_note from correction_request where tracking_code = $1", [code]);
    if (!before) throw new Error("Unknown tracking code");
    await t.query("update correction_request set status = $2, reviewer_note = $3, reviewer_id = $4, reviewed_at = now() where tracking_code = $1", [code, status, note || null, reviewerId]);
    await audit(t, { actorId: reviewerId, channel: "tea", entity: "correction_request", entityId: code, action: "update", before, after: { status, reviewer_note: note } });
  });
}
