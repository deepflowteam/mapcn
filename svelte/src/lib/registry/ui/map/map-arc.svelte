<script lang="ts" module>
	import type { MapArcDatum, MapArcEvent, MapArcLineLayout, MapArcLinePaint } from "./arc-utils.js";

	export type MapArcProps<T extends MapArcDatum = MapArcDatum> = {
		/** Array of arcs to render. Each arc must have a unique `id`. */
		data: T[];
		/** Optional unique identifier prefix for the arc source/layers. Auto-generated if not provided. */
		id?: string;
		/**
		 * How far each arc bows away from a straight line. `0` renders straight
		 * lines; higher values bend further. Negative values bend to the opposite
		 * side. Arcs are computed as a quadratic Bézier in lng/lat space; the
		 * destination longitude is unwrapped relative to the origin so that arcs
		 * cross the antimeridian via the shorter great-circle direction. (default: 0.2)
		 */
		curvature?: number;
		/** Number of samples used to render each curve. Higher = smoother. (default: 64) */
		samples?: number;
		/**
		 * MapLibre paint properties for the arc layer. Merged on top of sensible
		 * defaults (`line-color: #4285F4`, `line-width: 2`, `line-opacity: 0.85`).
		 * Any value can be a MapLibre expression for per-feature styling, every
		 * field on each arc datum (besides `from`/`to`) is exposed via `["get", ...]`.
		 */
		paint?: MapArcLinePaint;
		/** MapLibre layout properties for the arc layer. Defaults to rounded joins/caps. */
		layout?: MapArcLineLayout;
		/**
		 * Paint properties applied to the arc currently under the cursor. Each key
		 * is merged into `paint` as a `case` expression keyed on per-feature hover
		 * state, so only the hovered arc changes appearance.
		 */
		hoverPaint?: MapArcLinePaint;
		/** Callback when an arc is clicked. */
		onClick?: (e: MapArcEvent<T>) => void;
		/**
		 * Callback fired when the hovered arc changes. Receives the cursor's
		 * lng/lat at the moment of entry, and `null` when the cursor leaves the
		 * last hovered arc.
		 */
		onHover?: (e: MapArcEvent<T> | null) => void;
		/** Whether arcs respond to mouse events (default: true). */
		interactive?: boolean;
		/** Optional MapLibre layer id to insert the arc layers before (z-order control). */
		beforeId?: string;
	};
</script>

