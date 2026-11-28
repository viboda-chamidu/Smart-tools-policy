import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { Navbar } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { SmartToolsShowcase } from "./components/SmartToolsShowcase";
import { ToolModal, type ToolId } from "./components/ToolModal";
import { YtDlpDownloader } from "./components/YtDlpDownloader";
import { AiWebBrowser } from "./components/AiWebBrowser";
import { AuroraCloudBackground } from "./components/AuroraCloudBackground";
import { CommandDeckModal } from "./components/CommandDeckModal";
import { LegalPage, type LegalSection } from "./components/LegalPage";
import { AndroidAppShowcase } from "./components/AndroidAppShowcase";
import { ApkDownloadModal, type ApkStatusInfo } from "./components/ApkDownloadModal";
import { Footer } from "./components/Footer";

function readLegalRouteFromLocation(): LegalSection | null {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (
    path === "/terms" ||
    path === "/tos" ||
    path === "/terms-of-use" ||
    hash === "#terms" ||
    hash === "#tos"
  ) {
    return "terms";
  }
  if (
    path === "/privacy" ||
    path === "/privacy-policy" ||
    path === "/legal" ||
    hash === "#privacy" ||
    hash === "#legal"
  ) {
    return "privacy";
  }
  return null;
}

function readBrowserFullscreenFromLocation(): boolean {
  return (
    window.location.hash.toLowerCase() === "#browser" ||
    Boolean(
      (window.history.state as { aiBrowserFullscreen?: boolean } | null)
        ?.aiBrowserFullscreen
    )
  );
}

