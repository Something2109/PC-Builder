export const THEME_STORAGE_KEY = "pc-builder:theme";

/**
 * Runs before the first paint, so a dark page never flashes light:
 * the saved choice first, then the system preference.
 */
export const themeScript = `(function () {
  var theme;
  try { theme = localStorage.getItem("${THEME_STORAGE_KEY}"); } catch (e) {}
  var dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
})();`;

/** The same as the script, for the pages which React draws from nothing, as the not found one. */
export function applyTheme() {
  let theme: string | null = null;
  try {
    theme = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {}
  const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
}
