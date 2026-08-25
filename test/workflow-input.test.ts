import { describe, expect, test } from "bun:test";
import { suppliedInput, suppliedPrNumber } from "../pack/lib/workflow-input";

// The whole point of these helpers is the `null` case: `ctx.input` is hydrated by selecting a row
// out of the shared `input` table, so an input nobody passed arrives as SQL NULL rather than as a
// missing key. Every test below that pins `null` is guarding a real production failure.

describe("suppliedInput", () => {
  test("treats a hydrated NULL exactly like an absent value", () => {
    expect(suppliedInput(null)).toBeUndefined();
    expect(suppliedInput(undefined)).toBeUndefined();
  });

  test("passes supplied values through untouched, including falsy ones", () => {
    expect(suppliedInput("")).toBe("");
    expect(suppliedInput(0)).toBe(0);
    expect(suppliedInput(false)).toBe(false);
    expect(suppliedInput("dapp")).toBe("dapp");
  });
});

describe("suppliedPrNumber", () => {
  test("reports 'not supplied' for a hydrated NULL", () => {
    // The regression: `null !== undefined` is true, so the old guard read every run as
    // "attach to an existing PR", skipped opening one, and pointed `gh` at PR #0.
    expect(suppliedPrNumber(null)).toBeUndefined();
  });

  test("reports 'not supplied' for an absent value", () => {
    expect(suppliedPrNumber(undefined)).toBeUndefined();
  });

  test("rejects 0, which is what the old `?? 0` fallbacks fed to `gh pr view`", () => {
    expect(suppliedPrNumber(0)).toBeUndefined();
  });

  test("rejects numbers that cannot be a PR", () => {
    expect(suppliedPrNumber(-1)).toBeUndefined();
    expect(suppliedPrNumber(1.5)).toBeUndefined();
    expect(suppliedPrNumber(Number.NaN)).toBeUndefined();
    expect(suppliedPrNumber(Number.POSITIVE_INFINITY)).toBeUndefined();
  });

  test("rejects a numeric string rather than coercing it", () => {
    expect(suppliedPrNumber("1240")).toBeUndefined();
  });

  test("accepts a real PR number", () => {
    expect(suppliedPrNumber(1)).toBe(1);
    expect(suppliedPrNumber(1240)).toBe(1240);
  });
});
