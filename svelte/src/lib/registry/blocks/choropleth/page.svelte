<script lang="ts" module>
	import { mapConfig } from "./data.js";

	const legendGradientStyle = [
		`--choropleth-ramp-light: linear-gradient(to right, ${mapConfig.colors.light.ramp.join(", ")})`,
		`--choropleth-ramp-dark: linear-gradient(to right, ${mapConfig.colors.dark.ramp.join(", ")})`,
	].join("; ");
</script>

<script lang="ts">
	import { Map, MapControls } from "$lib/registry/ui/map/index.js";
	import { useWorldData } from "$lib/registry/lib/use-world-data.svelte.js";
	import CountryLayer, { type CountryFeatureCollection } from "./components/country-layer.svelte";
	import { visitorsByCountry } from "./data.js";

	const world = useWorldData();

	const countries = $derived.by<CountryFeatureCollection | null>(() => {
		if (!world.current) return null;
		return {
			type: "FeatureCollection",
			features: world.current.features.map((f) => ({
				...f,
				properties: {
					NAME_LONG: f.properties.NAME_LONG,
					visitors: visitorsByCountry[f.properties.NAME_LONG] ?? 0,
				},
			})),
		};
	});
</script>

<div class="relative h-screen overflow-hidden bg-card">
	<Map
		blank
		center={mapConfig.view.center}
		zoom={mapConfig.view.zoom}
		minZoom={mapConfig.view.minZoom}
		maxZoom={mapConfig.view.maxZoom}
		scrollZoom={false}
		dragRotate={false}
		pitchWithRotate={false}
		loading={!countries}
	>
		{#if countries}
			<CountryLayer {countries} />
		{/if}
		<MapControls class="bottom-2" />
	</Map>

	<div
		class="absolute bottom-4 left-4 z-10 rounded-lg border bg-card px-3 py-2.5 backdrop-blur-sm"
		style={legendGradientStyle}
	>
		<p class="text-xs font-medium text-foreground">Visitors by country</p>
		<div
			class="mt-2 h-2 w-40 rounded-full [background-image:var(--choropleth-ramp-light)] dark:[background-image:var(--choropleth-ramp-dark)]"
		></div>
		<div class="flex items-center justify-between pt-1.5 text-[10px] text-muted-foreground">
			<span>Low</span>
			<span>High</span>
		</div>
	</div>
</div>
