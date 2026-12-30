import { revalidatePath } from "next/cache";
import { reviewCorrection } from "@/lib/corrections";
import { db } from "@/lib/db";
import { OPEN_FY } from "@/lib/submissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Agency review" };

const STATUS_LABEL: Record<string, string> = { new: "New", in_review: "In review", accepted: "Accepted", rejected: "Rejected" };

export default async function Review() {
  const d = await db();
  const byRegion = await d.query<{ id: number; city: string; total: number; not_started: number; draft: number; submitted: number; certified: number }>(`
    select r.id, r.city, count(l.cdn)::int total,
      count(*) filter (where s.status is null)::int not_started,
      count(*) filter (where s.status = 'draft')::int draft,
      count(*) filter (where s.status = 'submitted')::int submitted,
      count(*) filter (where s.status = 'certified')::int certified
    from esc_region r join lea l on l.esc_region_id = r.id left join submission s on s.cdn = l.cdn and s.fy = $1
    group by r.id, r.city order by r.id`, [OPEN_FY]);
  const totals = byRegion.reduce((t, r) => ({ total: t.total + r.total, done: t.done + r.submitted + r.certified }), { total: 0, done: 0 });
  const unconfirmed = await d.query<{ cdn: string; name: string; fy: number }>(
    "select l.cdn, l.name, t.fy from tax_rate t join lea l using (cdn) where t.confirmed_at is null order by l.name");
  const corrections = await d.query<Record<string, string>>(
    "select c.tracking_code, c.cdn, l.name, c.fy, c.field_label, c.current_value, c.proposed_value, c.reason, c.status, to_char(c.created_at, 'YYYY-MM-DD') created from correction_request c join lea l using (cdn) order by c.status = 'new' desc, c.created_at");
  const [reviewer] = await d.query<{ id: number }>("select id from app_user where role = 'tea_reviewer' limit 1");

  async function decide(form: FormData) {
    "use server";
    const code = String(form.get("code"));
    const status = String(form.get("status")) as "in_review" | "accepted" | "rejected";
    if (!["in_review", "accepted", "rejected"].includes(status)) return;
    await reviewCorrection(code, status, String(form.get("note") ?? ""), reviewer.id);
    revalidatePath("/review");
  }

  return (
    <>
      <h1>Agency review</h1>
      <div className="usa-alert usa-alert--info usa-alert--slim"><div className="usa-alert__body"><p className="usa-alert__text">In the live system this page needs a TEA reviewer role from TEA Login. The prototype leaves it open so evaluators can try it.</p></div></div>

      <h2>FY{OPEN_FY} collection: completeness</h2>
      <div className="stat-row">
        <div className="stat"><span className="value">{totals.total ? Math.round((totals.done / totals.total) * 100) : 0}%</span><span className="label">of LEAs submitted or certified</span></div>
        <div className="stat"><span className="value">{totals.total - totals.done}</span><span className="label">LEAs still to submit (reminders go to these)</span></div>
        <div className="stat"><span className="value">{unconfirmed.length}</span><span className="label">pre-loaded rates awaiting LEA confirmation</span></div>
      </div>
      <table className="usa-table usa-table--striped">
        <caption>Submission status by Education Service Center region</caption>
        <thead><tr><th scope="col">Region</th><th scope="col">LEAs</th><th scope="col">Not started</th><th scope="col">Draft</th><th scope="col">Submitted</th><th scope="col">Certified</th></tr></thead>
        <tbody>{byRegion.map((r) => <tr key={r.id}><th scope="row">{r.id} ({r.city})</th><td>{r.total}</td><td>{r.not_started}</td><td>{r.draft}</td><td>{r.submitted}</td><td>{r.certified}</td></tr>)}</tbody>
      </table>

      <h2>Proposed corrections</h2>
      {corrections.map((c) => (
        <div key={c.tracking_code} className="border-1px border-base-lighter radius-md padding-2 margin-bottom-2">
          <h3 className="margin-top-0">{c.tracking_code} · <a href={`/lea/${c.cdn}`}>{c.name}</a> · {STATUS_LABEL[c.status]}</h3>
          <p><strong>{c.field_label}</strong>{c.fy ? ` (FY${c.fy})` : ""}: {c.current_value ?? "—"} → <strong>{c.proposed_value}</strong></p>
          <p className="font-body-xs">Reason: {c.reason} · received {c.created}</p>
          {(c.status === "new" || c.status === "in_review") && (
            <form action={decide} className="usa-form maxw-none">
              <input type="hidden" name="code" value={c.tracking_code} />
              <label className="usa-label" htmlFor={`note-${c.tracking_code}`}>Note to requester and LEA</label>
              <input className="usa-input" id={`note-${c.tracking_code}`} name="note" />
              <div className="margin-top-1">
                <button className="usa-button usa-button--outline" name="status" value="in_review">Mark in review</button>
                <button className="usa-button" name="status" value="accepted">Accept and ask LEA to confirm</button>
                <button className="usa-button usa-button--secondary" name="status" value="rejected">Reject</button>
              </div>
            </form>
          )}
        </div>
      ))}
    </>
  );
}
