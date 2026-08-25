// smithers-source: authored
// smithers-metadata-version: 1
// smithers-display-name: PR Review Loop
// smithers-description: Open or attach to a PR, read its CI status and human review comments, address what they raise, and report. NEVER merges.
// smithers-tags: github, review, pr, ci
// smithers-aliases: prl
/** @jsxImportSource smithers-orchestrator */
import { createSmithers, Loop } from "smithers-orchestrator";
import { z } from "zod/v4";
import { agents } from "../agents";
import { suppliedPrNumber } from "../lib/workflow-input";
import { knownGapSchema } from "../components/LinearIssue";
import { composePrBody, prDescriptionSchema } from "../components/PrDescription";
import {
  addressFindingsSchema,
  prOpenSchema,
  prSignalsSchema,
} from "../components/PrReview";
import PrAddressFindingsPrompt from "../prompts/pr-address-findings.mdx";
import PrAttachPrompt from "../prompts/pr-attach.mdx";
import PrDescribePrompt from "../prompts/pr-describe.mdx";
import PrOpenPrompt from "../prompts/pr-open.mdx";
import PrSignalsPrompt from "../prompts/pr-signals.mdx";

const issueContextSchema = z.object({
  key: z.string().default(""),
  title: z.string().default(""),
  url: z.string().default(""),
  acceptanceCriteria: z.array(z.string()).default([]),
});

const inputSchema = z.object({
  prNumber: z.number().int().optional(),
  branch: z.string().default(""),
  base: z.string().default("main"),
  issueContext: issueContextSchema.optional(),
  // Findings the implement loop shipped without fixing. Forwarded by linear-to-pr so the PR can
  // name its own limitations; empty when this workflow is driven directly against a branch.
  knownGaps: z.array(knownGapSchema).default([]),
  // Deliberately low. Code review happens locally before the PR exists, so the only things left
  // to chase here are CI and a human comment — both of which a human ultimately drives. Two
  // rounds is enough to fix a red build and confirm the fix; anything beyond that is a person's
  // call, not a loop's.
  maxRounds: z.number().int().default(2),
});

const reportSchema = z.object({
  prUrl: z.string().default(""),
  resolved: z.boolean().default(false),
  pending: z.array(z.string()).default([]),
  summary: z.string(),
});

const { Workflow, Task, Sequence, smithers } = createSmithers({
  input: inputSchema,
  prOpen: prOpenSchema,
  describe: prDescriptionSchema,
  signals: prSignalsSchema,
  addressFindings: addressFindingsSchema,
  // MUST be named `output`: the engine populates RunResult.output from the result table
  // called exactly `output` and from no other, so a subflow reading this workflow (the `pr`
  // step in linear-to-pr) receives `undefined` and fails INVALID_OUTPUT under a different name.
  // Guarded by test/workflow-contract.test.ts.
  output: reportSchema,
});

/** Render known gaps for the describe prompt, or say plainly that there are none. */
function gapsBlock(gaps: readonly { severity: string; title: string; detail: string; path: string | null }[]): string {
  if (gaps.length === 0) return "(none recorded — the review raised nothing that went unfixed)";
  return gaps
    .map((gap) => `- [${gap.severity}] ${gap.title}${gap.path !== null ? ` (${gap.path})` : ""}: ${gap.detail}`)
    .join("\n");
}

