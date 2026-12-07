<script lang="ts">
	import XIcon from "@lucide/svelte/icons/x";

	let { onclick }: { onclick: () => void } = $props();
</script>

<button
	type="button"
	{onclick}
	aria-label="Close popup"
	class="absolute top-1 right-1 z-10 inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-foreground transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
>
	<XIcon class="size-3.5" />
</button>
