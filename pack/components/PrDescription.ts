import { z } from "zod/v4";

/**
 * An agent-written pull request description, plus the composer that turns it into the PR body.
 *
 * The split is deliberate: the agent supplies only prose it can derive from the diff, and the
 * caller supplies the facts it already knows for certain (issue key, stack position, base branch).
 * Asking the agent to restate metadata invites it to garble "entry 2 of 4"; computing it is free
 * and always right.
 */

export const prDescriptionSchema = z.object({
  /** Markdown bullets. One per meaningful change — the reviewer's map of the diff. */
  summary: z.array(z.string()).min(1, "A description needs at least one summary bullet."),
  /** Only when the change is unusually large or spans more than it looks like it should. */
  scopeNote: z.string().nullable().default(null),
  /** What proves this works: automated coverage, commands that pass, manual steps. */
  testPlan: z.array(z.string()).default([]),
  /** Honest limitations. Empty is a valid and common answer — the section is omitted when so. */
  knownGaps: z.array(z.string()).default([]),
});

export type PrDescription = z.infer<typeof prDescriptionSchema>;

export interface PrBodyOptions {
  readonly description: PrDescription;
  /** Caller-computed facts, rendered verbatim in a footer below a horizontal rule. */
  readonly footerLines: readonly string[];
}

function section(heading: string, bullets: readonly string[]): string | null {
  if (bullets.length === 0) return null;
  return `## ${heading}\n\n${bullets.map((bullet) => `- ${bullet}`).join("\n")}`;
}

/** Render a description into the markdown body posted to GitHub. */
export function composePrBody(options: PrBodyOptions): string {
  const { description, footerLines } = options;
  return [
    section("Summary", description.summary),
    description.scopeNote,
    section("Test Plan", description.testPlan),
    section("Known gaps", description.knownGaps),
    footerLines.length > 0 ? `---\n\n${footerLines.join("\n\n")}` : null,
  ]
    .filter((part): part is string => part !== null && part.trim() !== "")
    .join("\n\n");
}