export default smithers((ctx) => {
  const base = ctx.input.base || "main";
  const maxRounds = ctx.input.maxRounds ?? 2;
  const branch = ctx.input.branch || "(current branch)";
  const issue = ctx.input.issueContext;

  const prTitle = issue?.title ? `${issue.key ? issue.key + ": " : ""}${issue.title}` : `Changes on ${branch}`;
  const described = ctx.outputMaybe("describe", { nodeId: "describe" });
  // Facts already known — never asked of the describing agent, which would only risk garbling them.
  const footerLines = [issue?.url ? `Linear issue: ${issue.url}` : null].filter(
    (line): line is string => line !== null,
  );
  // Falls back to the old template when describing failed. A thin PR body beats no PR.
  const prBody = described !== undefined
    ? composePrBody({ description: described, footerLines })
    : [
        ...footerLines,
        issue?.acceptanceCriteria.length
          ? `Acceptance criteria:\n${issue.acceptanceCriteria.map((criterion) => `- [ ] ${criterion}`).join("\n")}`
          : `Changes on \`${branch}\`.`,
      ].join("\n\n");

  // Via suppliedPrNumber, never `ctx.input.prNumber !== undefined`: an omitted input hydrates as
  // `null`, so the direct test reads "attach to an existing PR" on every run — which is what made
  // this workflow skip `describe`/`open-pr` and send `attach-pr` chasing PR #0.
  const givenPrNumber = suppliedPrNumber(ctx.input.prNumber);
  const attachToExisting = givenPrNumber !== undefined;
  const prOpen =
    ctx.outputMaybe("prOpen", { nodeId: "open-pr" }) ??
    ctx.outputMaybe("prOpen", { nodeId: "attach-pr" });
  const prNumber = prOpen?.prNumber ?? givenPrNumber ?? 0;

  const latestSignals = ctx.latest("signals", "rev:signals");
  const openFindings = latestSignals?.findings ?? [];
  const hasOpenFindings = openFindings.length > 0;
  const done = latestSignals?.clean === true;
  // Skip the fix step when there is genuinely nothing to fix: no snapshot yet, everything already
  // clean, or checks still running with nothing red and no comment to answer. Note that `clean`
  // being false is NOT sufficient reason to run a fix — pending CI alone leaves nothing to do.
  const skipFix = latestSignals === undefined || latestSignals.clean || !hasOpenFindings;

  const latestFix = ctx.latest("addressFindings", "rev:fix");
  const ciStatus = latestSignals?.ci ?? "none";

  return (
    <Workflow name="pr-review-loop">
      <Sequence>
        {/* Read the diff and write the body before opening. continueOnFail: a description that
            cannot be produced must not stop the PR — prBody falls back to the plain template.
            `?? []` on the input read rather than trusting the schema default: `check` renders a
            workflow without parsing input through zod, so each ctx.input read must stand alone. */}
        <Task
          id="describe"
          output={prDescriptionSchema}
          agent={agents.autonomous}
          continueOnFail
          skipIf={attachToExisting}
          timeoutMs={900_000}
          heartbeatTimeoutMs={300_000}
        >
          <PrDescribePrompt
            branch={branch}
            base={base}
            issueRef={issue?.key ? `${issue.key} — ${issue.title}` : `(no linked issue) ${branch}`}
            knownGaps={gapsBlock(ctx.input.knownGaps ?? [])}
            acceptanceCriteria={
              issue?.acceptanceCriteria.length
                ? issue.acceptanceCriteria.map((criterion) => `- ${criterion}`).join("\n")
                : "(none stated)"
            }
            schema={JSON.stringify(prDescriptionSchema.shape, null, 2)}
          />
        </Task>

        <Task id="open-pr" output={prOpenSchema} agent={agents.autonomous} skipIf={attachToExisting} timeoutMs={900_000} heartbeatTimeoutMs={300_000}>
          <PrOpenPrompt branch={branch} base={base} title={prTitle} body={prBody} draft={false} />
        </Task>

        <Task id="attach-pr" output={prOpenSchema} agent={agents.autonomous} skipIf={!attachToExisting} timeoutMs={300_000} heartbeatTimeoutMs={120_000}>
          <PrAttachPrompt prNumber={givenPrNumber ?? 0} />
        </Task>

        <Loop id="rev:loop" until={done} maxIterations={maxRounds} onMaxReached="return-last">
          <Sequence>
            {/* One snapshot per round — read-only, and explicitly NOT a poll: nothing here waits
                on a remote reviewer, so a step that returns "pending" simply ends the round. */}
            <Task id="rev:signals" output={prSignalsSchema} agent={agents.autonomous} timeoutMs={600_000} heartbeatTimeoutMs={300_000}>
              <PrSignalsPrompt prNumber={prNumber} />
            </Task>

            <Task id="rev:fix" output={addressFindingsSchema} agent={agents.smart} skipIf={skipFix} timeoutMs={1_800_000} heartbeatTimeoutMs={600_000}>
              <PrAddressFindingsPrompt prNumber={prNumber} findings={JSON.stringify(openFindings, null, 2)} />
            </Task>
          </Sequence>
        </Loop>

        <Task id="rev:report" output={reportSchema} agent={agents.autonomous} timeoutMs={600_000}>
          {[
            `Report the final state of PR #${prNumber} (${prOpen?.prUrl ?? "unknown URL"}).`,
            `Status checks: ${ciStatus}. Open findings: ${openFindings.length}. Fixes pushed this run: ${latestFix?.addressed.length ?? 0}; deliberately skipped: ${latestFix?.skipped.length ?? 0}.`,
            done
              ? "Checks are green and no human comment is outstanding. State that the PR is ready for a HUMAN to review and merge. Do NOT merge it yourself."
              : `Not clean (checks are ${ciStatus}, or a human comment is outstanding, or it hit the ${maxRounds}-round cap). Say plainly what is still open and who needs to act. Do NOT merge the PR.`,
            "Set `resolved` appropriately, list what is still pending in `pending`, and give a concise summary.",
          ].join("\n\n")}
        </Task>
      </Sequence>
    </Workflow>
  );
});
