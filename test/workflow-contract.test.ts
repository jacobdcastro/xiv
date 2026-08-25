// Two engine contracts that are invisible at the type level and silent at runtime, so only a
// static scan of the pack can hold them:
//
//   1. A workflow consumed as a subflow MUST declare its result table as `output`. The engine
//      populates RunResult.output from `schema.output` and from no other table name, so a
//      different name hands the parent `undefined` and fails INVALID_OUTPUT — after the child has
//      already done all of its (expensive) work.
//   2. No workflow may test an optional `ctx.input` field against `undefined`. Inputs are hydrated
//      by selecting a row out of the shared `input` table, so an unsupplied field arrives as SQL
//      NULL — `null`, never `undefined` — and the test is true on every run.
//
// Both shipped as real bugs in pr-review-loop: it named its result table `report` and guarded on
// `ctx.input.prNumber !== undefined`, so `xiv ship` skipped opening a PR entirely, attached to
// PR #0, and then failed validation on the way out.
import { describe, expect, test } from "bun:test";
import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";

const WORKFLOW_DIR = join(import.meta.dir, "..", "pack", "workflows");

interface WorkflowSource {
  readonly name: string;
  readonly path: string;
  readonly source: string;
}

async function readWorkflows(): Promise<WorkflowSource[]> {
  const entries = await readdir(WORKFLOW_DIR);
  const files = entries.filter((entry) => entry.endsWith(".tsx")).sort();
  return Promise.all(
    files.map(async (file) => ({
      name: basename(file, ".tsx"),
      path: join(WORKFLOW_DIR, file),
      source: await readFile(join(WORKFLOW_DIR, file), "utf8"),
    })),
  );
}

/** Strip `//` line comments so prose about these very rules cannot trip the scanners. */
function withoutLineComments(source: string): string {
  return source
    .split("\n")
    .map((line) => line.replace(/^\s*\/\/.*$/, ""))
    .join("\n");
}

/** The body of the `createSmithers({ ... })` literal, found by balancing braces. */
function createSmithersBody(source: string): string {
  const call = source.indexOf("createSmithers({");
  if (call === -1) return "";
  const open = source.indexOf("{", call);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, index);
    }
  }
  return "";
}

/** Result-table names a workflow declares. The map is flat: one `name: schema,` per line. */
function resultTables(source: string): string[] {
  const body = withoutLineComments(createSmithersBody(source));
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*:/gm)].map((match) => match[1]);
}

/** Default-imported identifier -> module specifier, for resolving `workflow={ident}`. */
function defaultImports(source: string): Map<string, string> {
  const imports = new Map<string, string>();
  for (const match of source.matchAll(/^import\s+([A-Za-z_$][\w$]*)\s+from\s+["']([^"']+)["']/gm)) {
    imports.set(match[1], match[2]);
  }
  return imports;
}

/** Workflow names this file runs as a subflow, resolved through its imports. */
function subflowTargets(source: string): string[] {
  const imports = defaultImports(source);
  const targets: string[] = [];
  for (const match of withoutLineComments(source).matchAll(/workflow=\{([A-Za-z_$][\w$]*)\}/g)) {
    const specifier = imports.get(match[1]);
    if (specifier === undefined) continue;
    targets.push(basename(specifier).replace(/\.(tsx|ts|js)$/, ""));
  }
  return targets;
}

const workflows = await readWorkflows();
const byName = new Map(workflows.map((workflow) => [workflow.name, workflow]));

describe("workflow pack parsing", () => {
  // Guards the scanners themselves: a regex that quietly matches nothing would make every
  // contract below pass vacuously, which is worse than no test at all.
  test("finds the workflows and reads their result tables", () => {
    expect(workflows.length).toBeGreaterThan(5);
    expect(byName.has("pr-review-loop")).toBe(true);
    expect(resultTables(byName.get("pr-review-loop")?.source ?? "")).toContain("input");
    expect(resultTables(byName.get("linear-implement")?.source ?? "")).toContain("plan");
  });

  test("resolves subflow targets through their imports", () => {
    expect(subflowTargets(byName.get("linear-to-pr")?.source ?? "").sort()).toEqual([
      "linear-implement",
      "pr-review-loop",
    ]);
  });
});

describe("subflow result-table contract", () => {
  const targets = [...new Set(workflows.flatMap((workflow) => subflowTargets(workflow.source)))].sort();

  test("some workflow is actually run as a subflow", () => {
    expect(targets.length).toBeGreaterThan(0);
  });

  test.each(targets)("%s declares its result table as `output`", (target) => {
    const workflow = byName.get(target);
    expect(workflow).toBeDefined();
    expect(resultTables(workflow?.source ?? "")).toContain("output");
  });
});

/**
 * Comparisons of a TOP-LEVEL input field against `undefined`, directly or through a local alias.
 *
 * Scoped to top-level fields on purpose: indexing into a field that holds a supplied JSON object
 * (`ctx.input.repos[key] !== undefined`) is a plain property lookup, where a missing key really
 * does read as `undefined`. It is the column itself that can never be `undefined`, only NULL.
 */
function undefinedComparisons(source: string): string[] {
  const body = withoutLineComments(source);
  const direct = [...body.matchAll(/ctx\.input\.[A-Za-z_$][\w$]*\s*[!=]==\s*undefined/g)].map(
    (match) => match[0],
  );
  const aliased: string[] = [];
  for (const declaration of body.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*=\s*ctx\.input\.[A-Za-z_$][\w$]*\s*;/g)) {
    const alias = declaration[1];
    for (const use of body.matchAll(new RegExp(`\\b${alias}\\s*[!=]==\\s*undefined`, "g"))) {
      aliased.push(use[0]);
    }
  }
  return [...direct, ...aliased];
}

describe("optional input contract", () => {
  test("the scanner sees through a local alias", () => {
    const aliased = "const repo = ctx.input.repo;\nif (repo === undefined) return null;\n";
    expect(undefinedComparisons(aliased)).toEqual(["repo === undefined"]);
    // ...and leaves indexing into a supplied JSON object alone.
    expect(undefinedComparisons("ctx.input.repos[issue.repo] !== undefined")).toEqual([]);
  });

  test.each(workflows.map((workflow) => workflow.name))(
    "%s never compares a top-level ctx.input field against undefined",
    (name) => {
      // An unsupplied input is `null`, not `undefined`. Read it through
      // pack/lib/workflow-input.ts, or fall back with `??` / `||` instead.
      expect(undefinedComparisons(byName.get(name)?.source ?? "")).toEqual([]);
    },
  );
});
