<script lang="ts" module>
	import type * as GeoJSON from "geojson";
	import type * as MapLibreGL from "maplibre-gl";
	import type { Theme } from "./map-utils.js";

	export type MapGeoJSONData<P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties> =
		| GeoJSON.FeatureCollection<GeoJSON.Geometry, P>
		| GeoJSON.Feature<GeoJSON.Geometry, P>
		| GeoJSON.Geometry
		| string;

	export type MapFillPaint = NonNullable<MapLibreGL.FillLayerSpecification["paint"]>;
	export type MapLinePaint = NonNullable<MapLibreGL.LineLayerSpecification["paint"]>;

	/** A rendered feature with strongly-typed `properties`. */
	export type MapGeoJSONFeature<P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties> =
		Omit<MapLibreGL.MapGeoJSONFeature, "properties"> & { properties: P };

	/** Event payload passed to MapGeoJSON interaction callbacks. */
	export type MapGeoJSONEvent<P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties> = {
		/** The feature under the cursor, with its typed GeoJSON properties. */
		feature: MapGeoJSONFeature<P>;
		/** Longitude of the cursor at the time of the event. */
		longitude: number;
		/** Latitude of the cursor at the time of the event. */
		latitude: number;
		/** The underlying MapLibre mouse event for advanced use cases. */
		originalEvent: MapLibreGL.MapLayerMouseEvent;
	};

	export type MapGeoJSONProps<P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties> = {
		/** GeoJSON data (FeatureCollection, Feature, Geometry) or a URL to fetch it from. */
		data: MapGeoJSONData<P>;
		/** Optional unique identifier prefix for the source/layers. Auto-generated if not provided. */
		id?: string;
		/**
		 * Feature property to promote to the feature `id`. Required for hover
		 * feature-state (`fillHoverPaint`) and stable `onHover`/`onClick` payloads.
		 */
		promoteId?: string;
		/**
		 * Paint for the polygon fill layer. Merged on top of a theme-aware monochrome
		 * surface tone (`fill-color`). Pass `false` to omit the fill layer entirely
		 * (e.g. outlines only).
		 */
		fillPaint?: MapFillPaint | false;
		/**
		 * Paint for the outline layer. Merged on top of a hairline default
		 * (`line-color` = a near-surface neutral, `line-width` = 0.5) for thin
		 * separators. Override `line-color` if your container differs, or pass
		 * `false` to omit the layer.
		 */
		linePaint?: MapLinePaint | false;
		/**
		 * Paint merged onto the fill layer for the feature under the cursor, applied
		 * as a `case` expression keyed on hover feature-state. Requires `promoteId`
		 * and `interactive`.
		 */
		fillHoverPaint?: MapFillPaint;
		/** Callback when a feature is clicked. */
		onClick?: (e: MapGeoJSONEvent<P>) => void;
		/** Callback fired when the hovered feature changes; `null` when the cursor leaves. */
		onHover?: (e: MapGeoJSONEvent<P> | null) => void;
		/** Whether features respond to mouse events (default: false). */
		interactive?: boolean;
		/** Optional MapLibre layer id to insert the layers before (z-order control). */
		beforeId?: string;
	};

	// Monochrome defaults: a neutral-gray fill (hex of the grayscale chart tokens)
	// with a fixed near-surface line for thin separators. Colors are hardcoded (not
	// theme tokens), tuned for a typical light/dark surface. Override via
	// `fillPaint` / `linePaint`.
	const GEOJSON_DEFAULT_COLORS = {
		light: { fill: "#d4d4d4", line: "#ffffff" },
		dark: { fill: "#404040", line: "#171717" },
	} satisfies Record<Theme, { fill: string; line: string }>;
</script>

<!--
@component
Renders arbitrary GeoJSON as fill + outline layers on the map. Composes like
`MapRoute` / `MapArc` — drop it inside `<Map>` (typically with `blank`) for
choropleths and region/data maps. For full control over expressions and
multiple layers, manage layers directly via `useMap()` instead.
-->

