import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ExternalLink,
  Globe,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface GroundedSource {
  title: string;
  url: string;
  domain: string;
  snippet?: string;
}

interface SearchResultPayload {
  query: string;
  normalizedUrl: string | null;
  summary: string;
  sources: GroundedSource[];
  searchQueries: string[];
  searchProvider?: string;
  timestamp: string;
}

interface BrowserTab {
  id: string;
  title: string;
  addressInput: string;
  history: string[];
  historyIndex: number;
  loading: boolean;
  error: string;
  result: SearchResultPayload | null;
  viewMode: "grounded" | "google-frame";
}

interface AiWebBrowserProps {
  isFullscreen: boolean;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
}

const BOOKMARKS = [
  { label: "AI Hardware Trends 2026", query: "latest AI hardware releases 2026" },
  { label: "Miami Art Deco", query: "Miami Beach Art Deco architecture history" },
  { label: "4K Video Codecs", query: "AV1 vs HEVC 4K streaming comparison 2026" },
  { label: "WebGPU Benchmarks", query: "WebGPU browser performance 2026" },
];

function createInitialTab(id: string, title = "Start Page"): BrowserTab {
  return {
    id,
    title,
    addressInput: "",
    history: [],
    historyIndex: -1,
    loading: false,
    error: "",
    result: null,
    viewMode: "grounded",
  };
}

function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
}

function buildGoogleEmbedUrl(query: string): string {
  return `https://www.google.com/search?igu=1&q=${encodeURIComponent(query.trim())}`;
}

