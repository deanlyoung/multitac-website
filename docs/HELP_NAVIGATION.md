# Editing Multitac Help navigation

The public contents list in `docs/index.html` also supplies the app’s Help dropdown. Set the visible order and wording there. Use ordinary readable fragments for public links. Links from the app that open Help in a browser use `?topic=<UUID>#<original-anchor>`. The UUID resolves to the current destination, and the fragment supports older copies of the page.

**A Help topic UUID identifies the content for its lifetime.** Generate a random lowercase UUIDv4 once when introducing a genuinely new topic. Never derive it from a heading, position, URL, or body text. Never regenerate, remove, or recycle an existing UUID. This applies to editors, scripts, and AI agents.

- Curated items use `data-help-topic` on links inside `nav.docs-nav`. A topic available by direct link only uses `data-help-topic-target` on its destination.
- For a rename or reorder, edit the visible label and leave the UUID in place. Prefer keeping the readable anchor. If an anchor changes, keep the original anchor in the page and update the contents link to the current anchor.
- If a topic is merged or retired, route its UUID to the closest current topic using a space-separated `data-help-topic-aliases` list on that topic’s link or direct target. Keep old public anchors usable. One UUID may resolve to exactly one destination.
- `docs/help-topic-ids.json` is an append-only record of each UUID and its original anchor. Add new entries. Keep old entries exactly as issued, even if the destination label changes or the UUID becomes an alias.

Run `python3 scripts/check-help-navigation.py` before publishing. Compare against the released ref using `--baseline-ref` and pass `--app-source` with the app’s `Sources/MultitacUI/DocumentationView.swift` when changing an app deep link. Verify both the public and embedded Help routes after deployment. When first introducing UUIDs, make sure the website supports them before releasing app links that depend on them.