<script lang="ts" generics="T extends MapArcDatum = MapArcDatum">
	import type * as MapLibreGL from "maplibre-gl";
	import type * as GeoJSON from "geojson";
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { createId, mergeHoverPaint } from "./map-utils.js";
	import {
		ARC_HIT_MIN_WIDTH,
		ARC_HIT_PADDING,
		DEFAULT_ARC_CURVATURE,
		DEFAULT_ARC_LAYOUT,
		DEFAULT_ARC_PAINT,
		DEFAULT_ARC_SAMPLES,
		buildArcCoordinates,
	} from "./arc-utils.js";

	let {
		data,
		id: propId,
		curvature = DEFAULT_ARC_CURVATURE,
		samples = DEFAULT_ARC_SAMPLES,
		paint,
		layout,
		hoverPaint,
		onClick,
		onHover,
		interactive = true,
		beforeId,
	}: MapArcProps<T> = $props();

	const mapContext = useMap();
	const autoId = createId();
	const id = $derived(propId ?? autoId);
	const sourceId = $derived(`arc-source-${id}`);
	const layerId = $derived(`arc-layer-${id}`);
	const hitLayerId = $derived(`arc-hit-layer-${id}`);

	// Inline `paint`/`layout` objects get a new identity on every render; key
	// them by value so the sync effect only re-runs on real changes.
	const paintKey = $derived(JSON.stringify(paint) ?? "");
	const hoverPaintKey = $derived(JSON.stringify(hoverPaint) ?? "");
	const layoutKey = $derived(JSON.stringify(layout) ?? "");

	const mergedPaint = $derived.by(() => {
		void paintKey;
		void hoverPaintKey;
		return untrack(() => mergeHoverPaint({ ...DEFAULT_ARC_PAINT, ...paint }, hoverPaint));
	});
	const mergedLayout = $derived.by(() => {
		void layoutKey;
		return untrack(() => ({ ...DEFAULT_ARC_LAYOUT, ...layout }));
	});

	const hitWidth = $derived.by(() => {
		void paintKey;
		const w = untrack(() => paint?.["line-width"]) ?? DEFAULT_ARC_PAINT["line-width"];
		const base = typeof w === "number" ? w : ARC_HIT_MIN_WIDTH;
		return Math.max(base + ARC_HIT_PADDING, ARC_HIT_MIN_WIDTH);
	});

	const geoJSON = $derived<GeoJSON.FeatureCollection<GeoJSON.LineString>>({
		type: "FeatureCollection",
		features: data.map((arc) => {
			const { from, to, ...properties } = arc;
			return {
				type: "Feature",
				properties,
				geometry: {
					type: "LineString",
					coordinates: buildArcCoordinates(from, to, curvature, samples),
				},
			};
		}),
	});

	// Add source and layers on mount.
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

		// Only `isLoaded` and `map` are dependencies; the rest is read as-is.
		const { source, layer, hitLayer } = untrack(() => {
			map.addSource(sourceId, {
				type: "geojson",
				data: geoJSON,
				promoteId: "id",
			});

			map.addLayer(
				{
					id: hitLayerId,
					type: "line",
					source: sourceId,
					layout: DEFAULT_ARC_LAYOUT,
					paint: {
						"line-color": "rgba(0, 0, 0, 0)",
						"line-width": hitWidth,
						"line-opacity": 1,
					},
				},
				beforeId
			);

			map.addLayer(
				{
					id: layerId,
					type: "line",
					source: sourceId,
					layout: mergedLayout,
					paint: mergedPaint,
				},
				beforeId
			);

			return { source: sourceId, layer: layerId, hitLayer: hitLayerId };
		});

		return () => {
			try {
				if (map.getLayer(layer)) map.removeLayer(layer);
				if (map.getLayer(hitLayer)) map.removeLayer(hitLayer);
				if (map.getSource(source)) map.removeSource(source);
			} catch {
				// ignore
			}
		};
	});

	// Sync features when data / curvature / samples change.
	$effect(() => {
		const map = mapContext.map;
		const nextData = geoJSON;
		const id = sourceId;
		if (!mapContext.isLoaded || !map) return;
		const source = map.getSource(id) as MapLibreGL.GeoJSONSource | undefined;
		source?.setData(nextData);
	});

	// Sync paint/layout when they change.
	$effect(() => {
		const map = mapContext.map;
		const layer = layerId;
		const hitLayer = hitLayerId;
		const nextPaint = mergedPaint;
		const nextLayout = mergedLayout;
		const nextHitWidth = hitWidth;
		if (!mapContext.isLoaded || !map || !map.getLayer(layer)) return;
		for (const [key, value] of Object.entries(nextPaint)) {
			map.setPaintProperty(layer, key as keyof MapArcLinePaint, value as never);
		}
		for (const [key, value] of Object.entries(nextLayout)) {
			map.setLayoutProperty(layer, key as keyof MapArcLineLayout, value as never);
		}
		if (map.getLayer(hitLayer)) {
			map.setPaintProperty(hitLayer, "line-width", nextHitWidth);
		}
	});

	// Interaction handlers
	$effect(() => {
		const map = mapContext.map;
		const source = sourceId;
		const hitLayer = hitLayerId;
		if (!mapContext.isLoaded || !map || !interactive) return;

		let hoveredId: string | number | null = null;

		const setHover = (next: string | number | null) => {
			if (next === hoveredId) return;
			const sourceExists = !!map.getSource(source);
			if (hoveredId != null && sourceExists) {
				map.setFeatureState({ source, id: hoveredId }, { hover: false });
			}
			hoveredId = next;
			if (next != null && sourceExists) {
				map.setFeatureState({ source, id: next }, { hover: true });
			}
		};

		const findArc = (featureId: string | number | undefined) =>
			featureId == null ? undefined : data.find((arc) => String(arc.id) === String(featureId));

		const handleMouseMove = (e: MapLibreGL.MapLayerMouseEvent) => {
			const featureId = e.features?.[0]?.id as string | number | undefined;
			if (featureId == null || featureId === hoveredId) return;

			setHover(featureId);
			map.getCanvas().style.cursor = "pointer";

			const arc = findArc(featureId);
			if (arc) {
				onHover?.({
					arc: arc as T,
					longitude: e.lngLat.lng,
					latitude: e.lngLat.lat,
					originalEvent: e,
				});
			}
		};

		const handleMouseLeave = () => {
			setHover(null);
			map.getCanvas().style.cursor = "";
			onHover?.(null);
		};

		const handleClick = (e: MapLibreGL.MapLayerMouseEvent) => {
			const arc = findArc(e.features?.[0]?.id as string | number | undefined);
			if (!arc) return;
			onClick?.({
				arc: arc as T,
				longitude: e.lngLat.lng,
				latitude: e.lngLat.lat,
				originalEvent: e,
			});
		};

		map.on("mousemove", hitLayer, handleMouseMove);
		map.on("mouseleave", hitLayer, handleMouseLeave);
		map.on("click", hitLayer, handleClick);

		return () => {
			map.off("mousemove", hitLayer, handleMouseMove);
			map.off("mouseleave", hitLayer, handleMouseLeave);
			map.off("click", hitLayer, handleClick);
			setHover(null);
			map.getCanvas().style.cursor = "";
		};
	});
</script>
