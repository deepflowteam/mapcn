<script lang="ts" module>
	import type { Snippet } from "svelte";

	export type MarkerContentProps = {
		/** Custom marker content. Defaults to a blue dot if not provided */
		children?: Snippet;
		/** Additional CSS classes for the marker container */
		class?: string;
	};
</script>

<script lang="ts">
	import { cn } from "$lib/utils.js";
	import { useMarkerContext } from "./context.js";
	import { portal } from "./portal.js";

	let { children, class: className }: MarkerContentProps = $props();

	const { marker } = useMarkerContext();
</script>

<div hidden>
	<div {@attach portal(marker.getElement())} class={cn("relative cursor-pointer", className)}>
		{#if children}
			{@render children()}
		{:else}
			<div class="relative h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-lg"></div>
		{/if}
	</div>
</div>
