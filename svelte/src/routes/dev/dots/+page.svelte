<script lang="ts">
	import { useWorldData } from "$lib/registry/lib/use-world-data.svelte.js";
	import { Map, MapDots, type MapRef } from "$lib/registry/ui/map/index.js";

	let map = $state.raw<MapRef>();
	$effect(() => {
		(window as unknown as { __map?: MapRef }).__map = map;
	});

	const world = useWorldData();
	let globe = $state(false);
	let spacing = $state(3);
	let highlight = $state(false);
</script>

<div class="flex h-dvh flex-col">
	<div class="flex items-center gap-3 p-3 text-sm">
		<button
			class="rounded-md border px-3 py-1"
			onclick={() => document.documentElement.classList.toggle("dark")}
		>
			Toggle theme
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (globe = !globe)}>
			Toggle globe
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (spacing = spacing === 3 ? 2 : 3)}>
			Toggle spacing
		</button>
		<button class="rounded-md border px-3 py-1" onclick={() => (highlight = !highlight)}>
			Toggle highlight
		</button>
	</div>
	<div class="flex-1">
		<Map
			bind:map
			blank
			projection={{ type: globe ? "globe" : "mercator" }}
			viewport={{ center: [10, 25], zoom: 1.2 }}
		>
			{#if world.current}
				<MapDots
					id="world"
					data={world.current}
					{spacing}
					paint={highlight
						? {
								"fill-color": [
									"match",
									["get", "NAME_LONG"],
									"Republic of Korea",
									"#3b82f6",
									"#b5b5b5",
								],
							}
						: undefined}
				/>
			{/if}
		</Map>
	</div>
</div>
