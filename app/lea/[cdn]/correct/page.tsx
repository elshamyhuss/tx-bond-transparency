import { notFound, redirect } from "next/navigation";
import { CorrectionInput, createCorrection } from "@/lib/corrections";
import { leaProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Propose a correction" };

type Props = { params: Promise<{ cdn: string }>; searchParams: Promise<{ error?: string }> };

export default async function CorrectPage({ params, searchParams }: Props) {
  const { cdn } = await params;
  const { error } = await searchParams;
  const p = await leaProfile(cdn);
  if (!p) notFound();

  async function submit(form: FormData) {
    "use server";
    const parsed = CorrectionInput.safeParse({ cdn, ...Object.fromEntries(form) });
    if (!parsed.success) redirect(`/lea/${cdn}/correct?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
    const code = await createCorrection(parsed.data);
    redirect(`/corrections/${code}?new=1`);
  }

  return (
    <>
      <h1>Propose a correction: {p.lea.name}</h1>
      <p className="usa-intro">If a figure on this page is wrong, tell us the correct value and where it comes from. Agency staff review every request, and the LEA is asked to confirm before published data changes.</p>
      {error && <div className="usa-alert usa-alert--error usa-alert--slim" role="alert"><div className="usa-alert__body"><p className="usa-alert__text">{error}</p></div></div>}
      <form className="usa-form usa-form--large" action={submit}>
        <label className="usa-label" htmlFor="fy">Fiscal year</label>
        <select className="usa-select" id="fy" name="fy" defaultValue="2026"><option value="2025">FY2025</option><option value="2026">FY2026</option><option value="2027">FY2027</option></select>
        <label className="usa-label" htmlFor="fieldLabel">Which figure is wrong? <span className="usa-hint">(required)</span></label>
        <input className="usa-input" id="fieldLabel" name="fieldLabel" required placeholder="e.g. Proposition A votes against" />
        <label className="usa-label" htmlFor="currentValue">Value shown now</label>
        <input className="usa-input" id="currentValue" name="currentValue" />
        <label className="usa-label" htmlFor="proposedValue">Correct value <span className="usa-hint">(required)</span></label>
        <input className="usa-input" id="proposedValue" name="proposedValue" required />
        <label className="usa-label" htmlFor="reason">Source or explanation <span className="usa-hint">(required)</span></label>
        <span className="usa-hint" id="reason-hint">For example: the county canvass report, the adopted rate order, or the bond official statement.</span>
        <textarea className="usa-textarea" id="reason" name="reason" aria-describedby="reason-hint" required />
        <fieldset className="usa-fieldset margin-top-3">
          <legend className="usa-legend">Your details (optional)</legend>
          <p className="usa-hint">Only agency reviewers see these. We use your email only to tell you the outcome.</p>
          <label className="usa-label" htmlFor="requesterName">Name</label>
          <input className="usa-input" id="requesterName" name="requesterName" autoComplete="name" />
          <label className="usa-label" htmlFor="requesterEmail">Email</label>
          <input className="usa-input" id="requesterEmail" name="requesterEmail" type="email" autoComplete="email" />
        </fieldset>
        <button className="usa-button margin-top-3" type="submit">Send correction</button>
      </form>
    </>
  );
}
