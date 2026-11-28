#!/usr/bin/env python3
"""
DuckDuckGo Python web search helper using ddgs / duckduckgo-search,
with automatic local .pydeps discovery and stdlib fallback.
Outputs structured JSON results for the Node.js /api/browser/search endpoint.
"""

import json
import os
import re
import sys
import urllib.parse
import urllib.request
from html import unescape
from urllib.parse import urlparse

_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_LOCAL_PYDEPS = os.path.join(_PROJECT_ROOT, ".pydeps")
if os.path.isdir(_LOCAL_PYDEPS) and _LOCAL_PYDEPS not in sys.path:
    sys.path.insert(0, _LOCAL_PYDEPS)

DDGS = None
try:
    from ddgs import DDGS as _DDGS
    DDGS = _DDGS
except ImportError:
    try:
        from duckduckgo_search import DDGS as _DDGS
        DDGS = _DDGS
    except ImportError:
        DDGS = None


def extract_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or url
        return host.removeprefix("www.")
    except Exception:
        return url


def _stdlib_web_fallback(query: str, max_results: int = 8) -> list[dict]:
    """Fallback search using standard library if ddgs/duckduckgo-search is unavailable."""
    results: list[dict] = []
    seen_urls: set[str] = set()

    # 1. Try Bing RSS feed (reliable XML output via urllib)
    try:
        rss_url = f"https://www.bing.com/search?q={urllib.parse.quote(query)}&format=rss"
        req = urllib.request.Request(
            rss_url,
            headers={
                "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36"
            },
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            xml = resp.read().decode("utf-8", "ignore")
        items = re.findall(r"<item>(.*?)</item>", xml, re.S)
        for item_xml in items:
            t_m = re.search(r"<title>(.*?)</title>", item_xml, re.S)
            l_m = re.search(r"<link>(.*?)</link>", item_xml, re.S)
            d_m = re.search(r"<description>(.*?)</description>", item_xml, re.S)
            url = unescape((l_m.group(1) if l_m else "").strip())
            title = unescape(re.sub(r"<[^>]+>", "", t_m.group(1) if t_m else "")).strip()
            snippet = unescape(re.sub(r"<[^>]+>", "", d_m.group(1) if d_m else "")).strip()
            if url and url.startswith("http") and url not in seen_urls:
                seen_urls.add(url)
                results.append(
                    {
                        "title": title or extract_domain(url),
                        "url": url,
                        "domain": extract_domain(url),
                        "snippet": snippet,
                    }
                )
            if len(results) >= max_results:
                return results
    except Exception:
        pass

    # 2. Try Wikipedia Opensearch API
    try:
        wiki_url = (
            "https://en.wikipedia.org/w/api.php?action=opensearch"
            f"&search={urllib.parse.quote(query)}&limit={max_results}&namespace=0&format=json"
        )
        req = urllib.request.Request(
            wiki_url, headers={"User-Agent": "SmartToolsSearch/1.0"}
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            payload = json.loads(resp.read().decode("utf-8", "ignore"))
        if isinstance(payload, list) and len(payload) >= 4:
            titles, descs, links = payload[1], payload[2], payload[3]
            for idx, url in enumerate(links):
                if url and url not in seen_urls:
                    seen_urls.add(url)
                    results.append(
                        {
                            "title": titles[idx] if idx < len(titles) else extract_domain(url),
                            "url": url,
                            "domain": extract_domain(url),
                            "snippet": descs[idx] if idx < len(descs) else "",
                        }
                    )
                if len(results) >= max_results:
                    break
    except Exception:
        pass

    return results


def run_search(query: str, max_results: int = 8) -> dict:
    # Try native DuckDuckGo first, then resilient fallback engines supported by ddgs
    backends = ["duckduckgo", "yahoo", "bing", "yandex", "auto"]
    last_error = "No search results found."

    if DDGS is not None:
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

    fallback_results = _stdlib_web_fallback(query, max_results)
    if fallback_results:
        return {
            "engine": "duckduckgo-search",
            "backendUsed": "fallback-web",
            "results": fallback_results,
        }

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
