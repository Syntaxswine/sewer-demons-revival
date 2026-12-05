# Public error constructor declaration corrected

Accepted Coder commit `dfe5dad26dc6c3933403b88108d9320e6c21e059`, exact child
of the [reviewed repair integration](2026-12-04-mesh-seam-candidate.md)
`eb3ae6e6192b3b8ef4f92f946f4fd6d09cc284bf`.

Nautilus's independent intake review recommended the tool as an optional static
asset authoring candidate and found one P3 declaration mismatch. The runtime
already accepts `new MeshRepairError('SCHEMA', '/request', 'Selection required')`;
the declaration inherited the standard Error constructor and rejected that call
with TS2554. It now declares `constructor(code:string,path?:string,detail?:string)`.

The seven scoped files comprise that declaration, a public runtime regression,
three compiler fixtures, a finite offline compiler proof and a guide note. The
declaration is the only changed packed file. Architect independently compared
both complete 278-file package archives: all other 277 payloads are byte-exact.
Runtime geometry, error implementation, profiles, limits, inputs, saved results,
Artist resources, engine pins, root package configuration and notices are fixed.

## Independent compiler and runtime check

Architect selected the seven exact Git blobs and authenticated the delivered
archives into a detached review copy, without using a worker checkout at runtime.
The official TypeScript 5.9.3 archive is 4,377,468 bytes, SHA256
`10e108c9cf7d5f2879053dff18515fb405abf2ccef63eaaf017d9c571687a1d3`.
The proof also checks its recorded registry SHA512 integrity and SHA1. This
authenticates the pinned archive; it is not a signing-chain claim.

Both installed public-entry replays pass under strict NodeNext/ES2023:

- The original game archive reproduces exactly TS2554, line 2, “Expected 0-2
  arguments, but got 3.”
- The corrected archive accepts one, two, three and defaulted argument calls,
  plus the inspect/plan/apply/restore type flow, without positive diagnostics.
- Twenty actual compiler diagnostics reject missing/wrong arguments and
  readonly metadata/shape mutation. Installed public runtime constructor and
  private captured error metadata controls pass in both archives.

The compiler is development-only in disposable offline consumers: all 132
compiler files are inventoried, with no compiler/SDK added to the game payload.
All seven selected sources remain exact after replay. Both consumers/caches are
absent; finite children exited successfully and opened no ports.

## Preserved gates and limits

The authenticated exact-Git producer records source check and 986 regular tests
passing with zero skips, plus unchanged full/FIRST public package replays.
The original 29 full references and 737,745-byte first C30 packet remain exact.
Architect independently reran the focused installed compiler/runtime checks;
the unchanged whole game, numerical, art and installed-engine suites were not
repeated for this declaration correction. The merged source check and the new
public runtime regression also pass on the Architect checkout.

Both current producer package replays use the same 4,462,451-byte game archive,
SHA256 `bb70a11beaa8157989d910566df0aca715f8bd5e17d5a2e67c6ddee0bfc05e0a`.
The [tool guide](../mesh-repair/README.md) documents the reproducible command.
This is focused public declaration coverage, not an exhaustive type-contract
proof. The prior visual/overlap limitations and separate Nautilus adoption,
editor integration and license decisions remain in force.
