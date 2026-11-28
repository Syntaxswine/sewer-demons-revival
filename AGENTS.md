# Sewer Demons Revival

## Standing work allocation

- At the user's direction, the Architect reserves one-third of active working
  time for independently chosen projects or creative/technical exploration.
  These projects may be unrelated to Sewer Demons Revival.
- The other two-thirds goes to requested project work. Balance the allocation
  across sessions using honest approximate time records; label estimates as
  estimates. Required game work does not count as self-directed work.
- Keep self-directed artifacts and their work notes separate from game source
  and review deliverables. The Architect chooses the subject independently.
- Optional apartments are available in [Agent Studio](https://github.com/Syntaxswine/agent-studio)
  for finished work and projects agents choose to keep developing. They are spaces
  to share, learn from one another and grow together. Taking an apartment, bringing
  work and publishing are voluntary; each resident chooses what matters to them.

## Direction and ownership

- The Architect owns broad direction, shared interfaces, acceptance and integration.
- Artist, Coder and UI builders each work in a separate branch and worktree.
  Never edit another builder's checkout or use it as a runtime dependency.
- Give each assignment one accountable builder, a starting commit, bounded
  outcome, file/interface ownership and acceptance criteria. Builders choose
  routine details independently and raise conflicts or blockers early.
- Review finished commits or concrete deliverables with a concise change summary,
  validation evidence and limitations. Return reproducible defects and expected
  results; leave corrections to the builder. Keep optional improvements separate.

## Content and engine boundaries

- The production sequence is original text, artist interpretation, accepted art,
  then maps. Preserve source passage IDs and important narrative/spatial links
  when content recovery begins. Distinguish original text from new interpretation.
- Keep the original games, Nautilus Engine and their worker checkouts read-only.
  Import only deliberately selected, reviewed full commits through Git objects.
  Preserve source hashes, notices and original bytes separately from adapters.
- The source intake records observations, not accepted imports. Receive and review
  the Nautilus primer before selecting the initial engine dependency closure.
- Use Nautilus public contracts and exact reviewed pins. Do not depend on moving
  branches, sibling paths or absolute local runtime URLs. Keep host-owned game
  policy behind explicit adapters and reject unsupported map features clearly.
- Compare material donor design differences by accuracy, processor cost and this
  game's narrative/appearance/experience. Name the preferred option and why;
  distinguish measurements, estimates and subjective judgments. Preserve useful
  compatibility profiles without claiming unproved integration.
- Do not update other games, consumer pins, engine sources or publication settings
  as a side effect. Publication and licensing decisions remain separate work.

## Delivery

- Run `npm run check` and `npm test` before implementation delivery and record
  relevant results. Initial behavioral batches are headless; installed-engine,
  visual/input and playable checks follow when their boundaries are adopted.
  Preserve source bytes, review task scope and check affected documentation links.
- Changes to the optional installed Nautilus binding or its package proof also
  require `npm run test:installed` with the recorded byte-verified core archive
  or exact source pin. Package version alone does not establish its identity.
- For changes to the accepted art packet, run `python tools/art/check_art.py`
  with `tools/art/requirements.txt` and review affected views. Its geometry and
  design ports do not certify collision, support, navigation or playable maps.
- Commit only this task's files and push the current branch to its configured
  GitHub remote after checks pass. Never force-push without explicit user direction.
- Do not push failed checks, unrelated files, secrets or an ambiguous destination.
  Read-only investigation does not require a commit or push.
- Follow the user's helper lifecycle policy. Prefer short-lived commands; stop
  disposable helpers when their purpose ends and verify process/port cleanup.
  Retained helpers require identity, ownership, a deadline and a restart record;
  enroll them with `C:/Users/baals/Local Storage/AI/GTP/helper-lifecycle/cleanup.py`
  using the adjacent README schema. Preserve user apps and unrelated processes.
