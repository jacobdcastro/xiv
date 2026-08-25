import type { PullRequestNumber } from "../types";

/**
 * Reading optional workflow inputs.
 *
 * A workflow's `ctx.input` is hydrated by selecting the whole row out of the shared `input` table —
 * one table whose columns are the union of every workflow's input fields. A field the caller never
 * supplied is therefore not missing from the row; it is present and SQL NULL, which reaches the
 * workflow as `null`, never `undefined`.
 *
 * That makes `ctx.input.foo !== undefined` a test that is true on every run, supplied or not. When
 * such a test drives a `skipIf`, the workflow silently takes the wrong branch forever — which is
 * exactly how `pr-review-loop` spent months attaching to PR #0 instead of opening a PR. Read every
 * optional input through a helper here rather than comparing against `undefined` directly.
 */

/** Collapse a hydrated optional input to `undefined` when the caller supplied nothing. */
export function suppliedInput<T>(value: T | null | undefined): T | undefined {
  return value ?? undefined;
}

/**
 * A PR number the caller actually supplied, or `undefined`.
 *
 * PR numbers are 1-based, so `0` means "no PR" just as surely as `null` does — and `0` is precisely
 * what the old `?? 0` fallbacks produced, then handed to `gh pr view 0`.
 */
export function suppliedPrNumber(value: unknown): PullRequestNumber | undefined {
  if (typeof value !== "number") return undefined;
  if (!Number.isInteger(value) || value <= 0) return undefined;
  return value;
}
