<script lang="ts">
	import TrendingUpIcon from "@lucide/svelte/icons/trending-up";

	import { Badge } from "$lib/registry/ui/badge/index.js";
	import * as Card from "$lib/registry/ui/card/index.js";
	import { Map, MapGeoJSON, MapMarker, MarkerContent } from "$lib/registry/ui/map/index.js";
	import { totalVisitors, visitorGrowth, visitorLocations } from "./data.js";

	// Country borders from a public CDN, or swap in your own GeoJSON.
	const WORLD_GEOJSON =
		"https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";

	function bubbleSize(visitors: number) {
		return Math.round(10 + Math.sqrt(visitors) * 2.2);
	}
</script>

<div class="flex min-h-screen items-center justify-center p-8">
	<Card.Root class="relative aspect-16/10 w-full max-w-md overflow-hidden py-0">
		<div class="absolute inset-0">
			<Map
				center={[1, 30]}
				scrollZoom={false}
				dragRotate={false}
				dragPan={false}
				doubleClickZoom={false}
				pitchWithRotate={false}
				class="[&_.maplibregl-canvas]:cursor-default! [&_.maplibregl-canvas-container]:cursor-default!"
				blank
			>
				<MapGeoJSON data={WORLD_GEOJSON} linePaint={false} />
				{#each visitorLocations as location (location.city)}
					{@const size = bubbleSize(location.visitors)}
					<MapMarker longitude={location.lng} latitude={location.lat}>
						<MarkerContent class="cursor-default">
							<span
								class="block rounded-full bg-chart-2/80"
								style:width="{size}px"
								style:height="{size}px"
							></span>
						</MarkerContent>
					</MapMarker>
				{/each}
			</Map>
		</div>

		<Card.Header
			class="relative z-10 gap-1 rounded-t-[inherit] bg-linear-to-b from-card via-card/85 to-card/0 mask-[linear-gradient(to_bottom,black_calc(100%_-_2.5rem),transparent)] pt-4 pb-10 backdrop-blur-[2px]"
		>
			<Card.Description>Visitors</Card.Description>
			<Card.Title class="text-lg tabular-nums">
				{totalVisitors}
			</Card.Title>

			<Card.Action>
				<Badge variant="outline">
					<TrendingUpIcon />
					{visitorGrowth} growth
				</Badge>
			</Card.Action>
		</Card.Header>
	</Card.Root>
</div>
