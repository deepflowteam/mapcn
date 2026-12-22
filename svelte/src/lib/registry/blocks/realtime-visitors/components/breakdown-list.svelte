<script lang="ts" module>
	interface BreakdownRow {
		id: string;
		label: string;
		image?: string;
		visitors: number;
	}

	interface BreakdownListProps {
		rows: BreakdownRow[];
		selectedId?: string | null;
		onSelect?: (id: string) => void;
	}

	const ROW_CLASS =
		"group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2.5 text-left text-sm";
</script>

<script lang="ts">
	import { cn } from "$lib/utils.js";

	let { rows, selectedId, onSelect }: BreakdownListProps = $props();

	const highest = $derived(Math.max(1, ...rows.map(({ visitors }) => visitors)));
</script>

{#snippet content({ label, image, visitors }: BreakdownRow)}
	<span
		class="absolute inset-y-0 left-0 rounded-md bg-chart-2/20 transition-[width] duration-500 group-aria-pressed:bg-chart-2/40"
		style:width="{(visitors / highest) * 100}%"
		aria-hidden="true"
	></span>
	{#if image}
		<img
			src={image}
			alt=""
			draggable={false}
			class="relative h-3 w-4 rounded-[2px] ring-1 ring-foreground/10"
		/>
	{/if}
	<span class="relative flex-1 truncate">{label}</span>
	<span class="relative font-medium tabular-nums">{visitors}</span>
{/snippet}

<ul class="no-scrollbar h-80 scroll-fade space-y-1.5 overflow-y-auto md:h-full">
	{#each rows as row (row.id)}
		<li>
			{#if onSelect}
				<button
					type="button"
					onclick={() => onSelect(row.id)}
					aria-pressed={row.id === selectedId}
					class={cn(
						ROW_CLASS,
						"outline-none hover:bg-chart-2/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-pressed:bg-chart-2/15"
					)}
				>
					{@render content(row)}
				</button>
			{:else}
				<div class={ROW_CLASS}>{@render content(row)}</div>
			{/if}
		</li>
	{/each}
</ul>
