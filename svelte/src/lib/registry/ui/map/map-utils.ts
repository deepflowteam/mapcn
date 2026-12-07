// Framework-free helpers shared by the map components. Mirrors the non-React
// parts of upstream `src/registry/map.tsx`; keep them in step.

import type * as MapLibreGL from "maplibre-gl";

export type MapLibreModule = typeof MapLibreGL;

let maplibrePromise: Promise<MapLibreModule> | null = null;

export function loadMapLibre() {
	maplibrePromise ??= import("maplibre-gl")
		.then((lib) => {
			if (!lib.getWorkerUrl()) {
				lib.setWorkerUrl(
					`https://unpkg.com/maplibre-gl@${lib.getVersion()}/dist/maplibre-gl-worker.mjs`
				);
			}
			return lib;
		})
		.catch((error) => {
			maplibrePromise = null;
			throw error;
		});
	return maplibrePromise;
}

if (typeof window !== "undefined") loadMapLibre().catch(() => {});

export const defaultStyles = {
	dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
	light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
};

// A tile-less, dependency-free style with a transparent background. Use it for
// data visualizations (choropleths, world arcs, dot maps) where you draw your
// own layers and don't need a street basemap. The easiest way to opt in is the
// `blank` prop:
//   <Map blank>...</Map>
// The transparent background lets the themed container show through.
export const blankMapStyle: MapLibreGL.StyleSpecification = {
	version: 8,
	sources: {},
	layers: [
		{
			id: "background",
			type: "background",
			paint: { "background-color": "rgba(0, 0, 0, 0)" },
		},
	],
};

// On a globe the background only covers the sphere, so a neutral tint gives it
// a visible edge in both themes.
export const blankGlobeStyle: MapLibreGL.StyleSpecification = {
	...blankMapStyle,
	projection: { type: "globe" },
	layers: [
		{
			id: "background",
			type: "background",
			paint: { "background-color": "rgba(128, 128, 128, 0.12)" },
		},
	],
};

export function mergeHoverPaint<T extends Record<string, unknown>>(
	paint: T,
	hoverPaint: T | undefined
): T {
	if (!hoverPaint) return paint;
	const merged: Record<string, unknown> = { ...paint };
	for (const [key, hoverValue] of Object.entries(hoverPaint)) {
		if (hoverValue === undefined) continue;
		const baseValue = merged[key];
		merged[key] =
			baseValue === undefined
				? hoverValue
				: ["case", ["boolean", ["feature-state", "hover"], false], hoverValue, baseValue];
	}
	return merged as T;
}

export type Theme = "light" | "dark";

// Check the document for an explicit theme (works with mode-watcher, etc.).
// Covers a `dark`/`light` class, a `data-theme` attribute and an inline
// `color-scheme`.
export function getDocumentTheme(): Theme | null {
	if (typeof document === "undefined") return null;
	const root = document.documentElement;
	if (root.classList.contains("dark")) return "dark";
	if (root.classList.contains("light")) return "light";
	const dataTheme = root.dataset.theme;
	if (dataTheme === "dark" || dataTheme === "light") return dataTheme;
	// Svelte port: mode-watcher, shadcn-svelte's theme switcher, adds `dark` but
	// no `light` class by default. It always sets `color-scheme`, though.
	const colorScheme = root.style.colorScheme;
	if (colorScheme === "dark" || colorScheme === "light") return colorScheme;
	return null;
}

// Get system preference
export function getSystemTheme(): Theme {
	if (typeof window === "undefined") return "light";
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Map viewport state */
export type MapViewport = {
	/** Center coordinates [longitude, latitude] */
	center: [number, number];
	/** Zoom level */
	zoom: number;
	/** Bearing (rotation) in degrees */
	bearing: number;
	/** Pitch (tilt) in degrees */
	pitch: number;
};

export type MapStyleOption = string | MapLibreGL.StyleSpecification;

/** The MapLibre map instance `<Map bind:map>` exposes. */
export type MapRef = MapLibreGL.Map;

export function getViewport(map: MapLibreGL.Map): MapViewport {
	const center = map.getCenter();
	return {
		center: [center.lng, center.lat],
		zoom: map.getZoom(),
		bearing: map.getBearing(),
		pitch: map.getPitch(),
	};
}

/**
 * `beforeId`, but only when that layer is actually in the style. MapLibre's
 * `addLayer` fires an error and returns *without adding the layer* when
 * `before` is missing, which would silently drop the layer — easy to hit with
 * a `beforeId` that exists in one basemap but not another.
 */
export function resolveBeforeId(map: MapLibreGL.Map, beforeId: string | undefined) {
	return beforeId && map.getLayer(beforeId) ? beforeId : undefined;
}

let idCounter = 0;

/** Counterpart of React's `useId` for source and layer ids. */
export function createId() {
	idCounter += 1;
	return `mapcn-${idCounter}`;
}
