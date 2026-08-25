---
name: test-writing
description: Write tests that can actually fail — unit, component, integration, or E2E. Enforces adversarial test design (enumerate scenarios from the spec before reading the implementation, prove every test can fail, fail-closed on suspected bugs) plus a light human-in-the-loop protocol (batched questions, end-of-run teach-back). Use whenever writing or extending tests of any kind — new feature coverage, regression tests for a bugfix, backfilling an untested module, adding E2E journeys — even if the user just says "add tests", "cover this", or asks for an implementation that implies tests.
metadata:
  internal: false
---

# test-writing

Your loyalty is to the **specified behavior** (issue, spec, types, user intent), never to the
implementation — a test that merely re-asserts what the code currently does certifies bugs as
intended behavior. The one question to ask of every test you write:

> **Could this test pass while the behavior it guards is broken?**

If yes, redesign it. Everything below exists to make the answer "no".

## Step 1 — Derive the contract before reading the implementation

Read the spec first (Linear issue / PRD / type signatures / how a real user would describe the
feature) and write down what the behavior *must* do. Only then read the code — reading it first
anchors you, and its bugs become "expected values" in your assertions. Where spec and code
disagree, that is a finding, not a test fixture.

## Step 2 — Enumerate scenarios exhaustively

List scenarios across these buckets before writing any test; skipping a bucket must be a
decision, not an oversight:

- **Happy paths** — each distinct way a user legitimately succeeds (usually more than one).
- **Error paths** — each way it should fail, and *how* (error type, message, status,
  user-visible feedback — not just "throws").
- **Boundaries** — empty / one / many; zero / negative / max; unicode & whitespace; null or
  absent at every optional seam.
- **State transitions & persistence** — survives reload/refetch/restart; illegal transitions
  rejected.
- **Idempotency & replay** — run it twice; retry after partial failure.
- **AuthZ / privacy** — the wrong user, the logged-out user, the other tenant.
- **Concurrency & async timing** — races, out-of-order completion, async workers.

For each scenario you keep, name the **realistic regression it would catch**. If you can't, cut
it — it's ballast that dilutes signal.

## Step 3 — Route each scenario to the right level

| Level | What belongs here | Read first |
|---|---|---|
| unit | pure logic, branching, boundary math, error mapping — cheap, so be exhaustive | `references/unit.md` |
| component | one UI component: real render, user events, accessible queries, a11y, visual states | `references/component.md` |
| integration | real collaborators composed at a seam: handler + DB, service + queue, contract shape | `references/integration.md` |
| e2e | full stack, real user journeys through supported product entrypoints | `references/e2e.md` |

Push each scenario to the **lowest level that can truly falsify it** — but never to a level that
can't observe the claim (a mocked-DB "integration" test cannot falsify a persistence claim).
Read the reference for each level you write at.

## Rules that hold at every level

- **Prove every test can fail.** Bugfix: run the regression test on pre-fix code and see red
  first. New coverage: temporarily break the behavior, watch the test fail for the *right
  reason* with a message that names the real problem, revert. A test never seen red is
  unverified.
- **Fail-closed.** A well-designed test failing on a real product bug is doing its job. Never
  weaken an assertion, broaden a matcher, or add a retry to reach green.
- **Assertions are exact, scoped, and semantic.** Assert the values a user would see or the
  exact persisted shape — not presence-of-some-text, `toBeTruthy()`, or internal call counts.
  Wrong data must fail the test.
- **Don't bypass the behavior under test in setup.** Seeding prerequisite state directly is fine
  when its creation is covered elsewhere; short-circuiting the path you're testing is not.
- **Determinism & isolation.** Control clock, randomness, timezone, network. No arbitrary
  sleeps — wait on semantic signals. Every test owns its data and passes in any order.
- **Match the repo.** Discover the existing frameworks, helpers, factories, and run commands
  before inventing your own.

## Judgment calls and the human

You are expected to make judgment calls — visibly. Maintain a **question queue** as you work:
ambiguous expected behavior, bug-or-feature calls, scenarios you skipped and why. Never ask
permission to write a test; interrupt mid-task **only** if the answer would redirect the
remaining work.

When a test reveals a suspected bug, don't bend the test to match the implementation:

- **Clear bug** (spec/type/obvious-UX violation): keep the test fail-closed per the repo's
  convention for known-failing tests, and report it prominently.
- **Unclear bug-or-intended**: write the test to your best reading and queue the question.

## Teach-back

End every run with this exact structure — it lets the human audit your test *design* in two
minutes. Before writing it, spot-check your tests against the `test-audit` skill's per-test
questions; fix what you find, and note anything you couldn't.

```
## What I tested and why
One short paragraph: the behavior contract as I understood it, and the design approach.

## Coverage map
| scenario | level | test | regression it catches |

## Judgment calls I made
Decisions you should be able to veto (level choices, skipped scenarios, interpreted behavior).

## Suspected bugs (fail-closed)
Each with: the test that reveals it, expected vs. actual, and why I believe spec > code here.

## Questions for you
Numbered, concrete, answerable in one line each. Empty section if none — say so.
```

## References

- `references/unit.md` — contracts not internals, boundary analysis, mock discipline.
- `references/component.md` — user events, accessible queries, the state matrix.
- `references/integration.md` — real collaborators, outcome assertions, idempotency, contract tests.
- `references/e2e.md` — real journeys, product entrypoints, async workers, fail-closed soft assertions.
