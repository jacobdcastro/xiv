import { z } from "zod/v4";

export const linearIssueSchema = z.object({
  // MUST be explicitly true only when the issue content was actually retrieved from
  // Linear. On every fetch failure (auth, not-found, MCP transport) the agent returns
  // false and the workflow hard-fails before planning — otherwise the error text
  // flows downstream and gets faithfully "implemented" as if it were the issue.
  fetched: z.boolean().default(true),
  key: z.string(),
  title: z.string(),
  description: z.string().default(""),
  acceptanceCriteria: z.array(z.string()).default([]),
  comments: z.array(z.string()).default([]),
  labels: z.array(z.string()).default([]),
  url: z.string().default(""),
});

/** What the finalize agent reports after committing the work. */
export const finalizeReportSchema = z.object({
  branch: z.string(),
  headSha: z.string().default(""),
  issueKey: z.string(),
  title: z.string(),
  acceptanceCriteria: z.array(z.string()).default([]),
  summary: z.string(),
});

/**
 * A finding the loop ended without fixing — the reviewer raised it and the run shipped anyway.
 *
 * Deliberately narrower than a full review finding: the line-anchoring fields only mean something
 * against a specific diff, and these outlive the run that produced them (they are persisted on the
 * stack map and read back by a later publish). Carrying stale line numbers across a rebase would be
 * worse than carrying none.
 */
export const knownGapSchema = z.object({
  severity: z.enum(["blocker", "high", "medium", "low", "nit"]),
  title: z.string(),
  detail: z.string().default(""),
  path: z.string().nullable().default(null),
});

/**
 * The workflow's result. Extends the agent's report with what the loop itself observed, so a later
 * command can describe the change honestly without re-deriving it.
 */
export const finalizeSchema = finalizeReportSchema.extend({
  /** Null when no review ran (skipped, or it failed to produce a verdict). */
  reviewVerdict: z.enum(["approve", "request_changes", "comment"]).nullable().default(null),
  knownGaps: z.array(knownGapSchema).default([]),
});

export type LinearIssue = z.infer<typeof linearIssueSchema>;
export type FinalizeReport = z.infer<typeof finalizeReportSchema>;
export type KnownGap = z.infer<typeof knownGapSchema>;
export type FinalizeResult = z.infer<typeof finalizeSchema>;
