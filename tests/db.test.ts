import { describe, expect, it } from "vitest";
import { db } from "../lib/db";

describe("schema + fictional seed (PGlite)", () => {
  it("loads every LEA with a region and unique CDN", async () => {
    const d = await db();
    const [{ n }] = await d.query<{ n: number }>("select count(*)::int n from lea");
    expect(n).toBe(28);
    const rows = await d.query<{ cdn: string }>("select cdn from lea where cdn !~ '^9'");
    expect(rows).toEqual([]); // fictional county codes only
  });
  it("derives tax year and proposition outcome in the database", async () => {
    const d = await db();
    const [fy] = await d.query<{ tax_year: number }>("select tax_year from fiscal_year where fy = 2026");
    expect(fy.tax_year).toBe(2025);
    const bad = await d.query("select 1 from proposition where passed <> (votes_for > votes_against)");
    expect(bad).toEqual([]);
  });
  it("rejects a VATRE outside November", async () => {
    const d = await db();
    await expect(d.query("insert into election (cdn, fy, election_date, election_type) values ('901901', 2026, '2026-05-02', 'vatre')")).rejects.toThrow();
  });
  it("rolls back a failed transaction", async () => {
    const d = await db();
    await expect(d.transaction(async (t) => {
      await t.query("update lea set name = 'Changed' where cdn = '901901'");
      throw new Error("boom");
    })).rejects.toThrow("boom");
    const [l] = await d.query<{ name: string }>("select name from lea where cdn = '901901'");
    expect(l.name).toBe("Bluebonnet Creek ISD");
  });
});
