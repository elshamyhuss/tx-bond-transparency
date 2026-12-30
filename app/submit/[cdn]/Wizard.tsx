"use client";

import { useMemo, useState } from "react";
import { parseProjectTemplate } from "@/lib/csv";
import { electionDateProblem } from "@/lib/fiscal";
import { validateSubmission, type ElectionInput, type Finding, type PropositionInput } from "@/lib/validation";
import type { Answers } from "@/lib/submissions";

type Props = {
  cdn: string; name: string; leaType: "district" | "charter"; status: string; fy: number;
  initial: Answers | null; prior: { mo: number; is: number; varRate: number | null; source: string } | null;
};
type Project = Answers["projects"][number] & { projectType?: string; fundingSource?: string; status?: string };

const STEPS = ["Tax rates", "Elections", "Capital projects", "Review and submit"];
const n = (v: string) => (v.trim() === "" ? null : Number(v));

export default function Wizard(p: Props) {
  const charter = p.leaType === "charter";
  const steps = charter ? STEPS.slice(1) : STEPS;
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(() => p.initial ?? {
    leaType: p.leaType, moRate: p.prior?.mo ?? null, isRate: p.prior?.is ?? null, voterApprovalMoRate: p.prior?.varRate ?? null,
    heldElection: false, elections: [], projects: [], acknowledgements: {}, confirmedPrior: false,
  });
  const [status, setStatus] = useState(p.status);
  const [msg, setMsg] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const findings = useMemo(() => validateSubmission(a), [a]);
  const locked = status === "submitted" || status === "certified";
  const set = (patch: Partial<Answers>) => setA((x) => ({ ...x, ...patch }));
  const setElection = (i: number, patch: Partial<ElectionInput>) => set({ elections: a.elections.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const setProp = (i: number, k: number, patch: Partial<PropositionInput>) =>
    setElection(i, { propositions: a.elections[i].propositions.map((pr, j) => (j === k ? { ...pr, ...patch } : pr)) });

  async function send(action: "save" | "submit") {
    setMsg({ kind: "info", text: action === "submit" ? "Submitting…" : "Saving…" });
    const res = await fetch(`/api/submissions/${p.cdn}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, answers: a }) });
    const body = await res.json();
    setMsg({ kind: body.ok ? "success" : "error", text: body.message });
    if (body.status) setStatus(body.status);
  }

  async function upload(file: File) {
    const { rows, errors } = parseProjectTemplate(await file.text());
    setUploadErrors(errors);
    if (!errors.length) set({ projects: rows.map((r) => ({ name: r.name, estimatedCost: r.estimatedCost, budget: r.budget, fasrgFunction: r.fasrgFunction, projectType: r.projectType, fundingSource: r.fundingSource, status: r.status })) });
  }

  const current = steps[step];
  const fieldFindings = (prefix: string, exact = false) => findings.filter((f) => (exact ? f.field === prefix : f.field.startsWith(prefix)));
  const FieldMsg = ({ prefix, exact }: { prefix: string; exact?: boolean }) => (
    <>{fieldFindings(prefix, exact).map((f) => <p key={f.rule + f.field} className={`usa-${f.severity === "error" ? "error-message" : "hint"} ${f.severity === "warning" ? "finding-warning" : ""}`}>{f.message}</p>)}</>
  );

  return (
    <div>
      <ol className="wizard-steps" aria-label="Steps">
        {steps.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined}><button className="usa-button--unstyled" style={{ color: "inherit" }} onClick={() => setStep(i)}>{i + 1}. {s}</button></li>)}
      </ol>
      <p>Status: <strong>{status.replace("_", " ")}</strong>. Your answers save as a draft until you submit.</p>
      {locked && <div className="usa-alert usa-alert--success usa-alert--slim"><div className="usa-alert__body"><p className="usa-alert__text">This report has been submitted and is read-only.</p></div></div>}

      <fieldset className="usa-fieldset" disabled={locked}>
        {current === "Tax rates" && (
          <section>
            <h2>Tax rates adopted for FY{p.fy} (tax year {p.fy - 1})</h2>
            {p.prior && <div className="usa-alert usa-alert--info usa-alert--slim"><div className="usa-alert__body"><p className="usa-alert__text">
              We pre-filled last year&rsquo;s rates{p.prior.source === "tea_file" ? " from the agency tax-rate file" : ""}. Check each one and change anything that differs.</p></div></div>}
            <label className="usa-label" htmlFor="mo">Maintenance &amp; operations (M&amp;O) rate per $100</label>
            <input className="usa-input" id="mo" inputMode="decimal" value={a.moRate ?? ""} onChange={(e) => set({ moRate: n(e.target.value) })} />
            <FieldMsg prefix="moRate" />
            <label className="usa-label" htmlFor="var">Voter-approval M&amp;O rate per $100</label>
            <input className="usa-input" id="var" inputMode="decimal" value={a.voterApprovalMoRate ?? ""} onChange={(e) => set({ voterApprovalMoRate: n(e.target.value) })} />
            <label className="usa-label" htmlFor="is">Interest &amp; sinking (I&amp;S) rate per $100</label>
            <span className="usa-hint">Enter 0 if the district has no bond debt.</span>
            <input className="usa-input" id="is" inputMode="decimal" value={a.isRate ?? ""} onChange={(e) => set({ isRate: n(e.target.value) })} />
            <FieldMsg prefix="isRate" />
            <div className="usa-checkbox margin-top-2">
              <input className="usa-checkbox__input" id="confirm" type="checkbox" checked={!!a.confirmedPrior} onChange={(e) => set({ confirmedPrior: e.target.checked })} />
              <label className="usa-checkbox__label" htmlFor="confirm">These rates match the rate order adopted by the board of trustees.</label>
            </div>
          </section>
        )}

        {current === "Elections" && (
          <section>
            <h2>Bond and tax elections in FY{p.fy}</h2>
            <fieldset className="usa-fieldset">
              <legend className="usa-legend">{charter ? "Did the charter issue bonds this fiscal year?" : "Did the district hold a bond or tax-rate election between September 1 and August 31?"}</legend>
              {[true, false].map((v) => (
                <div className="usa-radio" key={String(v)}>
                  <input className="usa-radio__input" id={`held-${v}`} type="radio" name="held" checked={a.heldElection === v} onChange={() => set({ heldElection: v, elections: v && a.elections.length === 0 ? [{ type: "bond", date: `${p.fy - 1}-11-03`, propositions: [{ letter: "A", ballotLanguage: "", purpose: "instructional_facilities" }] }] : v ? a.elections : [] })} />
                  <label className="usa-radio__label" htmlFor={`held-${v}`}>{v ? "Yes" : "No"}</label>
                </div>
              ))}
            </fieldset>
            <FieldMsg prefix="elections" exact />
            {a.heldElection && a.elections.map((e, i) => (
              <div key={i} className="border-1px border-base-lighter padding-2 margin-top-2 radius-md">
                <h3 className="margin-top-0">Election {i + 1}</h3>
                <label className="usa-label" htmlFor={`type-${i}`}>Type</label>
                <select className="usa-select" id={`type-${i}`} value={e.type} onChange={(ev) => setElection(i, { type: ev.target.value as ElectionInput["type"] })}>
                  <option value="bond">Bond election</option>
                  {!charter && <option value="vatre">Voter-approval tax rate election (VATRE)</option>}
                  {!charter && <option value="mo_tax">Other M&amp;O tax election</option>}
                </select>
                <label className="usa-label" htmlFor={`date-${i}`}>Election date</label>
                <input className="usa-input" id={`date-${i}`} type="date" value={e.date} onChange={(ev) => setElection(i, { date: ev.target.value })} aria-describedby={`date-${i}-msg`} />
                <p id={`date-${i}-msg`} className="usa-error-message">{electionDateProblem(e.type, e.date)}</p>
                {e.propositions.map((pr, k) => (
                  <fieldset key={k} className="usa-fieldset margin-top-2">
                    <legend className="usa-legend usa-legend--large">Proposition {pr.letter}</legend>
                    <label className="usa-label" htmlFor={`purpose-${i}-${k}`}>Purpose</label>
                    <select className="usa-select" id={`purpose-${i}-${k}`} value={pr.purpose} onChange={(ev) => setProp(i, k, { purpose: ev.target.value })}>
                      <option value="instructional_facilities">School facilities</option><option value="technology">Technology</option><option value="stadium">Stadium / athletics</option>
                      <option value="recreation">Recreation</option><option value="housing">Teacher housing</option><option value="mo_tax">M&amp;O tax rate</option><option value="other">Other</option>
                    </select>
                    <label className="usa-label" htmlFor={`ballot-${i}-${k}`}>Ballot language, exactly as printed</label>
                    <textarea className="usa-textarea" id={`ballot-${i}-${k}`} value={pr.ballotLanguage} onChange={(ev) => setProp(i, k, { ballotLanguage: ev.target.value })} />
                    {e.type === "bond" && <>
                      <label className="usa-label" htmlFor={`amt-${i}-${k}`}>Principal amount ($)</label>
                      <input className="usa-input" id={`amt-${i}-${k}`} inputMode="numeric" value={pr.amount ?? ""} onChange={(ev) => setProp(i, k, { amount: n(ev.target.value.replace(/[$,]/g, "")) })} />
                      {!charter && <><label className="usa-label" htmlFor={`pis-${i}-${k}`}>Projected I&amp;S rate from the voter information document</label>
                        <input className="usa-input" id={`pis-${i}-${k}`} inputMode="decimal" value={pr.projectedIsRate ?? ""} onChange={(ev) => setProp(i, k, { projectedIsRate: n(ev.target.value) })} /></>}
                    </>}
                    {!charter && <div className="grid-row grid-gap">
                      <div className="grid-col-6"><label className="usa-label" htmlFor={`for-${i}-${k}`}>Votes for</label><input className="usa-input" id={`for-${i}-${k}`} inputMode="numeric" value={pr.votesFor ?? ""} onChange={(ev) => setProp(i, k, { votesFor: n(ev.target.value) })} /></div>
                      <div className="grid-col-6"><label className="usa-label" htmlFor={`ag-${i}-${k}`}>Votes against</label><input className="usa-input" id={`ag-${i}-${k}`} inputMode="numeric" value={pr.votesAgainst ?? ""} onChange={(ev) => setProp(i, k, { votesAgainst: n(ev.target.value) })} /></div>
                    </div>}
                    <FieldMsg prefix={`elections.${i}.propositions.${k}`} />
                  </fieldset>
                ))}
                <button type="button" className="usa-button usa-button--outline margin-top-2" onClick={() => setElection(i, { propositions: [...e.propositions, { letter: String.fromCharCode(65 + e.propositions.length), ballotLanguage: "", purpose: "instructional_facilities" }] })}>Add a proposition</button>
                <button type="button" className="usa-button usa-button--unstyled margin-left-2" onClick={() => set({ elections: a.elections.filter((_, j) => j !== i) })}>Remove this election</button>
              </div>
            ))}
            {a.heldElection && <button type="button" className="usa-button usa-button--outline margin-top-2" onClick={() => set({ elections: [...a.elections, { type: "bond", date: `${p.fy}-05-02`, propositions: [{ letter: "A", ballotLanguage: "", purpose: "instructional_facilities" }] }] })}>Add another election</button>}
          </section>
        )}

        {current === "Capital projects" && (
          <section>
            <h2>Capital projects</h2>
            <p>Upload the project list template, or add projects one at a time. <a href="/templates/capital-projects.csv">Download the template</a>.{charter && " Charter schools must code each use of proceeds to a FASRG function (for example 81, facilities acquisition and construction)."}</p>
            <label className="usa-label" htmlFor="file">Project list (CSV, or Excel saved as CSV)</label>
            <input className="usa-file-input" id="file" type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            {uploadErrors.length > 0 && <div className="usa-alert usa-alert--error margin-top-2" role="alert"><div className="usa-alert__body"><h3 className="usa-alert__heading">The file was not loaded</h3><ul>{uploadErrors.map((x) => <li key={x}>{x}</li>)}</ul></div></div>}
            <table className="usa-table margin-top-2"><thead><tr><th scope="col">Project</th><th scope="col">Estimated cost</th><th scope="col">Budget</th>{charter && <th scope="col">FASRG</th>}<th scope="col"><span className="usa-sr-only">Actions</span></th></tr></thead>
              <tbody>{(a.projects as Project[]).map((pr, i) => (
                <tr key={i}>
                  <td><input className="usa-input margin-top-0" aria-label={`Project ${i + 1} name`} value={pr.name} onChange={(e) => set({ projects: a.projects.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} /></td>
                  <td><input className="usa-input margin-top-0" aria-label={`Project ${i + 1} estimated cost`} value={pr.estimatedCost ?? ""} onChange={(e) => set({ projects: a.projects.map((x, j) => (j === i ? { ...x, estimatedCost: n(e.target.value) } : x)) })} /></td>
                  <td><input className="usa-input margin-top-0" aria-label={`Project ${i + 1} budget`} value={pr.budget ?? ""} onChange={(e) => set({ projects: a.projects.map((x, j) => (j === i ? { ...x, budget: n(e.target.value) } : x)) })} /></td>
                  {charter && <td><input className="usa-input margin-top-0" aria-label={`Project ${i + 1} FASRG function`} value={pr.fasrgFunction ?? ""} onChange={(e) => set({ projects: a.projects.map((x, j) => (j === i ? { ...x, fasrgFunction: e.target.value } : x)) })} /></td>}
                  <td><button type="button" className="usa-button usa-button--unstyled" onClick={() => set({ projects: a.projects.filter((_, j) => j !== i) })}>Remove</button></td>
                </tr>
              ))}</tbody></table>
            <FieldMsg prefix="projects" />
            <button type="button" className="usa-button usa-button--outline" onClick={() => set({ projects: [...a.projects, { name: "", estimatedCost: null, budget: null, fasrgFunction: null }] })}>Add a project</button>
          </section>
        )}

        {current === "Review and submit" && (
          <section>
            <h2>Review and submit</h2>
            {findings.length === 0 ? <p>No problems found. You can submit.</p> : (
              <ul className="usa-list usa-list--unstyled">
                {findings.map((f: Finding) => {
                  const key = `${f.rule}:${f.field}`;
                  return (
                    <li key={key} className={`margin-bottom-2 finding-${f.severity}`}>
                      <strong>{f.severity === "error" ? "Must fix" : "Check"}:</strong> {f.message}
                      {f.severity === "warning" && <>
                        <label className="usa-label" htmlFor={key}>Explanation (required to submit with this warning)</label>
                        <input className="usa-input" id={key} value={a.acknowledgements?.[key] ?? ""} onChange={(e) => set({ acknowledgements: { ...a.acknowledgements, [key]: e.target.value } })} />
                      </>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </fieldset>

      {msg && <div className={`usa-alert usa-alert--${msg.kind} usa-alert--slim margin-top-2`} role="status"><div className="usa-alert__body"><p className="usa-alert__text">{msg.text}</p></div></div>}
      <div className="margin-top-3">
        {step > 0 && <button type="button" className="usa-button usa-button--outline" onClick={() => setStep(step - 1)}>Back</button>}
        {!locked && <button type="button" className="usa-button usa-button--outline" onClick={() => send("save")}>Save draft</button>}
        {step < steps.length - 1 ? <button type="button" className="usa-button" onClick={() => setStep(step + 1)}>Continue</button>
          : !locked && <button type="button" className="usa-button" onClick={() => send("submit")}>Submit FY{p.fy} report</button>}
      </div>
    </div>
  );
}
