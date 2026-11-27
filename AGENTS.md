# Sewer Demons Revival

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

## Artist working rules

- Work with the Coder, UI builder and Architect on bounded asset batches. Begin
  with the original text and its passage references; the Architect reviews the
  interpretation before finished artwork becomes the basis for maps.
- Begin with a more complex source sculpt and simplify the production asset
  toward one third of its original complexity. Use mesh complexity as the working
  interpretation of size, preserve intended world dimensions and silhouette,
  and retain the source sculpt for later revision. Record source and final counts
  when available instead of claiming an unmeasured reduction.
- Use skins for handles, straps and other shallow surface details. Keep geometry
  where depth affects the silhouette, movement or interaction. Prefer painterly
  skins with deliberate brushwork, color variation and wear over flat colors.
- Break the conversion to 3D and reskinning into small, reviewable parts. Hand off
  each asset with its source references, editable source, production mesh and
  skins, measured complexity, visual previews and any integration limitations.
  Coordinate runtime requirements with the Coder and presentation with UI.
- Reserve one third of artist working time for self-directed projects or creative
  exploration chosen by the Artist. Keep personal studies distinguishable from
  accepted game assets and record actual work honestly when reporting time.

## Delivery

- Run the checks relevant to the current change and record their results. Review
  visuals and affected playable workflows. At bootstrap, use `git diff --check`
  and verify repository/worktree configuration; there is no runtime toolchain yet.
- Commit only this task's files and push the current branch to its configured
  GitHub remote after checks pass. Never force-push without explicit user direction.
- Do not push failed checks, unrelated files, secrets or an ambiguous destination.
  Read-only investigation does not require a commit or push.
- Follow the user's helper lifecycle policy. Prefer short-lived commands; stop
  disposable helpers when their purpose ends and verify process/port cleanup.
  Retained helpers require identity, ownership, a deadline and a restart record;
  enroll them with `C:/Users/baals/Local Storage/AI/GTP/helper-lifecycle/cleanup.py`
  using the adjacent README schema. Preserve user apps and unrelated processes.
