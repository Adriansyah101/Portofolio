import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./index.css";
import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";

/**
 * Web fonts used across the site, self-hosted and preloaded by index.html, so
 * they usually arrive before the scripts. The first render waits (at most
 * FONT_WAIT_MS) until they have loaded, so text is laid out once with its
 * final metrics and the late `font-display: swap` never shifts the layout.
 * Repeat visits read the fonts from cache and render immediately; on a very
 * slow connection the site renders with the system fallback fonts.
 */
const FONTS = ['400 16px "Inter Variable"', '600 16px "Inter Variable"', '400 16px "JetBrains Mono Variable"'];
const FONT_WAIT_MS = 800;

/**
 * Links shared while the site used hash routing (`/#/projects`) open the same
 * page at its clean URL (`/projects`) before the router reads the address.
 */
if (window.location.hash.startsWith("#/")) {
  window.history.replaceState(null, "", window.location.hash.slice(1) || "/");
}

const fontsLoaded = () => {
  if (!document.fonts?.load) return Promise.resolve();
  const timeout = new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS));
  const load = Promise.all(FONTS.map((spec) => document.fonts.load(spec))).catch(() => {});
  return Promise.race([load, timeout]);
};

fontsLoaded().then(() => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <ThemeProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </ThemeProvider>
    </StrictMode>,
  );
});
