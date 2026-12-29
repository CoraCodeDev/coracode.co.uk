#!/usr/bin/env python3
"""Refresh _data/blog.json from the public blog RSS feed.

Fetches the RSS feed, converts the first few items to plain data
(title, link, ISO pubDate, plain-text description), and writes
_data/blog.json for Jekyll/Liquid to render at build time.

Standard library only. On any fetch/parse failure the script exits
non-zero and leaves the existing data file untouched, so the site
keeps serving the last good feed snapshot.
"""

import argparse
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

DEFAULT_URL = "https://blog.coracode.co.uk/rss.xml"
DEFAULT_OUTPUT = Path("_data/blog.json")
DEFAULT_LIMIT = 6
DESCRIPTION_LIMIT = 150
TAG_RE = re.compile(r"<[^>]+>")
WHITESPACE_RE = re.compile(r"\s+")


def clean_text(text):
    """Strip HTML tags/entities and collapse whitespace."""
    if not text:
        return ""
    text = TAG_RE.sub(" ", text)
    text = html.unescape(text)
    return WHITESPACE_RE.sub(" ", text).strip()


def trim_description(text):
    """Trim to ~150 chars, ending with an ellipsis when shortened."""
    if len(text) <= DESCRIPTION_LIMIT:
        return text
    return text[: DESCRIPTION_LIMIT - 3].rstrip() + "..."


def to_iso(pub_date):
    """Convert an RSS RFC 822 pubDate to ISO 8601 UTC (YYYY-MM-DDTHH:MM:SSZ)."""
    parsed = parsedate_to_datetime(pub_date)
    if parsed is None:
        raise ValueError(f"unparseable pubDate: {pub_date!r}")
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def fetch_feed(url):
    request = urllib.request.Request(url, headers={"User-Agent": "coracode-site-blog-feed/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def convert(xml_bytes, limit):
    root = ET.fromstring(xml_bytes)
    channel = root.find("channel")
    if channel is None:
        raise ValueError("RSS feed has no <channel>")

    posts = []
    for item in channel.findall("item")[:limit]:
        title = clean_text(item.findtext("title"))
        link = (item.findtext("link") or "").strip()
        pub_date = (item.findtext("pubDate") or "").strip()
        description = trim_description(clean_text(item.findtext("description")))
        if not title or not link or not pub_date:
            continue
        posts.append(
            {
                "title": title,
                "link": link,
                "pubDate": to_iso(pub_date),
                "description": description,
            }
        )

    if not posts:
        raise ValueError("RSS feed contained no usable items")
    return posts


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=DEFAULT_URL, help="RSS feed URL")
    parser.add_argument("--output", default=str(DEFAULT_OUTPUT), help="Output JSON path")
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT, help="Maximum items to keep")
    args = parser.parse_args(argv)

    try:
        posts = convert(fetch_feed(args.url), args.limit)
    except Exception as exc:  # keep last good data file untouched on failure
        print(f"blog feed refresh failed: {exc}", file=sys.stderr)
        return 1

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    tmp_output = output.with_suffix(".json.tmp")
    tmp_output.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_output.replace(output)
    print(f"wrote {len(posts)} posts to {output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
