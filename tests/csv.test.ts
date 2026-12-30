import { describe, expect, it } from "vitest";
import { parseCsv, parseProjectTemplate, toCsv } from "../lib/csv";

describe("csv", () => {
  it("round-trips quotes, commas and newlines", () => {
    const rows = [["a", 'say "hi"', "x,y", "line\nbreak"]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it("reads the project template and reports row errors", () => {
    const text = [
      "project_name,project_type,funding_source,estimated_cost,budget,square_feet,status,fasrg_function",
      'New Elementary #12,new_campus,bond,"$42,000,000",43000000,98000,design,81',
      ",renovation,bond,,,,,",
      "Stadium,arena,bond,-5,,,planned,",
    ].join("\n");
    const { rows, errors } = parseProjectTemplate(text);
    expect(rows[0]).toMatchObject({ name: "New Elementary #12", estimatedCost: 42000000, fasrgFunction: "81" });
    expect(errors).toEqual([
      "Row 3: project_name is required.",
      expect.stringMatching(/^Row 4: project_type "arena"/),
      "Row 4: estimated_cost must be a positive number.",
    ]);
  });
  it("rejects a file without the template header", () => {
    expect(parseProjectTemplate("name,cost\nx,1").errors[0]).toMatch(/header row is missing/);
  });
});
