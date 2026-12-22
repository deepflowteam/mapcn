<script lang="ts">
	import type { Snippet } from "svelte";

	import { MapRoute, useMap } from "$lib/registry/ui/map/index.js";
	import { progressFraction, routeStyle } from "../data.js";

	let { coordinates, children }: { coordinates: [number, number][]; children: Snippet } = $props();

	const mapContext = useMap();
</script>

<MapRoute
	id="delivery-route"
	{coordinates}
	progress={progressFraction}
	color={routeStyle.remaining.color[mapContext.resolvedTheme]}
	width={routeStyle.remaining.width}
	opacity={routeStyle.remaining.opacity}
	interactive={false}
>
	{@render children()}
</MapRoute>
