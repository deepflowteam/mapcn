<script lang="ts" module>
	import { mapConfig, type Theme } from "../data.js";

	// WebGL paint can't read CSS variables, so we build a concrete value→color
	// expression per theme. The hovered country is highlighted in place via the
	// `hover` feature-state, restricted to countries that actually have data.
	function buildFillColor(theme: Theme): unknown[] {
		const { base, ramp, hover } = mapConfig.colors[theme];
		const [s0, s1, s2, s3, s4] = mapConfig.scaleStops;
		const ramped = [
			"interpolate",
			["linear"],
			["coalesce", ["get", "visitors"], 0],
			s0,
			base,
			s1,
			ramp[0],
			s2,
			ramp[1],
			s3,
			ramp[2],
			s4,
			ramp[3],
		];
		return [
			"case",
			[
				"all",
				["boolean", ["feature-state", "hover"], false],
				[">", ["coalesce", ["get", "visitors"], 0], 0],
			],
			hover,
			ramped,
		];
	}

	interface HoverInfo {
		name: string;
		visitors: number;
		lng: number;
		lat: number;
	}

	interface CountryProperties {
		NAME_LONG: string;
		visitors: number;
	}

	export type CountryFeatureCollection = GeoJSON.FeatureCollection<
		GeoJSON.Geometry,
		CountryProperties
	>;
</script>

<script lang="ts">
	import { MapGeoJSON, MapPopup, useMap } from "$lib/registry/ui/map/index.js";

	let { countries }: { countries: CountryFeatureCollection } = $props();

	const mapContext = useMap();
	let hover = $state<HoverInfo | null>(null);

	// Recompute paint only when the theme changes; MapGeoJSON recolors in place.
	const fillPaint = $derived({
		"fill-color": buildFillColor(mapContext.resolvedTheme) as never,
		"fill-opacity": 0.92,
	});
</script>

<MapGeoJSON
	data={countries}
	promoteId="NAME_LONG"
	{fillPaint}
	interactive
	onHover={(e) => {
		const visitors = e?.feature.properties.visitors ?? 0;
		// Only countries with data are interactive.
		if (!e || visitors <= 0) {
			hover = null;
			return;
		}
		hover = {
			name: e.feature.properties.NAME_LONG,
			visitors,
			lng: e.longitude,
			lat: e.latitude,
		};
	}}
/>
{#if hover}
	<MapPopup
		longitude={hover.lng}
		latitude={hover.lat}
		offset={12}
		closeOnClick={false}
		class="pointer-events-none p-2"
	>
		<p class="text-xs font-medium">{hover.name}</p>
		<div class="flex items-center justify-between gap-4 pt-1">
			<span class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
				<span
					class="size-2 rounded-full"
					style:background-color={mapConfig.colors[mapContext.resolvedTheme].hover}
				></span>
				Visitors
			</span>
			<span class="text-xs font-semibold text-foreground tabular-nums">
				{hover.visitors.toLocaleString()}
			</span>
		</div>
	</MapPopup>
{/if}
