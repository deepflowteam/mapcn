<script lang="ts" module>
	import type * as GeoJSON from "geojson";

	export type MapClusterLayerProps<
		P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties,
	> = {
		/** GeoJSON FeatureCollection data or URL to fetch GeoJSON from */
		data: string | GeoJSON.FeatureCollection<GeoJSON.Point, P>;
		/** Maximum zoom level to cluster points on (default: 14) */
		clusterMaxZoom?: number;
		/** Radius of each cluster when clustering points in pixels (default: 50) */
		clusterRadius?: number;
		/** Colors for cluster circles: [small, medium, large] based on point count (default: ["#3b82f6", "#1d4ed8", "#1e3a8a"]) */
		clusterColors?: [string, string, string];
		/** Point count thresholds for color/size steps: [medium, large] (default: [100, 750]) */
		clusterThresholds?: [number, number];
		/** Color for unclustered individual points (default: "#3b82f6") */
		pointColor?: string;
		/** Callback when an unclustered point is clicked */
		onPointClick?: (
			feature: GeoJSON.Feature<GeoJSON.Point, P>,
			coordinates: [number, number]
		) => void;
		/** Callback when a cluster is clicked. If not provided, zooms into the cluster */
		onClusterClick?: (clusterId: number, coordinates: [number, number], pointCount: number) => void;
	};

	const DEFAULT_CLUSTER_COLORS: [string, string, string] = ["#3b82f6", "#1d4ed8", "#1e3a8a"];
	const DEFAULT_CLUSTER_THRESHOLDS: [number, number] = [100, 750];
</script>