export function AiWebBrowser({
  isFullscreen,
  onOpenFullscreen,
  onCloseFullscreen,
}: AiWebBrowserProps) {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    createInitialTab("tab-1", "Google Search"),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseFullscreen();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen, onCloseFullscreen]);

  const updateTab = (tabId: string, updater: (prev: BrowserTab) => BrowserTab) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? updater(t) : t)));
  };

  const executeSearch = async (
    tabId: string,
    rawQuery: string,
    pushHistory = true
  ) => {
    const query = rawQuery.trim();
    if (!query) return;

    updateTab(tabId, (prev) => {
      const nextHistory = pushHistory
        ? [...prev.history.slice(0, prev.historyIndex + 1), query]
        : prev.history;
      const nextIndex = pushHistory ? nextHistory.length - 1 : prev.historyIndex;

      return {
        ...prev,
        title: query.length > 22 ? `${query.slice(0, 22)}...` : query,
        addressInput: query,
        history: nextHistory,
        historyIndex: nextIndex,
        loading: true,
        error: "",
      };
    });

    try {
      const response = await fetch("/api/browser/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Live Google search failed.");
      }

      updateTab(tabId, (prev) => ({
        ...prev,
        loading: false,
        result: data as SearchResultPayload,
      }));
    } catch (err: unknown) {
      updateTab(tabId, (prev) => ({
        ...prev,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to complete live Google Search request.",
      }));
    }
  };

  const handleAddTab = () => {
    const nextId = `tab-${Date.now()}`;
    setTabs((prev) => [...prev, createInitialTab(nextId, "Google Search")]);
    setActiveTabId(nextId);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length === 1) {
      const reset = createInitialTab("tab-1", "Google Search");
      setTabs([reset]);
      setActiveTabId("tab-1");
      return;
    }
    const idx = tabs.findIndex((t) => t.id === tabId);
    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);
    if (activeTabId === tabId) {
      const fallback = remaining[Math.max(0, idx - 1)];
      setActiveTabId(fallback.id);
    }
  };

  const canStepBackInTab =
    activeTab.historyIndex > 0 || Boolean(activeTab.result);
  const canGoBack = canStepBackInTab || isFullscreen;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;

  const handleBack = () => {
    if (activeTab.historyIndex > 0) {
      const targetIdx = activeTab.historyIndex - 1;
      const targetQuery = activeTab.history[targetIdx];
      updateTab(activeTab.id, (prev) => ({ ...prev, historyIndex: targetIdx }));
      executeSearch(activeTab.id, targetQuery, false);
      return;
    }
    if (activeTab.historyIndex === 0 || activeTab.result) {
      updateTab(activeTab.id, (prev) => ({
        ...prev,
        title: "Google Search",
        addressInput: "",
        historyIndex: -1,
        result: null,
        error: "",
      }));
      return;
    }
    if (isFullscreen) {
      onCloseFullscreen();
    }
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const targetIdx = activeTab.historyIndex + 1;
    const targetQuery = activeTab.history[targetIdx];
    updateTab(activeTab.id, (prev) => ({ ...prev, historyIndex: targetIdx }));
    executeSearch(activeTab.id, targetQuery, false);
  };

  const handleReload = () => {
    const current = activeTab.history[activeTab.historyIndex] || activeTab.addressInput;
    if (current.trim()) {
      executeSearch(activeTab.id, current, false);
    }
  };

  const summaryLines = (activeTab.result?.summary || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const activeQuery = activeTab.result?.query || activeTab.addressInput.trim();

  const browserWindow = (
    <div
      className={
        isFullscreen
          ? "flex h-full w-full flex-col overflow-hidden bg-[var(--bg-surface)]"
          : "vice-gradient-border mt-10 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
      }
    >
      {/* Tab Bar */}
      <div
        className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 pt-2.5 pb-0"
        style={{ backgroundColor: "var(--bg-browser-bar)" }}
      >
        <div className="flex items-center gap-2 overflow-x-auto">
          {isFullscreen && (
            <button
              type="button"
              onClick={onCloseFullscreen}
              aria-label="Back to main app"
              className="mb-1 inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                className={`group flex items-center gap-2 rounded-t-xl border-x border-t px-3.5 py-2 text-xs font-medium transition-colors shrink-0 max-w-[200px] ${
                  isActive
                    ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    : "border-transparent bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)]/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className="flex items-center gap-2 truncate cursor-pointer"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span className="truncate">{tab.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCloseTab(tab.id)}
                  aria-label={`Close ${tab.title}`}
                  className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddTab}
            aria-label="Open new browser tab"
            className="mb-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-1.5 flex items-center gap-2 shrink-0">
          {isFullscreen && (
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
          )}
          {isFullscreen ? (
            <button
              type="button"
              onClick={onCloseFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Exit Fullscreen
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Fullscreen
            </button>
          )}
        </div>
      </div>

      {/* Navigation & Google.com Omnibox Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBack}
            disabled={!canGoBack}
            aria-label="Back"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={!canGoForward}
            aria-label="Forward"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReload}
            disabled={activeTab.loading}
            aria-label="Reload page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
          >
            <RotateCw
              className={`h-4 w-4 ${activeTab.loading ? "animate-spin text-[#0284C7]" : ""}`}
            />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeSearch(activeTab.id, activeTab.addressInput, true);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={activeTab.addressInput}
              onChange={(e) =>
                updateTab(activeTab.id, (prev) => ({
                  ...prev,
                  addressInput: e.target.value,
                }))
              }
              placeholder="Search the web or enter a topic..."
              aria-label="Web Search bar"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] py-2.5 pl-10 pr-28 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#7C3AED] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
              google.com
            </span>
          </div>

          <button
            type="submit"
            disabled={activeTab.loading}
            className="vice-gradient-btn rounded-xl px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {activeTab.loading ? "Searching..." : "Search Web"}
          </button>
        </form>
      </div>

      {/* Quick Bookmarks & View Switch Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)]">
            <Bookmark className="h-3.5 w-3.5" />
            Bookmarks:
          </span>
          {BOOKMARKS.map((bm) => (
            <button
              key={bm.label}
              type="button"
              onClick={() => executeSearch(activeTab.id, bm.query, true)}
              className="rounded-lg px-2.5 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {bm.label}
            </button>
          ))}
        </div>

        {activeQuery && (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() =>
                  updateTab(activeTab.id, (prev) => ({
                    ...prev,
                    viewMode: "grounded",
                  }))
                }
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  activeTab.viewMode === "grounded"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                AI + Web Results
              </button>
              <button
                type="button"
                onClick={() =>
                  updateTab(activeTab.id, (prev) => ({
                    ...prev,
                    viewMode: "google-frame",
                  }))
                }
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  activeTab.viewMode === "google-frame"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Google.com Web
              </button>
            </div>

            <a
              href={buildGoogleSearchUrl(activeQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:border-[#0284C7]/50"
            >
              Open on Google.com
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>

      {/* Browser Viewport */}
      <div
        className={`bg-[var(--bg-surface-elevated)] p-6 sm:p-8 ${
          isFullscreen ? "flex-1 overflow-y-auto" : "min-h-[380px]"
        }`}
      >
        <div className={isFullscreen ? "mx-auto max-w-[1200px]" : ""}>
          {activeTab.loading && (
            <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#FF2A85]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Searching the live web...
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Fetching live search results and synthesizing key findings
                </p>
              </div>
            </div>
          )}

          {!activeTab.loading && activeTab.error && (
            <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              <p className="font-semibold">Search could not be completed</p>
              <p className="text-xs opacity-90">{activeTab.error}</p>
              {activeQuery && (
                <a
                  href={buildGoogleSearchUrl(activeQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-xs"
                >
                  Search directly on Google.com
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {!activeTab.loading &&
            !activeTab.error &&
            activeTab.viewMode === "google-frame" &&
            activeQuery && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                  <span>
                    Showing embedded Google.com view for{" "}
                    <strong className="text-[var(--text-primary)]">
                      {activeQuery}
                    </strong>
                    . If blocked by browser privacy headers, open directly on Google.com.
                  </span>
                  <a
                    href={buildGoogleSearchUrl(activeQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                  >
                    Open Google.com
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <iframe
                  title={`Web Search for ${activeQuery}`}
                  src={buildGoogleEmbedUrl(activeQuery)}
                  className="h-[520px] w-full rounded-2xl border border-[var(--border-subtle)] bg-white"
                />
              </div>
            )}

          {!activeTab.loading &&
            !activeTab.error &&
            activeTab.viewMode === "grounded" &&
            !activeTab.result && (
              <div className="mx-auto max-w-2xl py-8 text-center space-y-6">
                <div className="space-y-2">
                  <h3 className="font-display-vice text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                    AI Web Search Browser
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Live web search with AI overviews and verified source links. Type any
                    query above—or pick a quick bookmark below.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-left">
                  {BOOKMARKS.map((bm) => (
                    <button
                      key={bm.label}
                      type="button"
                      onClick={() => executeSearch(activeTab.id, bm.query, true)}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-all duration-150 hover:border-[#0284C7]/50 hover:shadow-sm cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {bm.label}
                      </p>
                      <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
                        google.com/search?q={bm.query}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

          {!activeTab.loading &&
            !activeTab.error &&
            activeTab.viewMode === "grounded" &&
            activeTab.result && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Search AI Overview Card */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <span className="text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
                        {activeTab.result.searchProvider || "AI Web Search"} Overview
                      </span>
                      <a
                        href={buildGoogleSearchUrl(activeTab.result.query)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                      >
                        google.com/search
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {summaryLines.map((line, i) => {
                        const clean = line.replace(/^[-*•]\s*/, "");
                        const isBullet = /^[-*•]\s+/.test(line);
                        if (isBullet) {
                          return (
                            <div key={i} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" />
                              <p>{clean}</p>
                            </div>
                          );
                        }
                        return (
                          <p
                            key={i}
                            className="text-[var(--text-primary)] font-medium"
                          >
                            {clean}
                          </p>
                        );
                      })}
                    </div>

                    {activeTab.result.searchQueries.length > 0 && (
                      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                        <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                          Related Searches
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {activeTab.result.searchQueries.slice(0, 4).map((sq) => (
                            <button
                              key={sq}
                              type="button"
                              onClick={() => executeSearch(activeTab.id, sq, true)}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer"
                            >
                              {sq}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Web Results */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
                      Web Results ({activeTab.result.sources.length})
                    </h4>
                  </div>

                  {activeTab.result.sources.length > 0 ? (
                    <div className="space-y-2.5">
                      {activeTab.result.sources.map((src, idx) => (
                        <a
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-all duration-150 hover:border-[#0284C7]/60 hover:shadow-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
                              {src.domain}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[#BE185D] dark:group-hover:text-[#F472B6]">
                              {src.title}
                            </p>
                            {src.snippet && (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {src.snippet}
                              </p>
                            )}
                          </div>
                          <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
                      No external citation links were returned for this query.
                    </div>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <section id="browser" className="mx-auto max-w-[1200px] px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-semibold text-[#7C3AED] dark:text-[#C084FC]">
              03. Integrated AI Web Browser
            </p>
            <h2 className="font-display-vice text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl text-balance">
              Live Web Search grounded in real sources
            </h2>
            <p className="text-base text-[var(--text-secondary)]">
              Search the live web inside multi-tab glass chrome with AI summaries, result
              snippets, and fullscreen browsing.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenFullscreen}
            className="vice-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
            Launch Fullscreen Browser
          </button>
        </motion.div>

        {!isFullscreen && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            {browserWindow}
          </motion.div>
        )}
      </section>

      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            key="fullscreen-browser-overlay"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen AI Web Browser"
            className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]"
          >
            {browserWindow}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
