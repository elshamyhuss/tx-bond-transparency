import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const d = await db();
  await d.query("select 1");
  return Response.json({ ok: true });
}
