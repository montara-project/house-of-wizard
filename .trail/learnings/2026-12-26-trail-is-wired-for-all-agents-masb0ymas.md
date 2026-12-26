---
title: "Trail is wired for all agents via AGENTS.md and repo skills, and learnings are public"
author: Masb0ymas
date: 2026-12-26
branch: dev
id: l-491e6838
scope: repo
status: active
replaces: l-fe387e40
src: agent
touches:
  - AGENTS.md
  - ".claude/settings.json"
  - ".oxlintrc.json"
  - ".oxfmtrc.json"
---

## Decided
Trail is wired for both Claude Code and other agents, and shared with the team so learnings in `.trail/learnings/` are committed. Because the repository is public, everyone can read them.

In the code: set up with `trail init --agents claude antigravity --no-global --team --no-build` (writes `.claude/settings.json`, `.trail/`, and the fenced Trail + Learnings block in `AGENTS.md`, which `CLAUDE.md` also imports via `@AGENTS.md`), plus `.agents/skills/trail/SKILL.md` for agents that discover repo skills under `.agents/skills/`.

## Tried and ruled out
- Plain `trail init` from an agent session writes nothing, because its agent picker needs an interactive terminal.
- Wiring every detected agent (`trail init --yes`): adds ~19 files and changes user-level settings affecting all repos on the machine.
- `--agents claude agents` without `--no-mcp`: also adds `opencode.json` at the repo root, which is unnecessary when `AGENTS.md` + `.agents/skills/trail/SKILL.md` suffice.
- Symlinking `.claude/skills/trail` to `.agents/skills/trail`: Claude Code already loads `~/.claude/skills/trail/SKILL.md` globally, so a repo symlink would duplicate it.
- Keeping Trail private to one person (`--just-me`): team mode was chosen instead.

## Watch out
- Never put customer data, credentials or unfixed security problems in a learning, because the repository is public.
- Trail's generated scripts and skills fail repo lint/formatting rules, which would turn CI red. Keep `.trail/`, `.claude/`, and `.agents/` excluded in `.oxlintrc.json` and `.oxfmtrc.json`.