<script lang="ts" generics="P extends GeoJSON.GeoJsonProperties = GeoJSON.GeoJsonProperties">
	import type * as MapLibreGL from "maplibre-gl";
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { createId } from "./map-utils.js";

	let {
		data,
		clusterMaxZoom = 14,
		clusterRadius = 50,
		clusterColors = DEFAULT_CLUSTER_COLORS,
		clusterThresholds = DEFAULT_CLUSTER_THRESHOLDS,
		pointColor = "#3b82f6",
		onPointClick,
		onClusterClick,
	}: MapClusterLayerProps<P> = $props();

	const mapContext = useMap();
	const id = createId();
	const sourceId = `cluster-source-${id}`;
	const clusterLayerId = `clusters-${id}`;
	const clusterCountLayerId = `cluster-count-${id}`;
	const unclusteredLayerId = `unclustered-point-${id}`;

	// Inline color/threshold arrays get a new identity on every render; compare
	// them by value instead of by reference.
	const clusterStyleKey = $derived(JSON.stringify([clusterColors, clusterThresholds]));

	let styleProps = untrack(() => ({ clusterStyleKey, pointColor }));

	// Add source and layers on mount
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

		// Only `isLoaded` and `map` are dependencies; the rest is read as-is.
		untrack(() => {
			// Add clustered GeoJSON source
			map.addSource(sourceId, {
				type: "geojson",
				data,
				cluster: true,
				clusterMaxZoom,
				clusterRadius,
			});

			// Add cluster circles layer
			map.addLayer({
				id: clusterLayerId,
				type: "circle",
				source: sourceId,
				filter: ["has", "point_count"],
				paint: {
					"circle-color": [
						"step",
						["get", "point_count"],
						clusterColors[0],
						clusterThresholds[0],
						clusterColors[1],
						clusterThresholds[1],
						clusterColors[2],
					],
					"circle-radius": [
						"step",
						["get", "point_count"],
						20,
						clusterThresholds[0],
						30,
						clusterThresholds[1],
						40,
					],
					"circle-stroke-width": 0.75,
					"circle-stroke-color": "#fff",
					"circle-opacity": 0.85,
				},
			});

			// Add cluster count text layer
			map.addLayer({
				id: clusterCountLayerId,
				type: "symbol",
				source: sourceId,
				filter: ["has", "point_count"],
				layout: {
					"text-field": "{point_count_abbreviated}",
					"text-font": ["Open Sans Semibold"],
					"text-size": 12,
				},
				paint: {
					"text-color": "#fff",
				},
			});

			// Add unclustered point layer
			map.addLayer({
				id: unclusteredLayerId,
				type: "circle",
				source: sourceId,
				filter: ["!", ["has", "point_count"]],
				paint: {
					"circle-color": pointColor,
					"circle-radius": 5,
					"circle-stroke-width": 2,
					"circle-stroke-color": "#fff",
				},
			});
		});

		return () => {
			try {
				if (map.getLayer(clusterCountLayerId)) map.removeLayer(clusterCountLayerId);
				if (map.getLayer(unclusteredLayerId)) map.removeLayer(unclusteredLayerId);
				if (map.getLayer(clusterLayerId)) map.removeLayer(clusterLayerId);
				if (map.getSource(sourceId)) map.removeSource(sourceId);
			} catch {
				// ignore
			}
		};
	});

	// Update source data when data prop changes (only for non-URL data)
	$effect(() => {
		const map = mapContext.map;
		const nextData = data;
		if (!mapContext.isLoaded || !map || typeof nextData === "string") return;

		const source = map.getSource(sourceId) as MapLibreGL.GeoJSONSource;
		if (source) {
			source.setData(nextData);
		}
	});

	// Update layer styles when props change
	$effect(() => {
		const map = mapContext.map;
		const nextStyleKey = clusterStyleKey;
		const nextPointColor = pointColor;
		if (!mapContext.isLoaded || !map) return;

		const prev = styleProps;
		const colorsChanged = prev.clusterStyleKey !== nextStyleKey;

		// Update cluster layer colors and sizes
		if (map.getLayer(clusterLayerId) && colorsChanged) {
			const [colors, thresholds] = untrack(() => [clusterColors, clusterThresholds] as const);
			map.setPaintProperty(clusterLayerId, "circle-color", [
				"step",
				["get", "point_count"],
				colors[0],
				thresholds[0],
				colors[1],
				thresholds[1],
				colors[2],
			]);
			map.setPaintProperty(clusterLayerId, "circle-radius", [
				"step",
				["get", "point_count"],
				20,
				thresholds[0],
				30,
				thresholds[1],
				40,
			]);
		}

		// Update unclustered point layer color
		if (map.getLayer(unclusteredLayerId) && prev.pointColor !== nextPointColor) {
			map.setPaintProperty(unclusteredLayerId, "circle-color", nextPointColor);
		}

		styleProps = { clusterStyleKey: nextStyleKey, pointColor: nextPointColor };
	});

	// Handle click events
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

		// Cluster click handler - zoom into cluster
		const handleClusterClick = async (
			e: MapLibreGL.MapMouseEvent & {
				features?: MapLibreGL.MapGeoJSONFeature[];
			}
		) => {
			const features = map.queryRenderedFeatures(e.point, {
				layers: [clusterLayerId],
			});
			if (!features.length) return;

			const feature = features[0];
			const clusterId = feature.properties?.cluster_id as number;
			const pointCount = feature.properties?.point_count as number;
			const coordinates = (feature.geometry as GeoJSON.Point).coordinates as [number, number];

			if (onClusterClick) {
				onClusterClick(clusterId, coordinates, pointCount);
			} else {
				// Default behavior: zoom to cluster expansion zoom
				const source = map.getSource(sourceId) as MapLibreGL.GeoJSONSource;
				const zoom = await source.getClusterExpansionZoom(clusterId);
				map.easeTo({
					center: coordinates,
					zoom,
				});
			}
		};

		// Unclustered point click handler
		const handlePointClick = (
			e: MapLibreGL.MapMouseEvent & {
				features?: MapLibreGL.MapGeoJSONFeature[];
			}
		) => {
			if (!onPointClick || !e.features?.length) return;

			const feature = e.features[0];
			const coordinates = (feature.geometry as GeoJSON.Point).coordinates.slice() as [
				number,
				number,
			];

			// Handle world copies
			while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
				coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
			}

			onPointClick(feature as unknown as GeoJSON.Feature<GeoJSON.Point, P>, coordinates);
		};

		// Cursor style handlers
		const handleMouseEnterCluster = () => {
			map.getCanvas().style.cursor = "pointer";
		};
		const handleMouseLeaveCluster = () => {
			map.getCanvas().style.cursor = "";
		};
		const handleMouseEnterPoint = () => {
			if (onPointClick) {
				map.getCanvas().style.cursor = "pointer";
			}
		};
		const handleMouseLeavePoint = () => {
			map.getCanvas().style.cursor = "";
		};

		map.on("click", clusterLayerId, handleClusterClick);
		map.on("click", unclusteredLayerId, handlePointClick);
		map.on("mouseenter", clusterLayerId, handleMouseEnterCluster);
		map.on("mouseleave", clusterLayerId, handleMouseLeaveCluster);
		map.on("mouseenter", unclusteredLayerId, handleMouseEnterPoint);
		map.on("mouseleave", unclusteredLayerId, handleMouseLeavePoint);

		return () => {
			map.off("click", clusterLayerId, handleClusterClick);
			map.off("click", unclusteredLayerId, handlePointClick);
			map.off("mouseenter", clusterLayerId, handleMouseEnterCluster);
			map.off("mouseleave", clusterLayerId, handleMouseLeaveCluster);
			map.off("mouseenter", unclusteredLayerId, handleMouseEnterPoint);
			map.off("mouseleave", unclusteredLayerId, handleMouseLeavePoint);
		};
	});
</script>
