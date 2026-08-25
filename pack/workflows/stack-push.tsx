// smithers-source: authored
// smithers-metadata-version: 1
// smithers-display-name: Stack Push
// smithers-description: Publish the next N built stack entries as stacked PRs, and re-sync open PRs that a later amend re-flowed. NEVER merges.
// smithers-tags: github, stack, pr
// smithers-aliases: spush
/** @jsxImportSource smithers-orchestrator */
import { createSmithers } from "smithers-orchestrator";
import { z } from "zod/v4";
import { composePrBody, prDescriptionSchema } from "../components/PrDescription";
import { prOpenSchema } from "../components/PrReview";
import {
  entriesForRepo,
  entriesToPush,
  loadStackMapSync,
  prBaseFor,
  repoKeys,
  saveStackMap,
  staleEntries,
  updateEntry,
} from "../lib/stack-map";
import PrDescribePrompt from "../prompts/pr-describe.mdx";
import PrOpenPrompt from "../prompts/pr-open.mdx";
import StackResyncPrompt from "../prompts/stack-resync.mdx";
import { agents } from "../agents";

const inputSchema = z.object({
  stackMapPath: z.string().default(""),
  count: z.number().int().default(5),
  repo: z.string().default(""),
  draft: z.boolean().default(true),
});

const resyncSchema = z.object({
  prNumber: z.number().int().default(0),
  headSha: z.string().default(""),
  pushed: z.boolean().default(false),
  summary: z.string().default(""),
});

const ackSchema = z.object({
  ok: z.boolean().default(true),
  detail: z.string().default(""),
});

const { Workflow, Task, Sequence, smithers, outputs } = createSmithers({
  input: inputSchema,
  prOpen: prOpenSchema,
  describe: prDescriptionSchema,
  resync: resyncSchema,
  ack: ackSchema,
});

/** Render the known gaps for the describe prompt, or say plainly that there are none. */
function gapsBlock(gaps: readonly { severity: string; title: string; detail: string; path: string | null }[]): string {
  if (gaps.length === 0) return "(none recorded — the review raised nothing that went unfixed)";
  return gaps
    .map((gap) => `- [${gap.severity}] ${gap.title}${gap.path !== null ? ` (${gap.path})` : ""}: ${gap.detail}`)
    .join("\n");
}

export default smithers((ctx) => {
  const stackMapPath = ctx.input.stackMapPath;
  const map = stackMapPath ? loadStackMapSync(stackMapPath) : null;

  if (map === null) {
    return (
      <Workflow name="stack-push">
        <Task id="push:missing" output={outputs.ack}>
          {() => {
            throw new Error(`No stack map at "${stackMapPath}". Run \`xiv stack plan\` first.`);
          }}
        </Task>
      </Workflow>
    );
  }

  const repo = ctx.input.repo || (repoKeys(map)[0] ?? "");
  const stale = staleEntries(map, repo);
  const newBatch = entriesToPush(map, repo, ctx.input.count);
  // Total for this repo's substack, so a PR can say "entry 2 of 4" rather than a bare index.
  const substackSize = entriesForRepo(map, repo).length;

  return (
    <Workflow name="stack-push">
      <Sequence>
        {/* Re-sync open PRs that a later amend re-flowed (lower in the stack). */}
        {stale.map((entry) => {
          const resynced = ctx.outputMaybe(outputs.resync, { nodeId: `push:resync:${entry.issueId}` });
          return (
            <Sequence key={`resync-${entry.issueId}`}>
              <Task
                id={`push:resync:${entry.issueId}`}
                output={outputs.resync}
                agent={agents.autonomous}
                timeoutMs={900_000}
                heartbeatTimeoutMs={300_000}
              >
                <StackResyncPrompt branch={entry.branchName} prNumber={entry.prNumber ?? 0} />
              </Task>
              <Task
                id={`push:resync-record:${entry.issueId}`}
                output={outputs.ack}
                skipIf={resynced === undefined}
              >
                {async () => {
                  const current = loadStackMapSync(stackMapPath);
                  if (current === null) throw new Error(`stack map vanished at "${stackMapPath}"`);
                  const sha = resynced?.headSha || entry.headSha;
                  await saveStackMap(stackMapPath, updateEntry(current, entry.issueId, { headSha: sha, pushedSha: sha }));
                  return { ok: true, detail: `re-synced ${entry.branchName} (PR #${entry.prNumber ?? 0})` };
                }}
              </Task>
            </Sequence>
          );
        })}

        {/* Publish the next batch of built entries, bottom to top, as stacked PRs. */}
        {newBatch.map((entry) => {
          const opened = ctx.outputMaybe(outputs.prOpen, { nodeId: `push:open:${entry.issueId}` });
          const described = ctx.outputMaybe(outputs.describe, { nodeId: `push:describe:${entry.issueId}` });
          const base = prBaseFor(map, entry);
          const title = `${entry.issueId}: ${entry.issueTitle}`;
          // Facts we already hold. The describing agent is never asked to restate these — it would
          // eventually garble the stack position, and there is nothing to gain from letting it try.
          const footerLines = [
            `Linear issue: ${entry.issueId}`,
            `Part of the \`${map.feature}\` stack (entry ${entry.position + 1} of ${substackSize}), stacked on \`${base}\`.`,
          ];
          // Falls back to the bare footer when describing failed. A PR with a thin body is a far
          // better outcome than a stack that stops publishing because prose generation broke.
          const body = described !== undefined
            ? composePrBody({ description: described, footerLines })
            : footerLines.join("\n\n");
          return (
            <Sequence key={`open-${entry.issueId}`}>
              <Task
                id={`push:describe:${entry.issueId}`}
                output={outputs.describe}
                agent={agents.autonomous}
                continueOnFail
                timeoutMs={900_000}
                heartbeatTimeoutMs={300_000}
              >
                <PrDescribePrompt
                  branch={entry.branchName}
                  base={base}
                  issueRef={`${entry.issueId} — ${entry.issueTitle}`}
                  knownGaps={gapsBlock(entry.knownGaps)}
                  acceptanceCriteria="(see the linked issue; describe the diff, not the ticket)"
                  schema={JSON.stringify(prDescriptionSchema.shape, null, 2)}
                />
              </Task>
              <Task
                id={`push:open:${entry.issueId}`}
                output={outputs.prOpen}
                agent={agents.autonomous}
                timeoutMs={900_000}
                heartbeatTimeoutMs={300_000}
              >
                <PrOpenPrompt branch={entry.branchName} base={base} title={title} body={body} draft={ctx.input.draft} />
              </Task>
              <Task
                id={`push:open-record:${entry.issueId}`}
                output={outputs.ack}
                skipIf={opened === undefined}
              >
                {async () => {
                  const current = loadStackMapSync(stackMapPath);
                  if (current === null) throw new Error(`stack map vanished at "${stackMapPath}"`);
                  const sha = opened?.headSha || entry.headSha;
                  await saveStackMap(
                    stackMapPath,
                    updateEntry(current, entry.issueId, {
                      status: "pr-open",
                      prNumber: opened?.prNumber,
                      prUrl: opened?.prUrl,
                      headSha: sha,
                      pushedSha: sha,
                    }),
                  );
                  return { ok: true, detail: `opened PR #${opened?.prNumber ?? 0} for ${entry.branchName}` };
                }}
              </Task>
            </Sequence>
          );
        })}
      </Sequence>
    </Workflow>
  );
});
