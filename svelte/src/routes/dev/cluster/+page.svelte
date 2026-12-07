<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import type * as GeoJSON from "geojson";
	import Map from "$lib/registry/ui/map/map.svelte";
	import MapClusterLayer from "$lib/registry/ui/map/map-cluster-layer.svelte";

	type Props = { id: number; name: string };

	// Deterministic pseudo-random points around Seoul.
	let seed = 42;
	const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
	const points: GeoJSON.FeatureCollection<GeoJSON.Point, Props> = {
		type: "FeatureCollection",
		features: Array.from({ length: 400 }, (_, i) => ({
			type: "Feature",
			properties: { id: i, name: `Point ${i}` },
			geometry: { type: "Point", coordinates: [126.6 + rand() * 0.8, 37.3 + rand() * 0.5] },
		})),
	};
	// An isolated point that never clusters, for click testing.
	points.features.push({
		type: "Feature",
		properties: { id: 999, name: "Lonely point" },
		geometry: { type: "Point", coordinates: [128.5, 36.0] },
	});

	let map = $state<MapLibreGL.Map | null>(null);
	let clickedPoint = $state("none");
	let pointColor = $state("#3b82f6");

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
			onclick={() => (pointColor = pointColor === "#3b82f6" ? "#ef4444" : "#3b82f6")}
		>
			Point color
		</button>
		<span data-testid="clicked">clicked: {clickedPoint}</span>
	</div>
	<Map bind:map viewport={{ center: [127.3, 37.0], zoom: 7 }}>
		<MapClusterLayer
			data={points}
			{pointColor}
			clusterColors={["#22c55e", "#eab308", "#ef4444"]}
			clusterThresholds={[50, 150]}
			onPointClick={(f, c) =>
				(clickedPoint = `${f.properties.name} @ ${c.map((n) => n.toFixed(2)).join(",")}`)}
		/>
	</Map>
</div>
