# xiv plugin

Installs ponytail and i-have-adhd (tracked from upstream). Personal skills go in `skills/<name>/SKILL.md`.

If you already have `ponytail@ponytail` or `i-have-adhd@i-have-adhd`, uninstall them first, or their hooks run twice.

## Terminal and desktop (Code tab)

    claude plugin marketplace add jacobdcastro/xiv
    claude plugin install xiv@xiv

## Cloud, Cowork and chat

At https://claude.ai/customize/plugins choose Add > Add marketplace, enter `jacobdcastro/xiv`, install `xiv`, then start a new session.

## Always on

- Each Mac: `touch ~/.claude/.i-have-adhd-always` (ponytail is on by default).
- Cloud sessions: paste `cloud-setup.sh` into each environment's Setup script.
- Chat and Duet: paste `instructions.md` into Settings > Instructions for Claude.

Not yet tested: cloud sessions and Duet. The docs do not say whether Duet reads those Instructions.
