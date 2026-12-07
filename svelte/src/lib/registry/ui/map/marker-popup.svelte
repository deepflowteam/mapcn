<script lang="ts" module>
	import type { PopupOptions } from "maplibre-gl";
	import type { Snippet } from "svelte";

	export type MarkerPopupProps = {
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
	import { useMapLib, useMarkerContext } from "./context.js";
	import { portal } from "./portal.js";
	import PopupCloseButton from "./popup-close-button.svelte";

	let {
		children,
		class: className,
		closeButton = false,
		...popupOptions
	}: MarkerPopupProps = $props();

	const markerContext = useMarkerContext();
	const { marker } = markerContext;
	const { Popup } = useMapLib();
	const container = document.createElement("div");

	const popup = untrack(() =>
		new Popup({
			offset: 16,
			...popupOptions,
			closeButton: false,
		})
			.setMaxWidth("none")
			.setDOMContent(container)
	);

	$effect(() => {
		if (!markerContext.map) return;

		popup.setDOMContent(container);
		marker.setPopup(popup);

		return () => {
			marker.setPopup(null);
		};
	});

	// Sync popup options when they change.
	$effect(() => {
		const { offset, maxWidth } = popupOptions;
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
