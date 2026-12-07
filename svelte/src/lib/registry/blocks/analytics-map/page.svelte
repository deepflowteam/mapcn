<script lang="ts">
	import {
		Map,
		MapControls,
		MapGeoJSON,
		MapMarker,
		MarkerContent,
		MarkerTooltip,
	} from "$lib/registry/ui/map/index.js";
	import OverviewCard from "./components/overview-card.svelte";
	import BreakdownCard from "./components/breakdown-card.svelte";
	import {
		locations,
		visitedPagesRows,
		countriesRows,
		referrersRows,
		browsersRows,
	} from "./data.js";

	const MAP_HEIGHT = "38rem";

	// Country borders from a public CDN, or swap in your own GeoJSON.
	const WORLD_GEOJSON =
		"https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";
</script>

<div class="relative min-h-screen bg-background" style:--map-height={MAP_HEIGHT}>
	<div class="relative h-(--map-height) bg-card">
		<Map
			center={[-2, 16]}
			zoom={1.4}
			maxZoom={4}
			minZoom={1.4}
			scrollZoom={false}
			dragRotate={false}
			pitchWithRotate={false}
			renderWorldCopies
			blank
		>
			<MapGeoJSON data={WORLD_GEOJSON} linePaint={false} />
			<MapControls class="bottom-2" />
			{#each locations as location (location.city)}
				<MapMarker longitude={location.lng} latitude={location.lat}>
					<MarkerContent class="group">
						<div
							class="rounded-full bg-chart-2/80 transition-[transform,background-color] group-hover:scale-110 group-hover:bg-chart-2/90"
							style:width="{location.size * 3}px"
							style:height="{location.size * 3}px"
						></div>
					</MarkerContent>
					<MarkerTooltip offset={20} class="border bg-popover text-popover-foreground">
						<p class="font-medium">{location.city}</p>
						<p class="mt-0.5 text-muted-foreground">
							{location.size} active users
						</p>
					</MarkerTooltip>
				</MapMarker>
			{/each}
		</Map>
		<div
			class="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent via-background/30 to-background"
			aria-hidden="true"
		></div>
		<OverviewCard />
	</div>

	<div class="grid gap-4 p-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
		<BreakdownCard title="Visited pages" label="Page" rows={visitedPagesRows} />
		<BreakdownCard title="Referrers" label="Source" rows={referrersRows} />
		<BreakdownCard title="Countries" label="Country" rows={countriesRows} />
		<BreakdownCard title="Browsers" label="Browser" rows={browsersRows} />
	</div>
</div>
