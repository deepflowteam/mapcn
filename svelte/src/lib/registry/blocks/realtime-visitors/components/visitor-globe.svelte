<script lang="ts" module>
	const GLOBE_PROJECTION = { type: "globe" };
</script>

<script lang="ts">
	import { useWorldData } from "$lib/registry/lib/use-world-data.svelte.js";
	import { Map } from "$lib/registry/ui/map/index.js";
	import type { Country } from "../data.js";
	import CountryMarker from "./country-marker.svelte";
	import GlobeCamera, { START_CENTER } from "./globe-camera.svelte";
	import WorldDots from "./world-dots.svelte";

	interface VisitorGlobeProps {
		countries: Country[];
		selectedCode: string | null;
		onSelect: (code: string) => void;
	}

	let { countries, selectedCode, onSelect }: VisitorGlobeProps = $props();

	const world = useWorldData();
</script>

<Map
	blank
	projection={GLOBE_PROJECTION}
	center={START_CENTER}
	zoom={1.5}
	scrollZoom={false}
	doubleClickZoom={false}
	touchZoomRotate={false}
	boxZoom={false}
	keyboard={false}
	dragRotate={false}
	loading={!world.current}
	class="[&_.maplibregl-marker[style*='opacity:_0;']]:pointer-events-none"
>
	{#if world.current}
		<WorldDots world={world.current} {selectedCode} />
	{/if}
	{#each countries as country (country.code)}
		<CountryMarker {country} selected={country.code === selectedCode} {onSelect} />
	{/each}
	<GlobeCamera focus={countries.find(({ code }) => code === selectedCode)} />
</Map>
