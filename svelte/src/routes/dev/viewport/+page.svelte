<script lang="ts">
	import { Map, type MapRef, type MapViewport } from "$lib/registry/ui/map/index.js";

	// Regression page: `bind:map` to an undefined variable, and in-place
	// changes to a bound viewport after a drag.
	let map = $state<MapRef>();
	const model = $state<{ vp: Partial<MapViewport> }>({ vp: { center: [127, 37.5], zoom: 9 } });

	// For browser tests.
	$effect(() => {
		const w = window as unknown as { __map?: MapRef; __state?: typeof model };
		w.__map = map;
		w.__state = model;
	});
</script>

<div class="h-dvh">
	<Map bind:map bind:viewport={model.vp} />
</div>
