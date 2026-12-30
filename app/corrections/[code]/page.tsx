import { notFound } from "next/navigation";
import { correctionByCode } from "@/lib/corrections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Correction status" };

const LABEL: Record<string, string> = { new: "Received", in_review: "Being reviewed", accepted: "Accepted: the data will be updated", rejected: "Not accepted" };

export default async function Status({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string }> }) {
  const r = await correctionByCode((await params).code);
  if (!r) notFound();
  const fresh = (await searchParams).new;
  return (
    <>
      {fresh && <div className="usa-alert usa-alert--success" role="status"><div className="usa-alert__body"><h2 className="usa-alert__heading">Correction received</h2><p className="usa-alert__text">Keep your tracking code: <strong>{String(r.tracking_code)}</strong>. You can check this page at any time.</p></div></div>}
      <h1>Correction {String(r.tracking_code)}</h1>
      <dl>
        <dt className="text-bold">LEA</dt><dd><a href={`/lea/${r.cdn}`}>{String(r.lea_name)}</a></dd>
        <dt className="text-bold">Figure</dt><dd>{String(r.field_label)}{r.fy ? ` (FY${r.fy})` : ""}</dd>
        <dt className="text-bold">Proposed value</dt><dd>{String(r.proposed_value)}</dd>
        <dt className="text-bold">Status</dt><dd>{LABEL[String(r.status)]}</dd>
        {r.reviewer_note ? <><dt className="text-bold">Reviewer note</dt><dd>{String(r.reviewer_note)}</dd></> : null}
      </dl>
    </>
  );
}
