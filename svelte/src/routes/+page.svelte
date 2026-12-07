<script lang="ts">
	import { toggleMode } from "mode-watcher";
	import {
		Map,
		MapControls,
		MapMarker,
		MapPopup,
		MarkerContent,
		MarkerLabel,
		MarkerPopup,
		MarkerTooltip,
		type MapRef,
		type MapViewport,
	} from "$lib/registry/ui/map/index.js";

	const places = [
		{ id: 1, name: "Seoul Station", lng: 126.9707, lat: 37.5547 },
		{ id: 2, name: "Gyeongbokgung", lng: 126.977, lat: 37.5796 },
		{ id: 3, name: "N Seoul Tower", lng: 126.9882, lat: 37.5512 },
	];

	let viewport = $state<Partial<MapViewport>>({ center: [126.978, 37.566], zoom: 12 });
	let showPopup = $state(true);
	let map = $state<MapRef | null>(null);

	// For browser tests.
	$effect(() => {
		(window as unknown as { __map?: MapRef | null }).__map = map;
	});
</script>

<div class="flex h-dvh flex-col gap-3 p-4">
	<div class="flex items-center gap-3 text-sm">
		<button class="rounded-md border px-3 py-1" onclick={toggleMode}> Toggle theme </button>
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => (viewport = { center: [129.0756, 35.1796], zoom: 11 })}
		>
			Jump to Busan
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (showPopup = !showPopup)}>
			Toggle MapPopup
		</button>
		<span class="font-mono text-xs text-muted-foreground" data-testid="viewport">
			{viewport.center?.map((n) => n.toFixed(3)).join(", ")} · z{viewport.zoom?.toFixed(2)}
		</span>
	</div>
	<div class="flex-1 overflow-hidden rounded-lg border">
		<Map bind:viewport bind:map>
			<MapControls showCompass showLocate showFullscreen />
			{#each places as place (place.id)}
				<MapMarker longitude={place.lng} latitude={place.lat}>
					<MarkerContent>
						<div class="size-4 rounded-full border-2 border-white bg-rose-500 shadow-lg"></div>
						<MarkerLabel position="bottom">{place.name}</MarkerLabel>
					</MarkerContent>
					<MarkerTooltip>{place.name}</MarkerTooltip>
					<MarkerPopup closeButton>
						<p class="font-medium">{place.name}</p>
						<p class="text-xs text-muted-foreground">{place.lat}, {place.lng}</p>
					</MarkerPopup>
				</MapMarker>
			{/each}
			{#if showPopup}
				<MapPopup
					longitude={126.99}
					latitude={37.57}
					closeButton
					onClose={() => (showPopup = false)}
				>
					<p class="text-sm">Standalone MapPopup</p>
				</MapPopup>
			{/if}
		</Map>
	</div>
</div>
