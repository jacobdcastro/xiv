# E2E tests

An E2E test earns its cost only by proving what no lower level can: a **real user journey**
through the **real stack**. Every corner cut — a bypassed entrypoint, a mocked service, a
generic assertion — turns that proof into an expensive integration test that lies about its
coverage.

## Journeys, not pages

Design each test as a story a real user would tell: "I sign up, create a project, invite a
teammate, they accept, both see it." Derive journeys from the acceptance criteria and real
usage, not the list of screens. One journey per test — two tests telling the same story with
different data are one test and a decoy.

## Supported product entrypoints only

- Enter through what a user or a documented public API can reach. Direct DB writes or
  private-API setup are allowed only for prerequisite state that is (a) not part of this journey
  and (b) covered by another test — and the bypass gets a comment naming that covering test.
- If the journey's point is "the user can create X", creating X via the API and asserting the UI
  shows it has tested rendering, not the journey.

## Real services, including the async ones

- Every service the journey claims to prove must actually be contacted — including workers,
  queues, and schedulers. "The export email arrives" means observing the worker's real output
  (mailbox capture, artifact bucket), not the "queued" toast.
- Wait on semantic signals — the row, the event, the rendered value — with generous
  journey-level timeouts.

## Assertions that detect wrong data

- Assert exact values scoped to the element/region that carries them ("the invoice total cell
  reads $1,024.00") — not that "1,024" appears somewhere, not that no error toast fired.
- Assert the *absence* of what must not leak: the other tenant's project name, the private field.
- After a mutating step, prove persistence the way a user would: refresh / revisit / re-login.

## Fail-closed discipline

- Soft assertions **only** for confirmed, tracked product gaps — and the test must demonstrably
  execute past them. A soft assertion the run never reaches is a blind spot wearing a coverage
  badge.
- Distinguish the **oracle** from the **rigging**: make setup/auth/navigation steps fail loudly
  with distinct, named errors, so a red run says "environment broke" vs. "product broke" at a
  glance.

## What each journey owes (where the story requires it)

State transitions ▸ persistence across refresh/revisit ▸ RBAC/privacy boundaries (the other
user cannot see/do it) ▸ error recovery (the user makes a mistake mid-journey and still
succeeds) ▸ idempotency (double-click, resubmit, replayed webhook).

## Cost discipline

Unique per-run data; no dependence on residue from prior runs; parallel-safe. Keep the count
small and the journeys fat — E2E proves the *composition*; lower levels prove the *branches*.
