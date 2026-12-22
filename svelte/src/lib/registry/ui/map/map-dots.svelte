<script lang="ts" module>
	import type * as GeoJSON from "geojson";
	import type * as MapLibreGL from "maplibre-gl";

	export type MapDotsPaint = NonNullable<MapLibreGL.FillLayerSpecification["paint"]>;

	export type MapDotsProps<P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties> = {
		/** Polygon features to fill with dots, e.g. world countries. Each dot keeps its feature's properties. */
		data: GeoJSON.FeatureCollection<GeoJSON.Geometry, P>;
		/** Optional unique identifier prefix for the source/layer. Auto-generated if not provided. */
		id?: string;
		/** Distance between dots in degrees, above 0. Lower is denser. (default: 3) */
		spacing?: number;
		/** Dot diameter relative to the spacing, from 0 to 1. (default: 0.6) */
		size?: number;
		/** MapLibre fill paint, merged on top of a theme-aware neutral `fill-color`. */
		paint?: MapDotsPaint;
		/** Optional MapLibre layer id to insert the dots before (z-order control). */
		beforeId?: string;
	};

	const DOT_COLORS = {
		flat: { light: "#b5b5b5", dark: "#363636" },
		globe: { light: "#b5b5b5", dark: "#4a4a4a" },
	};
</script>

<!--
@component
Fills polygons with evenly spaced dots. Follows the parent `<Map>`: a flat
grid by default, or a sphere when its `projection` prop is a globe.
-->
<script lang="ts" generics="P extends GeoJSON.GeoJsonProperties">
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { buildDots } from "./dots-utils.js";
	import { createId } from "./map-utils.js";

	let { data, id: propId, spacing = 3, size = 0.6, paint, beforeId }: MapDotsProps<P> = $props();

	const mapContext = useMap();
	const autoId = createId();
	const id = $derived(propId ?? autoId);
	const sourceId = $derived(`dots-source-${id}`);
	const layerId = $derived(`dots-layer-${id}`);

	// Snapshotted because MapLibre posts the data to a worker, which can't clone
	// a `$state` proxy.
	const sourceData = $derived($state.snapshot(data) as MapDotsProps<P>["data"]);
	const dots = $derived(buildDots(sourceData, spacing, size, mapContext.isGlobe));

	const mergedPaint = $derived<MapDotsPaint>({
		"fill-color": DOT_COLORS[mapContext.isGlobe ? "globe" : "flat"][mapContext.resolvedTheme],
		...($state.snapshot(paint) as MapDotsPaint | undefined),
	});

	// Add source and layer on mount.
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

		return untrack(() => {
			const currentSourceId = sourceId;
			const currentLayerId = layerId;

			// Simplifying would turn small dots into diamonds.
			map.addSource(currentSourceId, { type: "geojson", data: dots, tolerance: 0 });
			map.addLayer(
				{ id: currentLayerId, type: "fill", source: currentSourceId, paint: mergedPaint },
				beforeId
			);

			return () => {
				try {
					if (map.getLayer(currentLayerId)) map.removeLayer(currentLayerId);
					if (map.getSource(currentSourceId)) map.removeSource(currentSourceId);
				} catch {
					// style may be mid-reload
				}
			};
		});
	});

	// Sync dots when data, spacing, size or projection changes.
	$effect(() => {
		const map = mapContext.map;
		const currentDots = dots;
		const currentSourceId = sourceId;
		if (!mapContext.isLoaded || !map) return;
		const source = map.getSource(currentSourceId) as MapLibreGL.GeoJSONSource | undefined;
		source?.setData(currentDots);
	});

	// Sync paint when it changes.
	$effect(() => {
		const map = mapContext.map;
		const currentLayerId = layerId;
		const currentPaint = mergedPaint;
		if (!mapContext.isLoaded || !map || !map.getLayer(currentLayerId)) return;
		for (const [key, value] of Object.entries(currentPaint)) {
			map.setPaintProperty(currentLayerId, key as keyof MapDotsPaint, value as never);
		}
	});
</script>
