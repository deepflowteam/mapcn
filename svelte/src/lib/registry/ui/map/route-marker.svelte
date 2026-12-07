<script lang="ts" module>
	import type { MapMarkerProps } from "./map-marker.svelte";
	import type { RouteAnchor } from "./route-utils.js";

	export type RouteMarkerProps = {
		/**
		 * Where to pin the marker: an endpoint, the route's progress point, or a
		 * 0-1 fraction along the line.
		 */
		at: RouteAnchor;
	} & Omit<MapMarkerProps, "longitude" | "latitude">;
</script>

<!--
@component
A `MapMarker` anchored to a position along the parent `MapRoute`. Takes the
same children as `MapMarker` (`MarkerContent`, `MarkerPopup`, ...).
-->

<script lang="ts">
	import MapMarker from "./map-marker.svelte";
	import { useMapRoute } from "./route-context.js";

	let { at, children, ...markerProps }: RouteMarkerProps = $props();

	const route = useMapRoute();
	const position = $derived(route.pointAt(at));
</script>

<!-- Nothing to pin to yet: the route is empty (coordinates usually arrive
from a request), or `at="progress"` is waiting on a `progress` value. -->
{#if position}
	<MapMarker longitude={position[0]} latitude={position[1]} {...markerProps} {children} />
{/if}