<script lang="ts" generics="P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties">
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { createId, mergeHoverPaint } from "./map-utils.js";

	let {
		data,
		id: propId,
		promoteId,
		fillPaint,
		linePaint,
		fillHoverPaint,
		onClick,
		onHover,
		interactive = false,
		beforeId,
	}: MapGeoJSONProps<P> = $props();

	const mapContext = useMap();
	const autoId = createId();
	const id = $derived(propId ?? autoId);
	const sourceId = $derived(`geojson-source-${id}`);
	const fillLayerId = $derived(`geojson-fill-${id}`);
	const lineLayerId = $derived(`geojson-line-${id}`);

	const defaults = $derived(GEOJSON_DEFAULT_COLORS[mapContext.resolvedTheme]);

	const showFill = $derived(fillPaint !== false);
	const showLine = $derived(linePaint !== false);

	// Keyed on content so equal inline objects don't re-sync the source or
	// paint, and snapshotted because MapLibre posts the data to a worker, which
	// can't clone a `$state` proxy. A URL string passes through for MapLibre to
	// fetch.
	const dataKey = $derived(typeof data === "string" ? data : JSON.stringify(data));
	const sourceData = $derived.by(() => {
		void dataKey;
		return untrack(() => $state.snapshot(data)) as MapGeoJSONData<P>;
	});
	const fillPaintKey = $derived(JSON.stringify(fillPaint) ?? "");
	const fillHoverPaintKey = $derived(JSON.stringify(fillHoverPaint) ?? "");
	const linePaintKey = $derived(JSON.stringify(linePaint) ?? "");

	const mergedFillPaint = $derived.by(() => {
		void fillPaintKey;
		void fillHoverPaintKey;
		const [fill, hover] = untrack(() => [
			$state.snapshot(fillPaint),
			$state.snapshot(fillHoverPaint),
		]) as [MapFillPaint | false | undefined, MapFillPaint | undefined];
		return mergeHoverPaint({ "fill-color": defaults.fill, ...(fill || {}) }, hover);
	});
	const mergedLinePaint = $derived.by(() => {
		void linePaintKey;
		const line = untrack(() => $state.snapshot(linePaint)) as MapLinePaint | false | undefined;
		return {
			"line-color": defaults.line,
			"line-width": 0.5,
			...(line || {}),
		};
	});

	// Add source on mount.
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

		return untrack(() => {
			const currentSourceId = sourceId;
			const currentFillLayerId = fillLayerId;
			const currentLineLayerId = lineLayerId;

			map.addSource(currentSourceId, {
				type: "geojson",
				data: sourceData,
				...(promoteId ? { promoteId } : {}),
			});

			return () => {
				try {
					if (map.getLayer(currentLineLayerId)) map.removeLayer(currentLineLayerId);
					if (map.getLayer(currentFillLayerId)) map.removeLayer(currentFillLayerId);
					if (map.getSource(currentSourceId)) map.removeSource(currentSourceId);
				} catch {
					// style may be mid-reload
				}
			};
		});
	});

	// Sync data when it changes.
	$effect(() => {
		const map = mapContext.map;
		const currentData = sourceData;
		const currentSourceId = sourceId;
		if (!mapContext.isLoaded || !map) return;
		const source = map.getSource(currentSourceId) as MapLibreGL.GeoJSONSource | undefined;
		source?.setData(currentData as never);
	});

	// Sync layers and paint when visibility or styling changes.
	$effect(() => {
		const map = mapContext.map;
		const currentSourceId = sourceId;
		const currentFillLayerId = fillLayerId;
		const currentLineLayerId = lineLayerId;
		const currentShowFill = showFill;
		const currentShowLine = showLine;
		const currentFillPaint = mergedFillPaint;
		const currentLinePaint = mergedLinePaint;
		const currentBeforeId = beforeId;
		if (!mapContext.isLoaded || !map) return;

		const source = map.getSource(currentSourceId);
		if (!source) return;

		if (currentShowFill && !map.getLayer(currentFillLayerId)) {
			map.addLayer(
				{
					id: currentFillLayerId,
					type: "fill",
					source: currentSourceId,
					paint: currentFillPaint,
				},
				currentBeforeId
			);
		} else if (!currentShowFill && map.getLayer(currentFillLayerId)) {
			map.removeLayer(currentFillLayerId);
		}

		if (currentShowLine && !map.getLayer(currentLineLayerId)) {
			map.addLayer(
				{
					id: currentLineLayerId,
					type: "line",
					source: currentSourceId,
					paint: currentLinePaint,
				},
				currentBeforeId
			);
		} else if (!currentShowLine && map.getLayer(currentLineLayerId)) {
			map.removeLayer(currentLineLayerId);
		}

		if (currentShowFill && map.getLayer(currentFillLayerId)) {
			for (const [key, value] of Object.entries(currentFillPaint)) {
				map.setPaintProperty(currentFillLayerId, key as keyof MapFillPaint, value as never);
			}
		}
		if (currentShowLine && map.getLayer(currentLineLayerId)) {
			for (const [key, value] of Object.entries(currentLinePaint)) {
				map.setPaintProperty(currentLineLayerId, key as keyof MapLinePaint, value as never);
			}
		}
	});

	// Interaction handlers (bound to the fill layer).
	$effect(() => {
		const map = mapContext.map;
		const currentFillLayerId = fillLayerId;
		const currentSourceId = sourceId;
		if (!mapContext.isLoaded || !map || !interactive || !showFill) return;

		let hoveredId: string | number | null = null;

		const setHover = (next: string | number | null) => {
			if (next === hoveredId) return;
			const sourceExists = !!map.getSource(currentSourceId);
			if (hoveredId != null && sourceExists) {
				map.setFeatureState({ source: currentSourceId, id: hoveredId }, { hover: false });
			}
			hoveredId = next;
			if (next != null && sourceExists) {
				map.setFeatureState({ source: currentSourceId, id: next }, { hover: true });
			}
		};

		const handleMouseMove = (e: MapLibreGL.MapLayerMouseEvent) => {
			const feature = e.features?.[0];
			if (!feature) return;
			map.getCanvas().style.cursor = "pointer";

			const featureId = feature.id;
			if (featureId === hoveredId) return;
			setHover(featureId ?? null);
			onHover?.({
				feature: feature as unknown as MapGeoJSONFeature<P>,
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat,
				originalEvent: e,
			});
		};

		const handleMouseLeave = () => {
			setHover(null);
			map.getCanvas().style.cursor = "";
			onHover?.(null);
		};

		const handleClick = (e: MapLibreGL.MapLayerMouseEvent) => {
			const feature = e.features?.[0];
			if (!feature) return;
			onClick?.({
				feature: feature as unknown as MapGeoJSONFeature<P>,
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat,
				originalEvent: e,
			});
		};

		map.on("mousemove", currentFillLayerId, handleMouseMove);
		map.on("mouseleave", currentFillLayerId, handleMouseLeave);
		map.on("click", currentFillLayerId, handleClick);

		return () => {
			map.off("mousemove", currentFillLayerId, handleMouseMove);
			map.off("mouseleave", currentFillLayerId, handleMouseLeave);
			map.off("click", currentFillLayerId, handleClick);
			setHover(null);
			map.getCanvas().style.cursor = "";
		};
	});
</script>
