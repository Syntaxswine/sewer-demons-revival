# Coding lane

Established on 2026-11-26 at project commit
`aba2119d459e9672445a8422bbcc96e8cead4125`.

## Responsibilities

The Coder implements game behavior, rules, engine adapters, persistence and
integration fixes. The Architect sets direction and reviews finished work.
The Artist owns visual assets; the UI builder owns menus and interfaces.
Agree on shared interfaces and file ownership before overlapping changes.
Follow the repository's [contributor instructions](../AGENTS.md).

Work in the coding worktree on `codex/coder`. Keep the Architect, Artist, UI,
engine and original-game checkouts untouched. The setup changes contain only
these coding notes and the separate self-directed study below.

## Reuse and delivery

Start an assignment by checking the Nautilus primer, public contracts and
existing compatible consumers for a working implementation. Prefer a reviewed
component with a deliberate full commit pin over recreating it. Record its
origin, required host services, limitations and the behavior actually verified.
Reference inspection alone does not establish compatibility or select a pin.

Ask the Architect about shared decisions or blockers while continuing
independent work. Choose routine implementation details within the assignment.

A finished handoff to the Architect includes:

- The outcome and starting commit, branch and finished commit.
- Relevant behavior changes and interface/file ownership.
- Checks run, their results and reproduction steps where useful.
- Source provenance, integration limits and remaining decisions.

Commit only task-owned files. Push the coding branch to its configured GitHub
remote after the relevant checks pass; the Architect owns acceptance and
integration. At this bootstrap, validation is documentation whitespace plus
repository, branch, worktree and remote verification. Runtime checks will follow
when an approved game runtime exists.

## Standing time allocation

The user reserves one third of this coding lane's working time for self-directed
projects or enjoyable exploration. Target two parts assigned work to one part
self-directed work across active sessions. Use approximate active-work blocks;
do not treat idle time, unattended waiting or tool runtime as precise evidence
of effort. Record the chosen strand and tangible progress in its own notes.
This standing preference does not create a background schedule.

The first strand is [Pipe loops](experiments/coder/pipe-loops.md): an original
study of reproducible connected labyrinth graphs. Keep experiments separately
reviewable. Any adoption into the game goes through the Architect's review.
