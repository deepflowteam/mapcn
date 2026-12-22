<script lang="ts">
	import { cn } from "$lib/utils.js";
	import { MapMarker, MarkerContent, MarkerLabel } from "$lib/registry/ui/map/index.js";
	import { getAvatarUrl, type Country } from "../data.js";

	interface CountryMarkerProps {
		country: Country;
		selected: boolean;
		onSelect: (code: string) => void;
	}

	let { country, selected, onSelect }: CountryMarkerProps = $props();
</script>

<MapMarker
	longitude={country.lng}
	latitude={country.lat}
	opacityWhenCovered={0}
	subpixelPositioning
	onClick={() => onSelect(country.code)}
>
	<MarkerContent>
		<div
			class={cn(
				"size-8 overflow-hidden rounded-full bg-muted ring-2 ring-card transition-shadow",
				selected && "ring-blue-500"
			)}
		>
			<img
				src={getAvatarUrl(country.code)}
				alt=""
				draggable={false}
				class="size-full object-cover"
			/>
		</div>
		<MarkerLabel
			position={country.label}
			class="rounded-full border bg-popover px-2 py-0.5 text-[11px] text-popover-foreground"
		>
			{country.name}
			<span class="ml-1.5 text-muted-foreground tabular-nums">{country.visitors}</span>
		</MarkerLabel>
	</MarkerContent>
</MapMarker>
