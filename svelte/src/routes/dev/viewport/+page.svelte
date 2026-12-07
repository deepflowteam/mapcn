<script lang="ts">
	import { Map, type MapRef, type MapViewport } from "$lib/registry/ui/map/index.js";

	// Regression page: `bind:map` to an undefined variable, and in-place
	// changes to a bound viewport after a drag.
	let map = $state<MapRef>();
	const state = $state<{ vp: Partial<MapViewport> }>({ vp: { center: [127, 37.5], zoom: 9 } });

	$effect(() => {
		(window as unknown as { __map?: MapRef; __state?: typeof state }).__map = map;
		(window as unknown as { __state?: typeof state }).__state = state;
	});
</script>

<div class="h-dvh">
	<Map bind:map bind:viewport={state.vp} />
</div>