function AppShell() {
  const { toggleTheme } = useTheme();
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [browserFullscreen, setBrowserFullscreen] = useState(() =>
    readBrowserFullscreenFromLocation()
  );
  const [commandDeckOpen, setCommandDeckOpen] = useState(false);
  const [legalSection, setLegalSection] = useState<LegalSection | null>(() =>
    readLegalRouteFromLocation()
  );
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [apkLoading, setApkLoading] = useState(false);
  const [apkStatus, setApkStatus] = useState<ApkStatusInfo | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setLegalSection(readLegalRouteFromLocation());
      setBrowserFullscreen(readBrowserFullscreenFromLocation());
    };
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  const openBrowserFullscreen = useCallback(() => {
    setLegalSection(null);
    setBrowserFullscreen(true);
    if (
      window.location.hash.toLowerCase() !== "#browser" &&
      !(window.history.state as { aiBrowserFullscreen?: boolean } | null)
        ?.aiBrowserFullscreen
    ) {
      window.history.pushState(
        { ...(window.history.state || {}), aiBrowserFullscreen: true },
        "",
        "/#browser"
      );
    }
  }, []);

  const closeBrowserFullscreen = useCallback(() => {
    setBrowserFullscreen(false);
    const hasFullscreenHistory =
      window.location.hash.toLowerCase() === "#browser" ||
      Boolean(
        (window.history.state as { aiBrowserFullscreen?: boolean } | null)
          ?.aiBrowserFullscreen
      );
    if (hasFullscreenHistory) {
      window.history.back();
    }
  }, []);

  const openLegal = useCallback((section: LegalSection) => {
    setBrowserFullscreen(false);
    setLegalSection(section);
    const nextPath = section === "terms" ? "/terms" : "/privacy";
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const closeLegal = useCallback(() => {
    setLegalSection(null);
    if (window.location.pathname !== "/" || window.location.hash) {
      window.history.pushState(null, "", "/");
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      if (legalSection) {
        setLegalSection(null);
        window.history.pushState(null, "", `/#${sectionId}`);
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
        }, 50);
        return;
      }
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: "smooth" });
    },
    [legalSection]
  );

  const scrollToReleases = useCallback(() => {
    scrollToSection("android-app");
  }, [scrollToSection]);

  const handleDownloadApk = useCallback(async () => {
    setApkModalOpen(true);
    setApkLoading(true);
    try {
      const res = await fetch("/api/apk/status");
      const data = (await res.json()) as ApkStatusInfo;
      setApkStatus(data);
      if (data.ready) {
        const link = document.createElement("a");
        link.href = "/api/apk/download";
        link.download = data.filename || "SmartTools-v1.0.2-release.apk";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch {
      setApkStatus({
        ready: false,
        mode: "needs_token",
        version: "v1.0.2",
        filename: "SmartTools-v1.0.2-release.apk",
        repo: "viboda-chamidu/Smart-tools-",
        directUrl:
          "https://github.com/viboda-chamidu/Smart-tools-/releases/download/v1.0.2/SmartTools-v1.0.2-release.apk",
        message: "Unable to reach the server APK proxy. You can retry or try the direct GitHub link.",
      });
    } finally {
      setApkLoading(false);
    }
  }, []);

  const handleEscape = useCallback(() => {
    if (apkModalOpen) {
      setApkModalOpen(false);
    } else if (commandDeckOpen) {
      setCommandDeckOpen(false);
    } else if (activeTool) {
      setActiveTool(null);
    } else if (browserFullscreen) {
      closeBrowserFullscreen();
    }
  }, [apkModalOpen, commandDeckOpen, activeTool, browserFullscreen, closeBrowserFullscreen]);

  useKeyboardShortcuts({
    onToggleCommandDeck: () => setCommandDeckOpen((prev) => !prev),
    onEscape: handleEscape,
    onToggleBrowserFullscreen: () =>
      browserFullscreen ? closeBrowserFullscreen() : openBrowserFullscreen(),
    onToggleTheme: toggleTheme,
  });

  return (
    <LayoutGroup>
      <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <AuroraCloudBackground />

      <AnimatePresence mode="wait">
        {legalSection ? (
          <motion.div
            key="legal-view"
            initial={{ opacity: 0, y: 18, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.99 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            <LegalPage
              initialSection={legalSection}
              onBackToApp={closeLegal}
              onNavigateSection={(sec) => {
                const nextPath = sec === "terms" ? "/terms" : "/privacy";
                if (window.location.pathname !== nextPath) {
                  window.history.replaceState(null, "", nextPath);
                }
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="main-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          >
            <Navbar
              onDownloadClick={handleDownloadApk}
              onOpenBrowser={openBrowserFullscreen}
            />

            <main className="relative z-10">
              <HeroSection
                onDownloadClick={handleDownloadApk}
                onQuickLaunchTool={(id) => setActiveTool(id as ToolId)}
                onOpenBrowser={openBrowserFullscreen}
              />

              <AndroidAppShowcase onDownloadApk={handleDownloadApk} />

              <SmartToolsShowcase
                activeToolId={activeTool}
                onSelectTool={setActiveTool}
              />

              <YtDlpDownloader />

              <AiWebBrowser
                isFullscreen={browserFullscreen}
                onOpenFullscreen={openBrowserFullscreen}
                onCloseFullscreen={closeBrowserFullscreen}
              />
            </main>

            <Footer
              onOpenBrowser={openBrowserFullscreen}
              onOpenLegal={openLegal}
              onDownloadApk={handleDownloadApk}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ApkDownloadModal
        open={apkModalOpen}
        loading={apkLoading}
        status={apkStatus}
        onClose={() => setApkModalOpen(false)}
        onRetryDownload={handleDownloadApk}
      />

      <ToolModal toolId={activeTool} onClose={() => setActiveTool(null)} />

      <CommandDeckModal
        open={commandDeckOpen}
        onClose={() => setCommandDeckOpen(false)}
        onLaunchTool={(id) => {
          if (legalSection) closeLegal();
          setActiveTool(id);
        }}
        onOpenBrowser={openBrowserFullscreen}
        onJumpToSection={scrollToSection}
        onOpenLegal={openLegal}
      />
      </div>
    </LayoutGroup>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </MotionConfig>
  );
}
