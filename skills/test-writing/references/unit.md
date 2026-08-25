# Unit tests

Unit tests are the cheapest level, so this is where exhaustiveness lives. A unit suite that only
covers the happy path was written by reading the implementation.

## Test the contract, not the internals

Assert on inputs → outputs and on effects at the unit's declared boundary — never on private
state or how many times an internal helper ran, which pins the implementation so honest
refactors break tests while wrong output sails through. Exception: when a call **is** the
contract ("publishes exactly one event", "writes through the audit logger"), asserting on it is
semantic, not trivia.

## Boundary analysis is mandatory

For every input, walk the classic boundaries and keep the ones that map to a realistic regression:

- collections: empty, exactly one, many, at any documented max
- numbers: zero, negative, boundary values, off-by-one on every threshold/comparison in the spec
- strings: empty, whitespace-only, unicode/emoji, very long, injection-shaped when parsed
- optionals: null/undefined/absent at every optional seam — separately, not just "all missing"
- time: DST transitions, month/year rollover, epoch vs. ISO, the *user's* timezone vs. the server's

## Error paths are first-class contracts

"It throws" is not an assertion. Assert the error type, code, and the message parts a caller or
user depends on. If the unit maps upstream errors (DB error → domain error → HTTP status), test
the mapping table explicitly — error-path regressions are among the most common and least tested.

## Table-driven tests, with discipline

Parameterize input classes, but every row must catch a distinct regression — ten rows through
the same branch are one test and nine decoys. Name rows by scenario, not input value.

## Mock discipline

Mock only true seams: network, filesystem, clock, randomness, process boundaries. Everything
else stays real — over-mocking verifies the mock's script, not the code, the canonical false-pass.

- More than ~2 mocks → the scenario probably belongs at integration level.
- Never mock the module's own siblings to "isolate" it — composition bugs are bugs.
- Fix the clock and seed randomness wherever either is touched; flaky units train people to
  rerun instead of read.

## Property-based tests

When the contract is an invariant ("output is always sorted", "encode∘decode = identity",
"total never goes negative"), a property-based test falsifies it far harder than examples can —
use the repo's property-testing library, or a loop over generated cases. Keep example-based
tests alongside for the known nasty inputs.
