<script lang="ts" module>
	import type { PopupOptions } from "maplibre-gl";
	import type { Snippet } from "svelte";

	export type MarkerTooltipProps = {
		/** Tooltip content */
		children?: Snippet;
		/** Additional CSS classes for the tooltip container */
		class?: string;
	} & Omit<PopupOptions, "className" | "closeButton" | "closeOnClick">;
</script>

<script lang="ts">
	import { untrack } from "svelte";
	import { cn } from "$lib/utils.js";
	import { useMapLib, useMarkerContext } from "./context.js";
	import { portal } from "./portal.js";

	let { children, class: className, ...popupOptions }: MarkerTooltipProps = $props();

	const markerContext = useMarkerContext();
	const { marker } = markerContext;
	const { Popup } = useMapLib();
	const container = document.createElement("div");

	const tooltip = untrack(() =>
		new Popup({
			offset: 16,
			...popupOptions,
			closeOnClick: true,
			closeButton: false,
		}).setMaxWidth("none")
	);

	$effect(() => {
		const map = markerContext.map;
		if (!map) return;

		tooltip.setDOMContent(container);

		const handleMouseEnter = () => {
			tooltip.setLngLat(marker.getLngLat()).addTo(map);
		};
		const handleMouseLeave = () => tooltip.remove();

		const element = marker.getElement();
		element.addEventListener("mouseenter", handleMouseEnter);
		element.addEventListener("mouseleave", handleMouseLeave);

		return () => {
			element.removeEventListener("mouseenter", handleMouseEnter);
			element.removeEventListener("mouseleave", handleMouseLeave);
			tooltip.remove();
		};
	});

	// Sync tooltip options when they change.
	$effect(() => {
		const { offset, maxWidth } = popupOptions;
		tooltip.setOffset(offset ?? 16);
		if (maxWidth) {
			tooltip.setMaxWidth(maxWidth);
		}
	});
</script>

<div hidden>
	<div
		{@attach portal(container)}
		class={cn(
			"pointer-events-none rounded-md bg-foreground px-2 py-1 text-xs text-balance text-background shadow-md",
			"animate-in duration-200 ease-out fade-in-0 zoom-in-95",
			className
		)}
	>
		{@render children?.()}
	</div>
</div>
