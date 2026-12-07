<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import Map from "$lib/registry/ui/map/map.svelte";
	import MapArc from "$lib/registry/ui/map/map-arc.svelte";
	import type { MapArcDatum } from "$lib/registry/ui/map/arc-utils.js";

	type Route = MapArcDatum & { name: string; volume: number };

	const hub: [number, number] = [126.978, 37.566];
	const routes: Route[] = [
		{ id: "tyo", name: "Seoul → Tokyo", from: hub, to: [139.6917, 35.6895], volume: 9 },
		{ id: "sfo", name: "Seoul → San Francisco", from: hub, to: [-122.4194, 37.7749], volume: 6 },
		{ id: "lhr", name: "Seoul → London", from: hub, to: [-0.1278, 51.5074], volume: 4 },
		{ id: "syd", name: "Seoul → Sydney", from: hub, to: [151.2093, -33.8688], volume: 3 },
		{ id: "sin", name: "Seoul → Singapore", from: hub, to: [103.8198, 1.3521], volume: 5 },
	];

	let map = $state<MapLibreGL.Map | null>(null);
	let hovered = $state<string>("none");
	let clicked = $state<string>("none");
	let curvature = $state(0.2);

	$effect(() => {
		(window as any).__map = map;
	});
</script>

<div class="relative h-dvh">
	<div
		class="absolute top-3 left-3 z-20 flex items-center gap-3 rounded-md border bg-background/80 p-2 text-sm"
	>
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => document.documentElement.classList.toggle("dark")}
		>
			Toggle theme
		</button>
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => (curvature = curvature === 0.2 ? 0.4 : 0.2)}
		>
			Curvature {curvature}
		</button>
		<span data-testid="hovered">hovered: {hovered}</span>
		<span data-testid="clicked">clicked: {clicked}</span>
	</div>
	<Map bind:map blank projection={{ type: "globe" }} viewport={{ center: [160, 30], zoom: 1.2 }}>
		<MapArc
			data={routes}
			{curvature}
			paint={{
				"line-color": ["interpolate", ["linear"], ["get", "volume"], 3, "#60a5fa", 9, "#1d4ed8"],
				"line-width": 3,
			}}
			hoverPaint={{ "line-color": "#f97316", "line-width": 5 }}
			onHover={(e) => (hovered = e ? e.arc.name : "none")}
			onClick={(e) => (clicked = `${e.arc.name} (${e.arc.volume})`)}
		/>
	</Map>
</div>
