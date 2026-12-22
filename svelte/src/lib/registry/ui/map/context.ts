import { getContext, setContext } from "svelte";
import type * as MapLibreGL from "maplibre-gl";
import type { MapLibreModule, Theme } from "./map-utils.js";

// Context values are objects with getters, so a component that reads
// `ctx.map` inside `$derived`/`$effect` reacts when it changes.

export type MapContextValue = {
	readonly map: MapLibreGL.Map | null;
	readonly mapLib: MapLibreModule | null;
	readonly isLoaded: boolean;
	readonly isGlobe: boolean;
	readonly resolvedTheme: Theme;
};

const MAP_KEY = Symbol("mapcn.map");

export function setMapContext(value: MapContextValue) {
	return setContext(MAP_KEY, value);
}

/** Access the map from any component inside `<Map>`. */
export function useMap(): MapContextValue {
	const context = getContext<MapContextValue | undefined>(MAP_KEY);
	if (!context) {
		throw new Error("useMap must be used within a Map component");
	}
	return context;
}

export function useMapLib(): MapLibreModule {
	const { mapLib } = useMap();
	if (!mapLib) {
		throw new Error("useMapLib must be used within a Map component");
	}
	return mapLib;
}

export type MarkerContextValue = {
	readonly marker: MapLibreGL.Marker;
	readonly map: MapLibreGL.Map | null;
};

const MARKER_KEY = Symbol("mapcn.marker");

export function setMarkerContext(value: MarkerContextValue) {
	return setContext(MARKER_KEY, value);
}

export function useMarkerContext(): MarkerContextValue {
	const context = getContext<MarkerContextValue | undefined>(MARKER_KEY);
	if (!context) {
		throw new Error("Marker components must be used within MapMarker");
	}
	return context;
}
