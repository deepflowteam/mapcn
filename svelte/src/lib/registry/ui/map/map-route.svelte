<script lang="ts" module>
	import type { Snippet } from "svelte";

	export type MapRouteProps = {
		/** Optional unique identifier for the route layer */
		id?: string;
		/**
		 * The route as [longitude, latitude] pairs. This is the only input the
		 * component needs, so any routing service works: fetch in the parent and
		 * pass the geometry (for GeoJSON responses, `route.geometry.coordinates`).
		 */
		coordinates: [number, number][];
		/** Line color as CSS color value (default: "#4285F4") */
		color?: string;
		/** Line width in pixels (default: 3) */
		width?: number;
		/** Line opacity from 0 to 1 (default: 0.8) */
		opacity?: number;
		/** Dash pattern [dash length, gap length] for dashed lines */
		dashArray?: [number, number];
		/**
		 * Fraction of the route already covered, from 0 to 1. Drives `RouteProgress`
		 * and the `"progress"` anchor on `RouteMarker`.
		 */
		progress?: number;
		/**
		 * Marks this route as the selected one: it moves above sibling routes and
		 * switches to the `active*` styles below. (default: false)
		 */
		active?: boolean;
		/** Line color while `active`. Falls back to `color`. */
		activeColor?: string;
		/** Line width while `active`. Falls back to `width`. */
		activeWidth?: number;
		/** Line opacity while `active`. Falls back to `opacity`. */
		activeOpacity?: number;
		/** Dash pattern while `active`. Falls back to `dashArray`. */
		activeDashArray?: [number, number];
		/** Optional MapLibre layer id to insert the route layers before (z-order control). */
		beforeId?: string;
		/** Callback when the route line is clicked */
		onClick?: () => void;
		/** Callback when mouse enters the route line */
		onMouseEnter?: () => void;
		/** Callback when mouse leaves the route line */
		onMouseLeave?: () => void;
		/** Whether the route is interactive - shows pointer cursor on hover (default: true) */
		interactive?: boolean;
		/** Route subcomponents (RouteProgress, RouteMarker) */
		children?: Snippet;
	};
</script>

