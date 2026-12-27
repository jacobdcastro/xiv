#!/bin/bash
# Paste into a claude.ai cloud environment's "Setup script". Writes both rulesets as user instructions.
mkdir -p ~/.claude
{
  echo "Both rulesets below are always on, for every response, without being invoked."
  for path in DietrichGebert/ponytail/HEAD/skills/ponytail/SKILL.md \
              ayghri/i-have-adhd/HEAD/skills/i-have-adhd/SKILL.md; do
    echo
    # fail open: a fetch error must not stop the session from starting
    curl -fsSL "https://raw.githubusercontent.com/$path" || echo "Setup could not fetch $path; tell the user."
  done
} > ~/.claude/CLAUDE.md
