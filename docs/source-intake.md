# Initial source intake

Observed on 2026-11-26. These are reference revisions, not adopted dependencies
or evidence that their contents have been imported or integrated. The engine
team's later review recommendation is recorded separately below.

| Source | Observed full commit | Role |
| --- | --- | --- |
| [Sewer Demons](https://github.com/Syntaxswine/sewer-demons/tree/0f3451fc69956d68219d75f6c40928527c88e0ae) | `0f3451fc69956d68219d75f6c40928527c88e0ae` | Twine/Twee source, location prose and passage relationships |
| [Sewer Demons Tactics](https://github.com/Syntaxswine/sewer-demons-tactics/tree/dc726c5aa657d5505cbaad984aec000ed1d25af0) | `dc726c5aa657d5505cbaad984aec000ed1d25af0` | Earlier 2D adaptation and prior integration lessons |
| [Nautilus Engine](https://github.com/Syntaxswine/nautilus-engine/tree/5d19e6198b25e14ef98caf8dbad04ba739f96506) | `5d19e6198b25e14ef98caf8dbad04ba739f96506` | Engine team's reviewed starting reference; consumer selection pending |

## Local references

- The existing `C:/Users/baals/Local Storage/AI/GTP/sewer-demons` checkout was
  clean at `28c7f77b32d9c896e11aba37736f135d68dfbd61`. Its tracked tree includes
  layer-specific Twee files and map, art and contributor documentation. It differs
  from the observed GitHub default revision; do not assume it is current.
- The separate `C:/Users/baals/Local Storage/AI/GTP/sewage-demons-sprites`
  checkout was clean at `26bb36f712a2baa43eeea5375f358082d9979a72`, on
  `art/sewage-demons-sprites`. This is an existing art lead for later review,
  not an approved asset source or a reason to bypass the new artist brief.
- Nautilus architecture and upstream provenance guidance were read during setup.
  The current Nautilus working branch differs from its GitHub default revision;
  future adoption must select a reviewed commit deliberately.

All source inspection for this checkpoint was read-only. No donor checkout,
source pin, game runtime or engine package was changed. The next content intake
should inventory original passages and existing art, establish provenance and
propose the first complete text-to-art-to-map workflow.

## Received Nautilus primer

Architect, Nautilus Engine supplied an advisory handoff on 2026-11-26. Its
[recorded guidance](nautilus-primer.md) recommends the already observed engine
commit as a reviewed starting reference and a first consumer proof limited to
one source-linked location, passage transition, meaningful interaction and save.
The commit/tree identity, source package metadata and distribution boundary were
checked through immutable Git objects. The handoff's engine test counts remain
upstream-reported evidence; Revival adoption and its own checks are pending.
