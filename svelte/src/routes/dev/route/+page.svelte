<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import Map from "$lib/registry/ui/map/map.svelte";
	import MarkerContent from "$lib/registry/ui/map/marker-content.svelte";
	import MarkerLabel from "$lib/registry/ui/map/marker-label.svelte";
	import MapRoute from "$lib/registry/ui/map/map-route.svelte";
	import RouteProgress from "$lib/registry/ui/map/route-progress.svelte";
	import RouteMarker from "$lib/registry/ui/map/route-marker.svelte";

	let map = $state.raw<MapLibreGL.Map | null>(null);
	$effect(() => {
		(window as any).__map = map;
	});

	const routeA: [number, number][] = [
		[126.9707, 37.5547],
		[126.9768, 37.5665],
		[126.977, 37.5796],
		[126.9882, 37.5822],
		[127.0016, 37.5714],
	];
	let altCoords = $state<[number, number][]>([
		[126.9707, 37.5547],
		[126.96, 37.565],
		[126.965, 37.58],
		[127.0016, 37.5714],
	]);

	let progress = $state(0.3);
	let activeA = $state(true);
	let clicks = $state(0);
	let hovering = $state(false);
</script>

<div class="flex h-dvh flex-col">
	<div class="flex items-center gap-3 p-3 text-sm">
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => document.documentElement.classList.toggle("dark")}
		>
			Toggle theme
		</button>
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => (progress = Math.min(1, +(progress + 0.2).toFixed(2)))}
		>
			Advance
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (activeA = !activeA)}>
			Toggle active
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => altCoords.push([127.01, 37.56])}>
			Extend alt
		</button>
		<span class="font-mono text-xs" data-testid="state">
			progress={progress} activeA={activeA} clicks={clicks} hovering={hovering}
		</span>
	</div>
	<div class="flex-1">
		<Map bind:map viewport={{ center: [126.982, 37.568], zoom: 13 }}>
			<MapRoute
				id="alt"
				coordinates={altCoords}
				color={activeA ? "#9ca3af" : "#10b981"}
				width={activeA ? 3 : 6}
				active={!activeA}
				dashArray={[2, 2]}
			/>
			<MapRoute
				id="a"
				coordinates={routeA}
				{progress}
				active={activeA}
				color={activeA ? "#2563eb" : "#4285F4"}
				width={activeA ? 6 : 3}
				onClick={() => clicks++}
				onMouseEnter={() => (hovering = true)}
				onMouseLeave={() => (hovering = false)}
			>
				<RouteProgress color="#f97316" />
				<RouteMarker at="start">
					<MarkerContent><MarkerLabel>Start</MarkerLabel></MarkerContent>
				</RouteMarker>
				<RouteMarker at="end">
					<MarkerContent><MarkerLabel>End</MarkerLabel></MarkerContent>
				</RouteMarker>
				<RouteMarker at="progress">
					<MarkerContent>
						<div class="size-4 rounded-full border-2 border-white bg-orange-500 shadow-lg"></div>
					</MarkerContent>
				</RouteMarker>
			</MapRoute>
		</Map>
	</div>
</div>
