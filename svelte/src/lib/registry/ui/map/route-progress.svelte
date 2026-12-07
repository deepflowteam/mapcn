<script lang="ts" module>
	export type RouteProgressProps = {
		/** Line color for the traveled portion. Defaults to the route's color. */
		color?: string;
		/** Line width in pixels. Defaults to the route's width. */
		width?: number;
		/** Line opacity from 0 to 1. Defaults to the route's opacity. */
		opacity?: number;
		/** Dash pattern [dash length, gap length] for dashed lines. */
		dashArray?: [number, number];
	};
</script>

<!--
@component
Draws the traveled portion of the parent `MapRoute` on top of the base line.
Renders nothing until the route has a `progress` value.
-->

<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { resolveBeforeId } from "./map-utils.js";
	import { useMapRoute } from "./route-context.js";

	let { color, width, opacity, dashArray }: RouteProgressProps = $props();

	const mapContext = useMap();
	const route = useMapRoute();

	const sourceId = $derived(`route-progress-source-${route.id}`);
	const layerId = $derived(`route-progress-layer-${route.id}`);

	const resolvedColor = $derived(color ?? route.color);
	const resolvedWidth = $derived(width ?? route.width);
	const resolvedOpacity = $derived(opacity ?? route.opacity);

	// Added only once the parent's layer exists, so this always paints above it.
	$effect(() => {
		const map = mapContext.map;
		if (!route.ready || !map) return;

		return untrack(() => {
			const currentSourceId = sourceId;
			const currentLayerId = layerId;

			map.addSource(currentSourceId, {
				type: "geojson",
				data: {
					type: "Feature",
					properties: {},
					geometry: { type: "LineString", coordinates: [] },
				},
			});

			// Sits directly above the parent line: same `beforeId` boundary, added
			// after it.
			map.addLayer(
				{
					id: currentLayerId,
					type: "line",
					source: currentSourceId,
					layout: { "line-join": "round", "line-cap": "round" },
					paint: {
						"line-color": resolvedColor,
						"line-width": resolvedWidth,
						"line-opacity": resolvedOpacity,
						...(dashArray && { "line-dasharray": dashArray }),
					},
				},
				resolveBeforeId(map, route.beforeId)
			);

			const unregister = route.registerLayer(currentLayerId);

			return () => {
				unregister();
				try {
					if (map.getLayer(currentLayerId)) map.removeLayer(currentLayerId);
					if (map.getSource(currentSourceId)) map.removeSource(currentSourceId);
				} catch {
					// ignore
				}
			};
		});
	});

	$effect(() => {
		const map = mapContext.map;
		const traveled = route.traveled;
		const currentSourceId = sourceId;
		if (!route.ready || !map) return;

		const source = map.getSource(currentSourceId) as MapLibreGL.GeoJSONSource;
		if (source) {
			source.setData({
				type: "Feature",
				properties: {},
				geometry: {
					type: "LineString",
					coordinates: traveled.length < 2 ? [] : traveled,
				},
			});
		}
	});

	$effect(() => {
		const map = mapContext.map;
		const currentLayerId = layerId;
		const lineColor = resolvedColor;
		const lineWidth = resolvedWidth;
		const lineOpacity = resolvedOpacity;
		const lineDashArray = dashArray;
		if (!mapContext.isLoaded || !map || !map.getLayer(currentLayerId)) return;

		map.setPaintProperty(currentLayerId, "line-color", lineColor);
		map.setPaintProperty(currentLayerId, "line-width", lineWidth);
		map.setPaintProperty(currentLayerId, "line-opacity", lineOpacity);
		map.setPaintProperty(currentLayerId, "line-dasharray", lineDashArray);
	});
</script>
