<script lang="ts" module>
	import { mapConfig, type Theme } from "./data.js";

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

	const legendGradientStyle = [
		`--choropleth-ramp-light: linear-gradient(to right, ${mapConfig.colors.light.ramp.join(", ")})`,
		`--choropleth-ramp-dark: linear-gradient(to right, ${mapConfig.colors.dark.ramp.join(", ")})`,
	].join("; ");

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

	type CountryFeatureCollection = GeoJSON.FeatureCollection<GeoJSON.Geometry, CountryProperties>;
</script>

<script lang="ts">
	import { mode } from "mode-watcher";

	import { Map, MapControls, MapGeoJSON, MapPopup } from "$lib/registry/ui/map/index.js";
	import { useWorldData } from "$lib/registry/lib/use-world-data.svelte.js";
	import { visitorsByCountry } from "./data.js";

	const theme: Theme = $derived(mode.current === "dark" ? "dark" : "light");
	let hover = $state<HoverInfo | null>(null);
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

	// Recompute paint only when the theme changes; MapGeoJSON recolors in place.
	const fillPaint = $derived({
		"fill-color": buildFillColor(theme) as never,
		"fill-opacity": 0.92,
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
		{/if}
		<MapControls class="bottom-2" />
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
						<span class="size-2 rounded-full" style:background-color={mapConfig.colors[theme].hover}
						></span>
						Visitors
					</span>
					<span class="text-xs font-semibold text-foreground tabular-nums">
						{hover.visitors.toLocaleString()}
					</span>
				</div>
			</MapPopup>
		{/if}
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
