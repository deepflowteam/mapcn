<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import Map from "$lib/registry/ui/map/map.svelte";
	import MapGeoJSON from "$lib/registry/ui/map/map-geojson.svelte";

	let map = $state.raw<MapLibreGL.Map | null>(null);
	$effect(() => {
		(window as any).__map = map;
	});

	type Props = { code: string; name: string; value: number };

	const square = (lng: number, lat: number, s = 4): [number, number][][] => [
		[
			[lng, lat],
			[lng + s, lat],
			[lng + s, lat + s],
			[lng, lat + s],
			[lng, lat],
		],
	];

	const regions: GeoJSON.FeatureCollection<GeoJSON.Polygon, Props> = {
		type: "FeatureCollection",
		features: [
			{
				type: "Feature",
				properties: { code: "A", name: "Alpha", value: 1 },
				geometry: { type: "Polygon", coordinates: square(-10, -5) },
			},
			{
				type: "Feature",
				properties: { code: "B", name: "Bravo", value: 2 },
				geometry: { type: "Polygon", coordinates: square(-5, -5) },
			},
			{
				type: "Feature",
				properties: { code: "C", name: "Charlie", value: 3 },
				geometry: { type: "Polygon", coordinates: square(0, -5) },
			},
			{
				type: "Feature",
				properties: { code: "D", name: "Delta", value: 4 },
				geometry: { type: "Polygon", coordinates: square(5, -5) },
			},
		],
	};

	let hovered = $state<string | null>(null);
	let clicked = $state<string | null>(null);
	let outlinesOnly = $state(false);
</script>

<div class="flex h-dvh flex-col">
	<div class="flex items-center gap-3 p-3 text-sm">
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => document.documentElement.classList.toggle("dark")}
		>
			Toggle theme
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (outlinesOnly = !outlinesOnly)}>
			Toggle fill
		</button>
		<span class="font-mono text-xs" data-testid="state">
			hovered={hovered ?? "none"} clicked={clicked ?? "none"}
		</span>
	</div>
	<div class="flex-1">
		<Map bind:map blank viewport={{ center: [0, -3], zoom: 4 }}>
			<MapGeoJSON
				id="regions"
				data={regions}
				promoteId="code"
				fillPaint={outlinesOnly ? false : { "fill-opacity": 0.9 }}
				fillHoverPaint={{ "fill-color": "#3b82f6" }}
				linePaint={{ "line-width": 2 }}
				interactive
				onHover={(e) => (hovered = e?.feature.properties.name ?? null)}
				onClick={(e) => (clicked = e.feature.properties.name)}
			/>
		</Map>
	</div>
</div>
