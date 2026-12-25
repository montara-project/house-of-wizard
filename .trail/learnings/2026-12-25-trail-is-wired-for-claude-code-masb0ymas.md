---
title: Trail is wired for Claude Code only and its learnings are public
author: Masb0ymas
date: 2026-12-25
branch: dev
cost: { minutes: 1, tokens: 1244 }
id: l-fe387e40
scope: repo
status: active
src: agent
touches:
  - ".claude/settings.json"
  - ".oxlintrc.json"
  - ".oxfmtrc.json"
---

## Decided
Trail runs for Claude Code only and is shared with the team, so its learnings are committed. The repository is public, so everyone can read them.

In the code: set up with `trail init --agents claude --no-global --team`. That writes `.claude/settings.json` and `.trail/`.

## Tried and ruled out
- Plain `trail init` from an agent session writes nothing, because its agent picker needs an interactive terminal.
- Wiring every detected agent (`trail init --yes`): it adds about 19 files and also changes user-level settings that affect every repository on the machine.
- Keeping Trail private to one person (`--just-me`): offered, and the team mode was chosen instead.

## Watch out
- Never put customer data, credentials or unfixed security problems in a learning, because the repository is public.
- Trail's generated script fails our lint and formatting rules, which would turn CI red. `.trail/` is excluded in `.oxlintrc.json` and `.oxfmtrc.json`; keep it there.
