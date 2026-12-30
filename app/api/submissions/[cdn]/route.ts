import { cookies } from "next/headers";
import { z } from "zod";
import { saveSubmission } from "@/lib/submissions";

export const dynamic = "force-dynamic";

const Body = z.object({ action: z.enum(["save", "submit"]), answers: z.record(z.string(), z.unknown()) });

// In production the session comes from TEA Login (TEAL) via OpenID Connect and carries the user's LEA.
// The prototype stands in for TEAL with a demo cookie that names the CDN the user may act for.
export async function POST(req: Request, { params }: { params: Promise<{ cdn: string }> }) {
  const { cdn } = await params;
  const session = (await cookies()).get("demo_lea")?.value;
  if (session !== cdn) return Response.json({ ok: false, message: "Sign in as a submitter for this LEA." }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, message: "Malformed request." }, { status: 400 });
  const result = await saveSubmission(cdn, parsed.data.answers as never, parsed.data.action, null);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
