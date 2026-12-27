# xiv plugin

Installs ponytail and i-have-adhd (tracked from upstream). Personal skills go in `skills/<name>/SKILL.md`.

If you already have `ponytail@ponytail` or `i-have-adhd@i-have-adhd`, uninstall them first, or their hooks run twice.

## Terminal and desktop (Code tab)

    claude plugin marketplace add jacobdcastro/xiv
    claude plugin install xiv@xiv

## Cloud, Cowork and chat

At https://claude.ai/customize/plugins choose Add > Add marketplace, enter `jacobdcastro/xiv`, install `xiv`, then start a new session.

Not yet tested there: whether the two dependencies and their hooks load. Chat skips hooks.
