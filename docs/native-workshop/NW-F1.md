# NW-F1 · exact caller byte spans

The preserved ae8259c4 reader used caller-visible `byteLength`, `buffer` and
`byteOffset`, then sliced that backing buffer. A returned Uint8Array could shadow
those properties so the reader verified a different/truncated span. The two
independent literal controls (8,000,001real bytes claiming47,334 and1real byte
redirecting to47,334) were incorrectly accepted. The original candidate and
independent before-results remain preserved.

The correction captures native ArrayBuffer/TypedArray accessors and measures the
actual supported brand/span. A mismatched or oversized actual span refuses
before allocation/copy/hash. Ordinary ArrayBuffer backing only is supported;
shared-memory races, other view brands and proxies are refused. Native view
construction and TypedArray#set make an owned exact-length copy without source
metadata, iterator, slice, constructor or species access. Hashing checks that
owned copy. True offset views and ordinary Node Buffers remain supported.

The public-API regressions exercise both literal attacks, zero hash calls on
refusal, valid shadow/getter offsets/ArrayBuffers with zero hook reads, rejected
brands/proxies/shared backing, and mutation isolation. Selection, registry ID,
definitions, recipes, resource bytes, save/profile/type schema and compiler
outputs do not change. The browser module byte hash necessarily changes; this
is a guard correction, not a new visual or gameplay authority.

The earlier ZIP-only child remains separate. No actual-browser acceptance is
claimed by these headless cases. The Architect can keep reviewing the ordinary
fixed scene independently and select this correction for the final packet.
