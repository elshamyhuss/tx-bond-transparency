import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { OPEN_FY } from "@/lib/submissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "LEA submission" };

export default async function SubmitHome() {
  const d = await db();
  const leas = await d.query<{ cdn: string; name: string; status: string | null }>(
    "select l.cdn, l.name, s.status from lea l left join submission s on s.cdn = l.cdn and s.fy = $1 order by l.name", [OPEN_FY]);

  async function signIn(form: FormData) {
    "use server";
    const cdn = String(form.get("cdn") ?? "");
    if (!/^\d{6}$/.test(cdn)) return;
    (await cookies()).set("demo_lea", cdn, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 8 });
    redirect(`/submit/${cdn}`);
  }

  return (
    <>
      <h1>LEA data submission, FY{OPEN_FY}</h1>
      <div className="usa-alert usa-alert--info usa-alert--slim"><div className="usa-alert__body"><p className="usa-alert__text">
        In the live system, district and charter staff sign in with <strong>TEA Login (TEAL)</strong> and only see their own LEA. For this demo, choose a sample LEA to act as.
      </p></div></div>
      <form className="usa-form" action={signIn}>
        <label className="usa-label" htmlFor="cdn">Sample LEA</label>
        <select className="usa-select" id="cdn" name="cdn">
          {leas.map((l) => <option key={l.cdn} value={l.cdn}>{l.name} ({l.cdn}) · {l.status ?? "not started"}</option>)}
        </select>
        <button className="usa-button margin-top-2" type="submit">Continue as this LEA&rsquo;s submitter</button>
      </form>
    </>
  );
}
