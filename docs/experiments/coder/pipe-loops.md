# Pipe loops

Self-directed coding study, started 2026-11-26. This is a paper design for a
small reproducible labyrinth generator. It is not a selected game layout or an
adopted Nautilus adapter.

## First sketch

I want to explore how a handful of extra passages changes a maze from a tree
into a place with routes worth choosing. Start with a connected rectangular
candidate graph, retain a spanning tree, then add a chosen number of distinct
unused edges. For a connected undirected graph, the independent cycle count is
`E - V + 1`. A six-room tree has five passages and no cycles; adding two unused
passages gives seven passages and two independent cycles.

A tiny 3-by-2 fixture can use tree edges `A-B, B-C, A-D, D-E, E-F` and add
`B-E, C-F`. All rooms stay reachable. This verifies only the abstract graph;
passage width, collision, height and authored narrative connections need their
own checks before a graph becomes a playable map.

For a future executable sketch:

1. Give rooms stable IDs and enumerate candidate edges in canonical order.
2. Shuffle candidates with an explicit saved seed and algorithm version.
3. Use a disjoint-set forest to select a spanning tree.
4. Retain the remaining candidates in deterministic order; add up to the
   requested number, refusing impossible requests clearly.
5. Export seed, version, inputs and selected edges. Check reachability, duplicate
   edges, cycle count and repeatability of the complete output.

With a bounded-degree grid, storage is linear in the room count. A shuffled
Kruskal pass costs near-linear disjoint-set work after edge enumeration; this is
an algorithmic estimate, not a measured performance result. A uniformly sampled
spanning tree would be a separate design choice if distribution bias matters.

## Engine observation

Read-only inspection of Nautilus at observed commit
`caec1b812c2895adae002eefcc4b9b86b904f581` found an existing seeded,
bounded connected-block solver. The public map-core entry routes through
`roof-generator.js`, then `prefab-generator.js`, with `generator.js` providing
the inherited no-roof solver. It checks matching connections and seams and
validates the assembled map. The legacy layout is 10 by 10 sectors of 24 by 24
cells, with a search bound of 20,000 solver entries.

That source observation is useful evidence for future reuse, not a dependency
selection, import or proof that arbitrary narrative graphs fit that format.
The next self-directed step is a tiny standalone executable of the graph recipe.
Any game-facing proposal first needs the Architect's accepted scope and the
Nautilus primer. No donor files or running services were created by this study.

## Standalone executable

The self-directed block on 2026-11-26 turned the paper recipe into
`tools/migration/experiments/pipe-loops.mjs`, with no campaign/content/engine
imports. A shuffled Kruskal pass builds the tree; distinct spare edges add an
exact requested number of independent cycles. The request rejects if the grid
cannot supply it. The random spanning-tree distribution is not claimed uniform.

`node tools/migration/experiments/pipe-loops-probe.mjs` independently checks 96
size/seed/loop cases for reachability, Manhattan adjacency, duplicate edges,
exact cycle count and replay. The adjacent SVG is an original code-generated
diagram: green is the tree, ochre marks its eight extra passages. This is a
separate toy and illustration, outside the runtime package and accepted game
content. It does not adopt a procedural map policy or physical sewer layout.

[View the diagram](pipe-loops.svg).
