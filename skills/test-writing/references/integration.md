# Integration tests

Integration tests falsify claims no unit test can observe: that real collaborators actually
compose — the handler and the real database, the service and the real queue. Every fake deletes
a class of bug from what the test can catch, so the burden of proof is on the fake.

## Real collaborators by default

- Real database (test container / local instance per repo convention), real queue, real
  serialization — everything inside the system's boundary stays real.
- Fake only what crosses to the outside world (third-party APIs, payment rails, email), at the
  network edge with contract-shaped responses — not by mocking your own client wrapper, whose
  bugs are exactly what this level exists to catch.
- If the scenario's regression is "wrong data saved", the test needs the real store or it
  belongs at another level.

## Enter through the public entrypoint

Exercise the system the way its real caller does — the HTTP route, the command handler, the
exported service method — not internal functions three layers down. A test of "user can update
their profile" that writes the profile via SQL and only exercises the read has tested nothing
about updating.

## Assert on outcomes at the boundary

Assert what the system durably did, not what it internally called:

- the **exact persisted shape** — every field the read side depends on, not "a row exists". A
  new write path silently dropping a column is the canonical integration regression, and only
  exact-shape assertions catch it.
- the full response contract (status, body shape, error codes), not one happy field
- emitted events/jobs with their exact payloads
- for replacement/refactor work: same input through old and new paths, outputs identical
  (parity), per the behavior-preserving-change protocol

## Scenarios this level owes

- **Transactionality**: force a failure mid-operation; assert nothing partial persisted.
- **Idempotency**: run the same operation twice; assert the outcome the spec demands.
- **Concurrency**: two actors racing on the same resource where the domain cares (double-spend,
  double-submit, optimistic locking).
- **AuthZ at the seam**: wrong user / wrong tenant / expired session gets the specified refusal
  — asserted by exact status *and* by the absence of the side effect.
- **Error propagation**: a collaborator failing (DB down, queue full, timeout) surfaces as the
  specified error, not a hang or a 500-shaped mystery.

## Isolation

Each test creates and owns its data with unique per-run identifiers; no shared mutated fixtures;
passes in any order. Await outcomes semantically — poll the row, consume the event.

## Contract tests are wiring checks, nothing more

A contract/schema test proves two sides agree on a shape — nothing about behavior. Never count
one as journey coverage, and flag it in the coverage map when a seam's only coverage is
contractual.
