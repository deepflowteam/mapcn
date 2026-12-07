import { getDocumentTheme, getSystemTheme, type Theme } from "./map-utils.js";

/**
 * The theme the map should use: `getThemeProp()` when set, otherwise the
 * document theme (a `dark`/`light` class or `data-theme`), otherwise the system
 * preference. Call it during component initialisation.
 */
export function useResolvedTheme(getThemeProp: () => Theme | undefined) {
	let detectedTheme = $state<Theme>(getDocumentTheme() ?? getSystemTheme());

	$effect(() => {
		if (getThemeProp()) return; // Skip detection if theme is provided via prop

		// Watch for document theme changes (e.g., mode-watcher toggling the class,
		// the data-theme attribute or color-scheme).
		const observer = new MutationObserver(() => {
			const docTheme = getDocumentTheme();
			if (docTheme) {
				detectedTheme = docTheme;
			}
		});
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["class", "data-theme", "style"],
		});

		// Also watch for system preference changes
		const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
		const handleSystemChange = (e: MediaQueryListEvent) => {
			// Only use system preference if no document class is set
			if (!getDocumentTheme()) {
				detectedTheme = e.matches ? "dark" : "light";
			}
		};
		mediaQuery.addEventListener("change", handleSystemChange);

		return () => {
			observer.disconnect();
			mediaQuery.removeEventListener("change", handleSystemChange);
		};
	});

	return {
		get current(): Theme {
			return getThemeProp() ?? detectedTheme;
		},
	};
}
