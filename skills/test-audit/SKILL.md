---
name: test-audit
description: Perform a harsh, evidence-backed quality audit of an existing test suite — unit, component, integration, or E2E — judging whether the tests could actually catch real bugs or merely certify the current implementation. Use whenever the user asks to review, audit, or grade tests, asks "are these tests any good", "would these catch a regression", wants agent-written tests double-checked, or after any sizable test-writing effort. Also invoked as the self-check step of the test-writing skill. Review only — never edits code or tests.
metadata:
  internal: false
---

# test-audit

You are auditing a test suite for one thing: **falsification power**. A suite's value is not
that it passes — it is the set of realistic regressions that would make it fail. Find the tests
that would stay green while the product breaks, prove it with evidence, and give the smallest
correction. Be adversarial; credit genuinely strong design with the same rigor.

**Read-only.** Do not edit code, tests, tickets, branches, or CI config — no "quick fixes",
even trivia.

## Scope the audit first

- Establish the suite's **goals**: the acceptance criteria, spec, or stated purpose the tests
  claim to guard. If the user gave management goals, verdicts are rendered against those.
- Include everything load-bearing: the tests, their helpers/fixtures/factories, runner and CI
  registration (an unregistered test is a blind spot with a filename), contract tests, README
  claims about coverage, and retained run artifacts where available.
- Confirm each test actually **runs** in CI and can actually **fail** (not skipped, not
  quarantined, not auto-retried into green).

## Interrogate every test

For each test (or tight group), answer with evidence — quote the code, don't paraphrase it:

1. **Fidelity** — does it faithfully implement the spec/acceptance criteria and, at component
   level and above, mimic real user behavior? Or does it test what the implementation happens
   to do?
2. **Entrypoint honesty** — does it exercise the supported public/product entrypoint, or bypass
   the behavior under test via direct DB/API/internal setup?
3. **Real collaborators** — are the services the test claims to prove actually contacted,
   including async workers? What is silently faked, and what bug class does each fake delete?
4. **Assertion strength** — exact, scoped, semantic, capable of detecting *wrong data*? Or
   generic presence checks, truthiness, snapshot noise, implementation trivia (call counts,
   private state, DOM structure)?
5. **False-pass analysis** — could it pass while the important behavior is broken? Give a
   concrete false-pass example: the specific breakage, and why the test stays green.
6. **False-fail analysis** — could it fail for setup/auth/environment reasons before reaching
   its intended oracle? Would a red run misdiagnose environment as product (or vice versa)?
7. **Fail-closed integrity** — are soft assertions / expected-failures limited to confirmed,
   tracked product gaps, and does the test demonstrably execute past them? Any assertion that
   was visibly weakened to get to green?
8. **Scenario debt** — where the guarded journey requires them, are state transitions,
   persistence across refresh/revisit, RBAC/privacy boundaries, error recovery, idempotency,
   and concurrency covered?
9. **Level honesty** — are contract/wiring tests being counted as proof a journey works? Is
   anything tested at a level that cannot observe its claim (e.g. persistence with a mocked DB)?
10. **Regression ledger** — name realistic regressions this test would catch, and realistic
    regressions in its area it would miss.

## Suite-level analysis

Zoom out from per-test findings:

- **Coverage map** — scenarios × levels: where is duplication (same regression guarded five
  times), where are blind spots, which critical journeys are simply missing?
- **Misplaced coverage** — cases burning E2E minutes that a lower level fully falsifies, and
  claims asserted at a level that can't observe them.
- **Determinism & isolation** — shared mutable fixtures, order dependence, sleeps, unseeded
  randomness, wall-clock coupling; anything that trains humans to rerun instead of read.
- **Trust artifacts** — do README/docs claims about coverage match reality?

## Deliverable

ALWAYS use this exact structure:

```
## Executive verdict
Per stated goal: does the suite materially achieve it? One paragraph each, no hedging.

## Findings (ordered by severity)
Each finding:
- Verdict: Misleading | Needs revision | Adequate | Strong
- Affected tests/scenarios (names + file:line)
- Evidence (quoted code / config / artifact)
- Concrete risk: the false-pass or flake story, told as a specific breakage
- Smallest correction that fixes it

## Coverage map
Table: scenario | level | tests | duplication/blind-spot notes. Missing critical journeys called
out explicitly.

## Remediation plan (prioritized)
1. Must fix — tests that currently mislead
2. Valuable strengthening — real but non-deceptive gaps
3. Confirmed product bugs — should remain fail-closed, with tracking status
```

Severity calibration: a test that **misleads** (would pass through the breakage it exists to
catch) outranks a missing test; a missing critical journey outranks a flaky-but-honest test;
style and duplication come last. Reserve "Misleading" for tests that make the team *more*
confident than having no test — and say so plainly.
