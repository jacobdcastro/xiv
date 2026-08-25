import { describe, expect, test } from "bun:test";
import { composePrBody, prDescriptionSchema } from "../pack/components/PrDescription";

const MINIMAL = prDescriptionSchema.parse({ summary: ["Adds a thing."] });

describe("composePrBody", () => {
  test("omits every section the agent left empty", () => {
    const body = composePrBody({ description: MINIMAL, footerLines: [] });
    expect(body).toBe("## Summary\n\n- Adds a thing.");
    // An empty Known gaps heading reads as "we did not think about it" rather than "there are
    // none", so the section has to disappear entirely rather than render empty.
    expect(body).not.toContain("Known gaps");
    expect(body).not.toContain("Test Plan");
    expect(body).not.toContain("---");
  });

  test("renders each populated section under its own heading, in reading order", () => {
    const body = composePrBody({
      description: prDescriptionSchema.parse({
        summary: ["Adds `foo()` to `bar.ts`.", "Leaves the legacy caller untouched."],
        scopeNote: "Larger than usual because the migration is only coherent as one change.",
        testPlan: ["`bun test` passes.", "Manual: open /admin and upload a file."],
        knownGaps: ["No retry on transient upload failure."],
      }),
      footerLines: ["Linear issue: ENG-1", "Stacked on `feat/eng-0`."],
    });
    expect(body.indexOf("## Summary")).toBeLessThan(body.indexOf("## Test Plan"));
    expect(body.indexOf("## Test Plan")).toBeLessThan(body.indexOf("## Known gaps"));
    expect(body).toContain("- Adds `foo()` to `bar.ts`.");
    expect(body).toContain("Larger than usual");
    // The footer is caller-computed fact, fenced off from agent prose by a rule.
    expect(body).toContain("---\n\nLinear issue: ENG-1\n\nStacked on `feat/eng-0`.");
  });

  test("rejects a description with no summary", () => {
    // The one field with no sensible fallback: a PR body that says nothing is worse than the
    // template it replaced, so the schema refuses it and the caller falls back.
    expect(() => prDescriptionSchema.parse({ summary: [] })).toThrow();
  });

  test("defaults the optional sections so a sparse agent response still composes", () => {
    const parsed = prDescriptionSchema.parse({ summary: ["One line."] });
    expect(parsed.scopeNote).toBeNull();
    expect(parsed.testPlan).toEqual([]);
    expect(parsed.knownGaps).toEqual([]);
  });
});
