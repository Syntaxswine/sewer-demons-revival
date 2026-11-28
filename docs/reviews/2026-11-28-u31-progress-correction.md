# Phone browser driver: active-path progress

Accepted UI test-tool commits are `c181c1b2446309c661e45b1bf8f67f5bec625e93`
and correction `d69a6303508b6aa0c476107742cea413787e352b`. Their Architect
integration commits are `893df4a0e7c5d15622fcc085e612157160592165` and
`2a1872bc41ffcb03a501eaf7b90b20f1da3a75e6`.

The original real 390x844 QA run passed walking 6/6 and forward traversal 5/5,
but reverse traversal reported two passes and one failure, with cleanup passing.
The failed assertion multiplied active-path distance change by authored direction.
That historical result remains preserved in Coder's C5.2 evidence; it is not
rewritten as a pass.

Independent inspection of the exact public core archive
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`
confirms that reverse traversal reverses the selected path, initializes distance
at zero and increases it along that path. The unchanged host exposes that value.
The [shared contract](../contracts/hellmouth-walk-v1.md) now states this explicitly
at `03d6e813b750808500543fd9ae7ecbed9c6cea7e`; no schema or save identity changes.

The corrected driver requires increasing finite distance while retaining route
identity and signed direction. Every traversal hold uses the same predicate.
Cancellation, lost-capture, Story pause, quiet inspection and cleanup retain
their existing checks and bounds. The module is inert until a labelled QA action
invokes it with the actual mounted DOM and read capability.

Six focused regressions independently pass from fixed Git files against the
accepted C4 installed-producer bridge. Its 36 adjacent advance/snapshot pairs
cover both flights and both directions; negative cases reject stalled/decreasing
distance, changed identities and malformed data. This uses retained actual
producer evidence; it does not replay a replacement simulation.

After integration, Architect source checks and all 266 regular tests pass.
The change is a test driver and documentation, with no production UI, host,
geometry, engine or public-preview update. The corrected real-browser rerun
remains pending the fixed QA tooling. Synthetic DOM input continues to have a
separate scope from trusted physical touch, native capture and phone performance.
No preview, browser or helper was started or retained by this correction review.
