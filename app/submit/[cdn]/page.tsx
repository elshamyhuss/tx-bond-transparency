import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { loadSubmission, OPEN_FY } from "@/lib/submissions";
import Wizard from "./Wizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "LEA submission" };

export default async function SubmitLea({ params }: { params: Promise<{ cdn: string }> }) {
  const { cdn } = await params;
  if ((await cookies()).get("demo_lea")?.value !== cdn) redirect("/submit");
  const s = await loadSubmission(cdn);
  if (!s) notFound();
  return (
    <>
      <h1>{s.lea.name}: FY{OPEN_FY} report</h1>
      <p className="usa-intro">Report this fiscal year&rsquo;s tax rates, any bond or tax elections, and the capital projects they fund.</p>
      <Wizard cdn={cdn} name={s.lea.name} leaType={s.lea.lea_type} status={s.status} fy={OPEN_FY} initial={s.answers} prior={s.prior} />
    </>
  );
}
