<script lang="ts" module>
	const HIGHLIGHT_COLOR = "#3b82f6";
	const BASE_COLORS = { light: "#b5b5b5", dark: "#4a4a4a" };
</script>

<script lang="ts">
	import type { WorldData } from "$lib/registry/lib/use-world-data.svelte.js";
	import { MapDots, useMap, type MapDotsProps } from "$lib/registry/ui/map/index.js";

	let { world, selectedCode }: { world: WorldData; selectedCode: string | null } = $props();

	const mapContext = useMap();

	const paint = $derived<MapDotsProps["paint"]>({
		"fill-color": [
			"match",
			["get", "ISO_A2_EH"],
			selectedCode ?? "",
			HIGHLIGHT_COLOR,
			BASE_COLORS[mapContext.resolvedTheme],
		],
	});
</script>

<MapDots data={world} spacing={1.8} size={0.5} {paint} />
