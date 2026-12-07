<script lang="ts" module>
	import type { MarkerOptions } from "maplibre-gl";
	import type { Snippet } from "svelte";

	export type MapMarkerProps = {
		/** Longitude coordinate for marker position */
		longitude: number;
		/** Latitude coordinate for marker position */
		latitude: number;
		/** Marker subcomponents (MarkerContent, MarkerPopup, MarkerTooltip, MarkerLabel) */
		children?: Snippet;
		/** Callback when marker is clicked */
		onClick?: (e: MouseEvent) => void;
		/** Callback when mouse enters marker */
		onMouseEnter?: (e: MouseEvent) => void;
		/** Callback when mouse leaves marker */
		onMouseLeave?: (e: MouseEvent) => void;
		/** Callback when marker drag starts (requires draggable: true) */
		onDragStart?: (lngLat: { lng: number; lat: number }) => void;
		/** Callback during marker drag (requires draggable: true) */
		onDrag?: (lngLat: { lng: number; lat: number }) => void;
		/** Callback when marker drag ends (requires draggable: true) */
		onDragEnd?: (lngLat: { lng: number; lat: number }) => void;
	} & Omit<MarkerOptions, "element">;
</script>

<script lang="ts">
	import { untrack } from "svelte";
	import { setMarkerContext, useMap, useMapLib } from "./context.js";

	let {
		longitude,
		latitude,
		children,
		onClick,
		onMouseEnter,
		onMouseLeave,
		onDragStart,
		onDrag,
		onDragEnd,
		draggable = false,
		...markerOptions
	}: MapMarkerProps = $props();

	const mapContext = useMap();
	const { Marker } = useMapLib();

	const marker = untrack(() =>
		new Marker({
			...markerOptions,
			element: document.createElement("div"),
			draggable,
		}).setLngLat([longitude, latitude])
	);

	const element = marker.getElement();
	element.addEventListener("click", (e) => onClick?.(e));
	element.addEventListener("mouseenter", (e) => onMouseEnter?.(e));
	element.addEventListener("mouseleave", (e) => onMouseLeave?.(e));

	const lngLat = () => {
		const { lng, lat } = marker.getLngLat();
		return { lng, lat };
	};
	marker.on("dragstart", () => onDragStart?.(lngLat()));
	marker.on("drag", () => onDrag?.(lngLat()));
	marker.on("dragend", () => onDragEnd?.(lngLat()));

	$effect(() => {
		const map = mapContext.map;
		if (!map) return;

		marker.addTo(map);

		return () => {
			marker.remove();
		};
	});

	$effect(() => {
		const { offset, rotation, rotationAlignment, pitchAlignment } = markerOptions;

		const current = marker.getLngLat();
		if (current.lng !== longitude || current.lat !== latitude) {
			marker.setLngLat([longitude, latitude]);
		}

		if (marker.isDraggable() !== draggable) {
			marker.setDraggable(draggable);
		}

		const currentOffset = marker.getOffset();
		const newOffset = offset ?? [0, 0];
		const [newOffsetX, newOffsetY] = Array.isArray(newOffset)
			? newOffset
			: [newOffset.x, newOffset.y];
		if (currentOffset.x !== newOffsetX || currentOffset.y !== newOffsetY) {
			marker.setOffset(newOffset);
		}

		if (marker.getRotation() !== (rotation ?? 0)) {
			marker.setRotation(rotation ?? 0);
		}
		if (marker.getRotationAlignment() !== (rotationAlignment ?? "auto")) {
			marker.setRotationAlignment(rotationAlignment ?? "auto");
		}
		if (marker.getPitchAlignment() !== (pitchAlignment ?? "auto")) {
			marker.setPitchAlignment(pitchAlignment ?? "auto");
		}
	});

	setMarkerContext({
		marker,
		get map() {
			return mapContext.map;
		},
	});
</script>

{@render children?.()}
