# Sewer Demons Revival

A revival of **Sewer Demons**, built on selected Nautilus Engine components.
The title is provisional. This repository begins a new project; the earlier
Twine game and 2D tactics adaptation remain independent source references.

Each new game will generate a complete campaign with a fresh overmap for all
nine levels. Source-linked places, routes and eligible encounters will be
arranged under declared story and progression constraints. The original layer
identities, meaningful landmarks and consequences remain the content foundation.
See the [nine-level migration brief](docs/projects/nine-level-migration.md).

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

The [Nautilus primer is received](docs/nautilus-primer.md), and the first migration
projects are assigned to the existing Coder, Artist and UI builders. The Coder
owns source/domain migration and constrained nine-level generation; Artist owns
the source-linked modular location atlas and first Hellmouth kit; UI owns the
headless overmap discovery/navigation projection and future interface design.

Initial behavioral test batches run in Node, without an art or renderer
dependency. They cover source/gates, real domain effects, commands/saves,
generation and an installed public engine consumer. Accepted artwork then
informs local physical maps; visual/input/playable review follows the relevant
headless gates. See the [shared overmap boundary](docs/contracts/run-overmap-v1.md).

These are dispatched projects, not completed runtime adoption. The Architect
branch currently contains coordination and source-reference documentation.
Camera, combat conversion, final cast and release platforms remain open.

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
