<script lang="ts">
	import { Map } from "$lib/registry/ui/map/index.js";
	import GlobeHeatmapLayers, {
		HEATMAP_GRADIENT_COLORS,
	} from "./components/globe-heatmap-layers.svelte";

	const gradient = `linear-gradient(to right, ${HEATMAP_GRADIENT_COLORS.join(", ")})`;
</script>

<div class="relative h-screen bg-card">
	<div class="relative h-full">
		<Map
			center={[-113, 43]}
			zoom={3.2}
			projection={{ type: "globe" }}
			pitch={24}
			minZoom={1.2}
			maxZoom={8}
		>
			<GlobeHeatmapLayers />
		</Map>
	</div>

	<div class="absolute top-4 left-4 z-10 rounded-lg border bg-card/90 px-3 py-2.5 backdrop-blur-sm">
		<p class="text-sm font-medium text-foreground">Global Earthquakes Heatmap</p>

		<div class="mt-3 h-2 w-full rounded-full" style:background-image={gradient}></div>
		<div class="flex items-center justify-between pt-1.5 text-[10px] text-muted-foreground">
			<span>Low</span>
			<span>High</span>
		</div>
	</div>
</div>
