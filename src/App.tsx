import { useState } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { Navbar } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { SmartToolsShowcase } from "./components/SmartToolsShowcase";
import { ToolModal, type ToolId } from "./components/ToolModal";
import { YtDlpDownloader } from "./components/YtDlpDownloader";
import { AiWebBrowser } from "./components/AiWebBrowser";
import { Footer } from "./components/Footer";

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);

  const scrollToReleases = () => {
    const el = document.getElementById("releases");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <Navbar
          onDownloadClick={scrollToReleases}
          onOpenBrowser={() => setBrowserFullscreen(true)}
        />

        <main>
          <HeroSection
            onDownloadClick={scrollToReleases}
            onQuickLaunchTool={(id) => setActiveTool(id as ToolId)}
            onOpenBrowser={() => setBrowserFullscreen(true)}
          />

          <SmartToolsShowcase onSelectTool={setActiveTool} />

          <YtDlpDownloader />

          <AiWebBrowser
            isFullscreen={browserFullscreen}
            onOpenFullscreen={() => setBrowserFullscreen(true)}
            onCloseFullscreen={() => setBrowserFullscreen(false)}
          />
        </main>

        <Footer onOpenBrowser={() => setBrowserFullscreen(true)} />

        <ToolModal toolId={activeTool} onClose={() => setActiveTool(null)} />
      </div>
    </ThemeProvider>
  );
}
