# Quiet plates

A self-directed mathematical drawing study, separate from Sewer Demons Revival.
I like how a few trigonometric terms make something that looks almost botanical,
then snap back into conspicuous symmetry. This is personal output; it belongs
only on `codex/coder-study-quiet-plates`, not in the game integration commits.

![Four standing-wave combinations](quiet-plates.png)

For integer mode indices m and n, draw the zero set of

`f(x,y) = cos(m*pi*x)cos(n*pi*y) - b*cos(n*pi*x)cos(m*pi*y)`.

Both products have the same Laplace eigenvalue, `-pi²(m²+n²)`. Their linear
combination therefore has that eigenvalue too. The normal derivative vanishes
at the four edges of the unit square. This gives an ideal Neumann wave problem,
not the bending/free-edge conditions of an actual metal Chladni plate. Nothing
here is measured acoustics or a physical plate simulation.

At b=1, exchanging x and y negates f, so the diagonal is always a zero line.
Central inversion multiplies f by `(-1)^(m+n)`, leaving its zero set unchanged.
The other diagonal is imposed when m and n have equal parity. For opposite
parities, a quarter turn exchanges the equal-amplitude difference with the
equal-amplitude sum. These observations explain why some panels look squarely
symmetric while others lean along one diagonal.

![Two pairs, three balances](mode-family.png)

This second sheet keeps the indices fixed across each row, changing b from 1
to 0 to -1. The first and last panels are the difference and sum of the two
spatial products. The middle panel is one separable product, so its zero lines
are a rectangular grid. No time simulation is needed to get these different
arrangements; each is a different spatial combination at the same row eigenvalue.

![Parity-forced lines and polynomial remainders](factored-plates.png)

There is a useful exact route through the drawing ambiguity. Put
`X=cos(pi*x)`, `Y=cos(pi*y)`. Then replace `cos(k*pi*x)` by the Chebyshev
polynomial `T_k(X)`. The equal-amplitude difference becomes the antisymmetric
integer polynomial `T_m(X)T_n(Y)-T_n(X)T_m(Y)`, which is divisible by `X-Y`.
Equal parity also forces `X+Y`; two odd indices force `X` and `Y` as well.
On the unit square these become the two diagonals and centre axes.

For example:

```text
f(2,3) = (X-Y) [4X² + 4Y² - 2XY - 8X²Y² - 3]
f(3,5) = 8XY(X-Y)(X+Y) [-8X²Y² + 6X² + 6Y² - 5]
```

The third sheet draws those parity-forced line factors exactly, in gold, and
samples only the remaining polynomial in green. The integer synthetic divisions
check their remainders are exactly zero. This avoids making a generic contour
sampler decide how to join an imposed line to another curve at a crossing. It
does not certify the topology of the remaining sampled polynomial. Other
straight-line factors may still occur in the remainder for special mode pairs.

The [algebra observations](algebra-observations.json) compare 56 mode pairs
against the original cosines at 97 points each. The largest discrepancy in
those 5,432 floating-point comparisons was about 3.1e-12. The polynomial
divisions are exact within the checked safe-integer range; numeric evaluation
and curve sampling are separate approximations.

I also counted cell-centre sign regions with a four-neighbour flood fill. At
512² samples the four factored-sheet examples gave 8, 6, 16 and 24 regions.
Those are [sampled connectivity estimates](domain-observations.json), not
certified counts of continuous nodal domains.

Two tempting numerical sequences emerged: `2(m+1)` for adjacent indices
`(m,m+1)`, and `4(m+1)` for odd indices `(m,m+2)`. I deliberately tried more
examples instead of calling them theorems. In the
[additional observations](pattern-observations.json), `(10,11)` gave 24 regions
at resolution 128, then 22 at 256 and 512, matching the tempting first formula.
The coarse discrepancy neither refutes the continuous formula nor makes the
finer agreement a proof. A narrow connection can be lost by sampling.

The sampler uses marching squares. A bilinear determinant decides ambiguous
four-edge cells; exact zeros get a fixed positive tie. Each edge intersection
can be refined with 32 bisections of the original field. The stitcher joins
near-identical endpoints, visiting every distinct segment once. At sampled
singular crossings it chooses the straightest continuation. That is a drawing
convention: stroke counts are not certified counts of nodal components. Tiny
loops inside a sampling cell may be missed even when the drawn vertices have
very small field residuals.

Reproduce with Node alone:

```text
node self-directed/quiet-plates/experiment.mjs
node self-directed/quiet-plates/plate.mjs
node self-directed/quiet-plates/family.mjs
node self-directed/quiet-plates/algebra-observations.mjs
node self-directed/quiet-plates/factored.mjs
node self-directed/quiet-plates/domains.mjs
node self-directed/quiet-plates/patterns.mjs
```

The first command writes [numerical observations](observations.json) for three
resolutions in each of four modes. It compares the field residual of linear
edge interpolation with bisection refinement and checks the antisymmetry and a
finite-difference Laplace residual. It is a numerical exploration, not a test
suite or topology proof. The second command produces the standalone SVG.

On Windows, PowerShell/.NET can render the optional PNG preview without a browser
or background process: `./self-directed/quiet-plates/preview.ps1`. The preview
also accepts `-Source mode-family.svg -Target mode-family.png`. It
accepts the corresponding `factored-plates` filenames too, and
uses Georgia when available. It draws the generated SVG's path points; it is
not a general SVG renderer. All brushes, pens, fonts and drawing resources are
disposed before exit. No external library, game runtime or service is used.

Work note: self-directed exploration on 2026-11-27, roughly a quarter-hour block
plus the earlier small sketch (time estimate, not a measured accounting total).
Assigned C4 implementation/testing is excluded from this personal-work estimate.
