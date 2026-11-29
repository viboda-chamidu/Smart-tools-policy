import { useState } from "react";
import { motion } from "motion/react";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  onDownloadClick: () => void;
  onOpenBrowser: () => void;
}

export function Navbar({ onDownloadClick, onOpenBrowser }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="sticky top-0 z-40 w-full glass-surface border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display-vice text-2xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2A85]"
        >
          Smart Tools
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--text-secondary)]"
        >
          <a
            href="#tools"
            className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text-primary)] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-gradient-to-r after:from-[#00B4D8] after:via-[#FF2A85] after:to-[#FF9E00] after:transition-all after:duration-200 hover:after:w-full"
          >
            Utilities
          </a>
          <a
            href="#downloader"
            className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text-primary)] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-gradient-to-r after:from-[#00B4D8] after:via-[#FF2A85] after:to-[#FF9E00] after:transition-all after:duration-200 hover:after:w-full"
          >
            Media Studio
          </a>
          <button
            type="button"
            onClick={onOpenBrowser}
            className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text-primary)] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-gradient-to-r after:from-[#00B4D8] after:via-[#FF2A85] after:to-[#FF9E00] after:transition-all after:duration-200 hover:after:w-full cursor-pointer"
          >
            AI Browser
          </button>
          <a
            href="#releases"
            className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--text-primary)] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-gradient-to-r after:from-[#00B4D8] after:via-[#FF2A85] after:to-[#FF9E00] after:transition-all after:duration-200 hover:after:w-full"
          >
            Releases
          </a>
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu trigger on small viewports) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onDownloadClick}
            className="vice-gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2A85]"
          >
            App Coming Soon
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4 flex flex-col gap-3"
        >
          <a
            href="#tools"
            onClick={() => setMobileOpen(false)}
            className="py-2 text-base font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Utilities
          </a>
          <a
            href="#downloader"
            onClick={() => setMobileOpen(false)}
            className="py-2 text-base font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Media Studio
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenBrowser();
            }}
            className="py-2 text-left text-base font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            AI Browser
          </button>
          <a
            href="#releases"
            onClick={() => setMobileOpen(false)}
            className="py-2 text-base font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Releases
          </a>
        </nav>
      )}
    </motion.header>
  );
}
