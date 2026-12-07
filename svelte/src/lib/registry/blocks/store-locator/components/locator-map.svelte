<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";
	import ClockIcon from "@lucide/svelte/icons/clock";
	import MapPinIcon from "@lucide/svelte/icons/map-pin";
	import PhoneIcon from "@lucide/svelte/icons/phone";

	import {
		Map,
		MapControls,
		MapMarker,
		MapPopup,
		MarkerContent,
		MarkerTooltip,
	} from "$lib/registry/ui/map/index.js";
	import * as Sidebar from "$lib/registry/ui/sidebar/index.js";
	import { cn } from "$lib/utils.js";
	import type { Store } from "../data.js";

	interface LocatorMapProps {
		stores: Store[];
		selectedId: string | null;
		onSelect: (id: string) => void;
		onClearSelection: () => void;
		center: [number, number];
	}

	let { stores, selectedId, onSelect, onClearSelection, center }: LocatorMapProps = $props();

	const selected = $derived(stores.find((store) => store.id === selectedId));

	// FlyToSelected: fly to the selected store whenever it changes.
	let map = $state.raw<MapLibreGL.Map | null>(null);

	$effect(() => {
		const store = selected;
		if (!map || !store) return;
		map.flyTo({
			center: [store.lng, store.lat],
			zoom: 14,
			duration: 800,
			essential: true,
		});
	});
</script>

{#snippet StorePin({ active }: { active: boolean })}
	<div
		class={cn(
			"flex items-center justify-center rounded-full text-background shadow-md transition-all",
			active
				? "size-9 scale-110 bg-foreground/80"
				: "size-7 bg-foreground hover:bg-muted-foreground"
		)}
	>
		<MapPinIcon class={cn(active ? "size-4.5" : "size-3.5")} />
	</div>
{/snippet}

<div class="relative h-full">
	<Sidebar.Trigger class="absolute top-3 left-3 z-10 border bg-background shadow-sm md:hidden" />

	<Map bind:map {center} zoom={12} minZoom={10} maxZoom={17}>
		<MapControls showFullscreen showCompass />

		{#each stores as store (store.id)}
			<MapMarker longitude={store.lng} latitude={store.lat} onClick={() => onSelect(store.id)}>
				<MarkerContent>
					{@render StorePin({ active: store.id === selectedId })}
				</MarkerContent>
				<MarkerTooltip offset={24} class="bg-foreground text-background">
					{store.name}
				</MarkerTooltip>
			</MapMarker>
		{/each}

		{#if selected}
			<MapPopup
				longitude={selected.lng}
				latitude={selected.lat}
				offset={26}
				closeButton
				closeOnClick={false}
				onClose={onClearSelection}
				class="min-w-56"
				focusAfterOpen={false}
			>
				<p class="pr-5 font-medium text-popover-foreground">
					{selected.name}
				</p>
				<span
					class={cn(
						"mt-1 flex items-center gap-1.5 text-xs font-medium",
						selected.openNow ? "text-foreground" : "text-muted-foreground"
					)}
				>
					<span
						class={cn(
							"size-1.5 rounded-full",
							selected.openNow ? "bg-emerald-500" : "bg-neutral-500"
						)}
					></span>
					{selected.openNow ? "Open now" : "Closed"}
				</span>

				<div class="mt-2.5 space-y-1.5 text-xs text-muted-foreground tabular-nums">
					<p class="flex items-center gap-1.5">
						<MapPinIcon class="size-3.5 shrink-0" />
						{selected.address}, {selected.neighborhood}
					</p>
					<p class="flex items-center gap-1.5">
						<ClockIcon class="size-3.5 shrink-0" />
						{selected.hours}
					</p>
					<p class="flex items-center gap-1.5">
						<PhoneIcon class="size-3.5 shrink-0" />
						{selected.phone}
					</p>
				</div>
			</MapPopup>
		{/if}
	</Map>
</div>
