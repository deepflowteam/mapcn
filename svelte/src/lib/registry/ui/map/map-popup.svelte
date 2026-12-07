<script lang="ts" module>
	import type { PopupOptions } from "maplibre-gl";
	import type { Snippet } from "svelte";

	export type MapPopupProps = {
		/** Longitude coordinate for popup position */
		longitude: number;
		/** Latitude coordinate for popup position */
		latitude: number;
		/** Callback when popup is closed */
		onClose?: () => void;
		/** Popup content */
		children?: Snippet;
		/** Additional CSS classes for the popup container */
		class?: string;
		/** Show a close button in the popup (default: false) */
		closeButton?: boolean;
	} & Omit<PopupOptions, "className" | "closeButton">;
</script>

<script lang="ts">
	import { untrack } from "svelte";
	import { cn } from "$lib/utils.js";
	import { useMap, useMapLib } from "./context.js";
	import { portal } from "./portal.js";
	import PopupCloseButton from "./popup-close-button.svelte";

	let {
		longitude,
		latitude,
		onClose,
		children,
		class: className,
		closeButton = false,
		...popupOptions
	}: MapPopupProps = $props();

	const mapContext = useMap();
	const { Popup } = useMapLib();
	const container = document.createElement("div");

	const popup = untrack(() =>
		new Popup({
			offset: 16,
			...popupOptions,
			closeButton: false,
		})
			.setMaxWidth("none")
			.setLngLat([longitude, latitude])
	);

	$effect(() => {
		const map = mapContext.map;
		if (!map) return;

		const onCloseProp = () => onClose?.();

		popup.on("close", onCloseProp);

		popup.setDOMContent(container);
		popup.addTo(map);

		return () => {
			popup.off("close", onCloseProp);
			if (popup.isOpen()) {
				popup.remove();
			}
		};
	});

	// Sync popup position and options when they change.
	$effect(() => {
		const { offset, maxWidth } = popupOptions;
		const current = popup.getLngLat();
		if (!current || current.lng !== longitude || current.lat !== latitude) {
			popup.setLngLat([longitude, latitude]);
		}
		popup.setOffset(offset ?? 16);
		if (maxWidth) {
			popup.setMaxWidth(maxWidth);
		}
	});
</script>

<div hidden>
	<div
		{@attach portal(container)}
		class={cn(
			"relative max-w-62 rounded-md border bg-popover p-3 text-popover-foreground shadow-md",
			"animate-in duration-200 ease-out fade-in-0 zoom-in-95",
			className
		)}
	>
		{#if closeButton}
			<PopupCloseButton onclick={() => popup.remove()} />
		{/if}
		{@render children?.()}
	</div>
</div>