<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import { untrack } from "svelte";
	import { useMap } from "./context.js";
	import { createId, resolveBeforeId } from "./map-utils.js";
	import { setRouteContext } from "./route-context.js";
	import {
		EMPTY_COORDINATES,
		measureRoute,
		pointAtFraction,
		sliceAtFraction,
		type RouteAnchor,
	} from "./route-utils.js";

	let {
		id: propId,
		coordinates: coordinatesProp,
		color = "#4285F4",
		width = 3,
		opacity = 0.8,
		dashArray,
		progress,
		active = false,
		activeColor,
		activeWidth,
		activeOpacity,
		activeDashArray,
		beforeId,
		onClick,
		onMouseEnter,
		onMouseLeave,
		interactive = true,
		children,
	}: MapRouteProps = $props();

	const mapContext = useMap();
	const autoId = createId();
	const id = $derived(propId ?? autoId);
	const sourceId = $derived(`route-source-${id}`);
	const layerId = $derived(`route-layer-${id}`);
	let ready = $state(false);

	// Callers often pass `data?.coordinates ?? []`, a fresh array each render.
	// Collapse empties to one shared instance so nothing downstream re-runs.
	// Keyed on content so an equal inline array doesn't re-run anything either,
	// and snapshotted because MapLibre posts the data to a worker, which can't
	// clone a `$state` proxy.
	const coordinatesKey = $derived(JSON.stringify(coordinatesProp));
	const coordinates = $derived.by(() => {
		void coordinatesKey;
		const next = untrack(() => $state.snapshot(coordinatesProp));
		return next.length > 0 ? next : EMPTY_COORDINATES;
	});

	const resolvedColor = $derived(active ? (activeColor ?? color) : color);
	const resolvedWidth = $derived(active ? (activeWidth ?? width) : width);
	const resolvedOpacity = $derived(active ? (activeOpacity ?? opacity) : opacity);
	const resolvedDashArray = $derived(active ? (activeDashArray ?? dashArray) : dashArray);

	const measure = $derived(measureRoute(coordinates));
	const traveled = $derived(
		progress === undefined ? [] : sliceAtFraction(coordinates, measure, progress)
	);

	const pointAt = (at: RouteAnchor) => {
		if (coordinates.length === 0) return null;
		if (at === "start") return coordinates[0];
		if (at === "end") return coordinates[coordinates.length - 1];
		if (at === "progress") {
			if (progress === undefined) return null;
			return pointAtFraction(coordinates, measure, progress);
		}
		return pointAtFraction(coordinates, measure, at);
	};

	// Child layers, in the order they mounted. Kept in a plain array so
	// registering one doesn't re-run anything.
	let childLayers: string[] = [];
	const registerLayer = (childLayerId: string) => {
		childLayers = [...childLayers, childLayerId];
		return () => {
			childLayers = childLayers.filter((entry) => entry !== childLayerId);
		};
	};

	// Add source and layer on mount
	$effect(() => {
		const map = mapContext.map;
		if (!mapContext.isLoaded || !map) return;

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
						...(resolvedDashArray && { "line-dasharray": resolvedDashArray }),
					},
				},
				resolveBeforeId(map, beforeId)
			);

			// Children add their layers once this is set, which keeps them above the
			// base line: child effects would otherwise run before this one.
			ready = true;

			return () => {
				ready = false;
				try {
					if (map.getLayer(currentLayerId)) map.removeLayer(currentLayerId);
					if (map.getSource(currentSourceId)) map.removeSource(currentSourceId);
				} catch {
					// ignore
				}
			};
		});
	});

	// When coordinates change, update the source data
	$effect(() => {
		const map = mapContext.map;
		const currentCoordinates = coordinates;
		const currentSourceId = sourceId;
		if (!mapContext.isLoaded || !map) return;

		const source = map.getSource(currentSourceId) as MapLibreGL.GeoJSONSource;
		if (source) {
			source.setData({
				type: "Feature",
				properties: {},
				geometry: {
					type: "LineString",
					coordinates: currentCoordinates.length < 2 ? [] : currentCoordinates,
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
		const lineDashArray = resolvedDashArray;
		if (!mapContext.isLoaded || !map || !map.getLayer(currentLayerId)) return;

		map.setPaintProperty(currentLayerId, "line-color", lineColor);
		map.setPaintProperty(currentLayerId, "line-width", lineWidth);
		map.setPaintProperty(currentLayerId, "line-opacity", lineOpacity);
		map.setPaintProperty(currentLayerId, "line-dasharray", lineDashArray);
	});

	// Raise the active route (and anything it owns) above its siblings. With a
	// `beforeId` it moves to the top of the group below that layer instead.
	// Siblings that mount later (alternatives arriving from a request) add
	// their layers on top, so the raise also re-runs on style changes.
	$effect(() => {
		const map = mapContext.map;
		const currentLayerId = layerId;
		const currentBeforeId = beforeId;
		if (!ready || !map || !active) return;

		// Which layers exist, ignoring their order.
		let lastLayerSet = "";

		const raise = () => {
			const order = map.getLayersOrder();

			// React only when layers are added or removed, never to a reorder.
			// `moveLayer` fires "styledata" itself, so reacting to order would loop
			// — with one route against its own move, and with two `active` routes
			// against each other, forever.
			const layerSet = [...order].sort().join("|");
			if (layerSet === lastLayerSet) return;
			lastLayerSet = layerSet;

			const owned = [currentLayerId, ...childLayers].filter((entry) => map.getLayer(entry));
			if (owned.length === 0) return;

			const before = resolveBeforeId(map, currentBeforeId);
			const limit = before ? order.indexOf(before) : order.length;
			const top = order.slice(Math.max(0, limit - owned.length), limit);
			if (owned.every((entry, index) => top[index] === entry)) return;

			for (const entry of owned) map.moveLayer(entry, before);
		};

		raise();
		map.on("styledata", raise);

		return () => {
			map.off("styledata", raise);
		};
	});

	// Handle click and hover events
	$effect(() => {
		const map = mapContext.map;
		const currentLayerId = layerId;
		if (!mapContext.isLoaded || !map || !interactive) return;

		const handleClick = () => {
			onClick?.();
		};
		const handleMouseEnter = () => {
			map.getCanvas().style.cursor = "pointer";
			onMouseEnter?.();
		};
		const handleMouseLeave = () => {
			map.getCanvas().style.cursor = "";
			onMouseLeave?.();
		};

		map.on("click", currentLayerId, handleClick);
		map.on("mouseenter", currentLayerId, handleMouseEnter);
		map.on("mouseleave", currentLayerId, handleMouseLeave);

		return () => {
			map.off("click", currentLayerId, handleClick);
			map.off("mouseenter", currentLayerId, handleMouseEnter);
			map.off("mouseleave", currentLayerId, handleMouseLeave);
		};
	});

	setRouteContext({
		get id() {
			return id;
		},
		get ready() {
			return ready;
		},
		get coordinates() {
			return coordinates;
		},
		get traveled() {
			return traveled;
		},
		get progress() {
			return progress;
		},
		get color() {
			return resolvedColor;
		},
		get width() {
			return resolvedWidth;
		},
		get opacity() {
			return resolvedOpacity;
		},
		get dashArray() {
			return resolvedDashArray;
		},
		get beforeId() {
			return beforeId;
		},
		pointAt,
		registerLayer,
	});
</script>

{@render children?.()}
