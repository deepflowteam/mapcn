<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "$lib/utils.js";

	let {
		onclick,
		label,
		children,
		disabled = false,
	}: {
		onclick: () => void;
		label: string;
		children: Snippet;
		disabled?: boolean;
	} = $props();
</script>

<button
	{onclick}
	aria-label={label}
	type="button"
	class={cn(
		"flex size-8 items-center justify-center transition-colors",
		"first:rounded-t-md last:rounded-b-md",
		"hover:bg-accent dark:hover:bg-accent/40",
		"focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
		"disabled:pointer-events-none disabled:opacity-50"
	)}
	{disabled}
>
	{@render children()}
</button>
