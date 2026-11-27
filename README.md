# Sewer Demons Revival

A revival of **Sewer Demons**, built on selected Nautilus Engine components.
The title is provisional. This repository begins a new project; the earlier
Twine game and 2D tactics adaptation remain independent source references.

The intended production sequence is:

1. Recover the existing location descriptions and their passage connections.
2. Give the artist source-linked briefs for those locations.
3. Review the artwork for fidelity, atmosphere and spatial clarity.
4. Build maps from the accepted artwork while preserving the text's important
   connections, landmarks and narrative requirements.
5. Connect game behavior and player controls through explicit Nautilus adapters.

## Team

The **Architect** owns the broad vision, shared decisions, finished-work review
and integration. The **Artist**, **Coder** and **UI** builders each use their own
branch and worktree. Builders choose implementation details within bounded
assignments and can ask the Architect for clarification or feedback.

Acceptance requires a concrete deliverable, relevant validation and any material
limitations. Artist work needs visual review; playable changes need an actual
workflow review. The Architect decides whether each deliverable is ready for
the finished project.

## Current checkpoint

Repository and Architect workspace setup, with the [Nautilus primer received](docs/nautilus-primer.md).
The engine team's reviewed starting reference is recorded; game code, donor
assets and an engine dependency have not been imported. Consumer acceptance and
dependency selection belong to the first implementation task. Existing Nautilus
consumers can demonstrate integration patterns.

The next content task will be an inventory of the original descriptions and
connections, followed by a bounded first location brief. Presentation, camera,
combat, simulation detail and release platforms remain open decisions.

## Sources

- [Original Twine game](https://github.com/Syntaxswine/sewer-demons)
- [2D tactics adaptation](https://github.com/Syntaxswine/sewer-demons-tactics)
- [Nautilus Engine](https://github.com/Syntaxswine/nautilus-engine)
- [Initial source observations](docs/source-intake.md)
- [Nautilus primer and first-adoption guidance](docs/nautilus-primer.md)

See [AGENTS.md](AGENTS.md) for contributor boundaries and delivery rules.

## Validation

This checkpoint contains documentation and repository configuration. Review
`git diff --check`, the staged file list, remote visibility and worktree/branch
configuration. Runtime checks and build commands will be documented when the
first runtime is adopted.
