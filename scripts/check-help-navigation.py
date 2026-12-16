#!/usr/bin/env python3
"""Check permanent Help topic IDs and public anchors before publishing."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import uuid


ROOT = Path(__file__).resolve().parents[1]
REGISTRY = "docs/help-topic-ids.json"


class HelpPage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.anchors = Counter()
        self.routes = []
        self.curated = False

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if "id" in data:
            self.anchors[data["id"]] += 1
        if tag == "nav":
            self.curated = "docs-nav" in data.get("class", "").split()
        if self.curated and tag == "a":
            fragment = data.get("href", "")
            assert fragment.startswith("#"), f"Contents link must target this page: {fragment}"
            self.routes.append((data.get("data-help-topic"), fragment[1:]))
            self.routes.extend((alias, fragment[1:]) for alias in data.get("data-help-topic-aliases", "").split())
        elif "data-help-topic-target" in data:
            self.routes.append((data["data-help-topic-target"], data.get("id")))
            self.routes.extend((alias, data.get("id")) for alias in data.get("data-help-topic-aliases", "").split())

    def handle_endtag(self, tag):
        if tag == "nav":
            self.curated = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline-ref", default="HEAD", help="Released Git ref for append-only comparison")
    parser.add_argument("--app-source", type=Path, help="Path to the app's DocumentationView.swift")
    args = parser.parse_args()
    registry = json.loads((ROOT / REGISTRY).read_text())
    prior = subprocess.run(
        ["git", "show", f"{args.baseline_ref}:{REGISTRY}"], cwd=ROOT, capture_output=True, text=True
    )
    if prior.returncode == 0:
        for topic, anchor in json.loads(prior.stdout).items():
            assert registry.get(topic) == anchor, f"Released topic changed or removed: {topic} ({anchor})"
    elif args.baseline_ref != "HEAD":
        parser.error(f"Unable to read registry from requested baseline {args.baseline_ref}")

    page = HelpPage()
    page.feed((ROOT / "docs/index.html").read_text())
    routes = Counter(topic for topic, _ in page.routes)
    assert set(routes) == set(registry), "Topic registry and HTML routes differ"
    for topic, anchor in registry.items():
        assert str(uuid.UUID(topic, version=4)) == topic, f"Expected a lowercase UUIDv4: {topic}"
        assert routes[topic] == 1, f"Topic must have exactly one route: {topic}"
        assert page.anchors[anchor] == 1, f"Original public anchor must remain available: {anchor}"
    for _, target in page.routes:
        assert page.anchors[target] == 1, f"Route must point to one existing anchor: {target}"

    if args.app_source:
        app_topics = set(re.findall(r'permanentID: "([^"]+)"', args.app_source.read_text()))
        assert app_topics <= registry.keys(), f"Missing app topics: {sorted(app_topics - registry.keys())}"
    print(f"Verified {len(registry)} permanent Help topic IDs")


if __name__ == "__main__":
    main()
