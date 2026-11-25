import { useEffect } from "react";

export interface ShortcutHandlers {
  onToggleCommandDeck: () => void;
  onEscape: () => void;
  onToggleBrowserFullscreen: () => void;
  onToggleTheme: () => void;
}

export function useKeyboardShortcuts({
  onToggleCommandDeck,
  onEscape,
  onToggleBrowserFullscreen,
  onToggleTheme,
}: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;

      // Cmd/Ctrl + K -> Smart Tool Command Deck (works even inside inputs)
      if (mod && key === "k") {
        event.preventDefault();
        onToggleCommandDeck();
        return;
      }

      // Esc -> Close topmost modal or exit fullscreen AI Browser
      if (event.key === "Escape") {
        onEscape();
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTypingTarget =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTypingTarget) return;

      // Cmd/Ctrl + Shift + B -> Toggle Fullscreen AI Browser
      if (mod && event.shiftKey && key === "b") {
        event.preventDefault();
        onToggleBrowserFullscreen();
        return;
      }

      // Alt + T -> Toggle Light / Dark Theme
      if (event.altKey && !mod && key === "t") {
        event.preventDefault();
        onToggleTheme();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    onToggleCommandDeck,
    onEscape,
    onToggleBrowserFullscreen,
    onToggleTheme,
  ]);
}
