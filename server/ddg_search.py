#!/usr/bin/env python3
"""
DuckDuckGo Python web search helper using ddgs / duckduckgo-search.
Outputs structured JSON results for the Node.js /api/browser/search endpoint.
"""

import json
import sys
from urllib.parse import urlparse

try:
    from ddgs import DDGS
except ImportError:
    from duckduckgo_search import DDGS


def extract_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or url
        return host.removeprefix("www.")
    except Exception:
        return url


def run_search(query: str, max_results: int = 8) -> dict:
    # Try native DuckDuckGo first, then resilient fallback engines supported by ddgs
    backends = ["duckduckgo", "yahoo", "bing", "yandex", "auto"]
    last_error = "No search results found."

    for backend in backends:
        try:
            raw_items = DDGS().text(query, max_results=max_results, backend=backend)
            if not raw_items:
                continue

            results = []
            seen_urls = set()
            for item in raw_items:
                url = (item.get("href") or item.get("link") or "").strip()
                title = (item.get("title") or "").strip()
                snippet = (item.get("body") or item.get("snippet") or "").strip()
                if not url or url in seen_urls:
                    continue
                seen_urls.add(url)
                results.append(
                    {
                        "title": title or extract_domain(url),
                        "url": url,
                        "domain": extract_domain(url),
                        "snippet": snippet,
                    }
                )

            if results:
                return {
                    "engine": "duckduckgo-search",
                    "backendUsed": backend,
                    "results": results,
                }
        except Exception as exc:
            last_error = str(exc) or last_error
            continue

    return {
        "engine": "duckduckgo-search",
        "backendUsed": None,
        "results": [],
        "error": last_error,
    }


def main() -> None:
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        print(json.dumps({"error": "Search query is required."}))
        sys.exit(1)

    query = sys.argv[1].strip()
    max_results = 8
    if len(sys.argv) >= 3:
        try:
            max_results = max(1, min(15, int(sys.argv[2])))
        except ValueError:
            max_results = 8

    payload = run_search(query, max_results)
    print(json.dumps(payload, ensure_ascii=False))


if __name__ == "__main__":
    main()
