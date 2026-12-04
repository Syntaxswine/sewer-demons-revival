# Original-code and dependency record

The modules in this directory are original Sewer Demons Revival task work for
selected mesh seam repair. No third-party geometry implementation was copied.
The runtime uses JavaScript/Node built-ins only. Independent development tests
use Python's standard-library Fraction arithmetic. Existing project/asset
notices remain in force. No new license, publication or engine intake is selected
by this implementation; those decisions remain separately owned.

The geometric routines do not import the Node data/hash adapter, a renderer,
Nautilus, Three, DOM or a worker. Reuse must retain this scope and the tool's
explicit limitations; repairing a visual mesh supplies no collision or game
permission.
