# Component tests

A component test is a miniature user journey: drive the component the way a person with a mouse,
keyboard, or screen reader would, and assert what they would perceive.

## Interact like a user, query like assistive tech

- Drive with real user events (click, type, tab, Escape), not by calling handlers or setting
  state. If a behavior is unreachable through interaction, users can't reach it either —
  question the scenario before bypassing it.
- Query by role, accessible name, and label — the accessibility tree is the component's public
  contract, and querying it gives a11y coverage for free. `data-testid` is a last resort for
  regions with no semantic identity; class names and DOM structure are implementation.
- No shallow rendering, no asserting on child props or internal state. Render the real thing;
  stub only true seams (network, router, providers), using the repo's existing test providers
  and factories.

## The state matrix is the coverage map

Enumerate and cover every meaningful state a user can observe:

- default render with realistic (not minimal) props
- each variant/prop combination that changes what the user sees or can do
- loading, empty, and error states — including what the user can *still* do in them
- disabled/readonly actually preventing the action, not just looking grey
- controlled vs. uncontrolled behavior if the component supports both

Then the interactions: each callback fires with the **exact payload** the parent depends on;
keyboard operability end-to-end (tab order, Enter/Space/Escape, focus trap and restore for
overlays); user-visible text asserted by exact, scoped content.

## Async and timing

Await semantic conditions (`findBy*`, `waitFor` on a specific assertion). Fake timers only when
time is the contract (debounce, autosave delay) — then assert both sides of the threshold.

## Storybook repos

Where the repo uses Storybook, stories are the fixture source of truth: write/extend a story per
matrix state and reuse them in tests (composeStories or the repo's pattern) so tests, docs, and
visual review can't drift apart. A state tested but not storied is invisible to human review.

## Snapshots

Full-render snapshots fail on every honest change until fatigue approves real regressions —
prefer explicit assertions. A narrow snapshot of a small serialized structure (not a DOM tree)
is occasionally acceptable.
