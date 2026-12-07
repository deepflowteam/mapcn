<script lang="ts">
	import * as Card from "$lib/registry/ui/card/index.js";
	import { type BreakdownRow } from "../data.js";

	interface BreakdownCardProps {
		title: string;
		label: string;
		rows: BreakdownRow[];
	}

	let { title, label, rows }: BreakdownCardProps = $props();

	const maxRowValue = $derived(rows.length > 0 ? Math.max(...rows.map((row) => row.value)) : 0);
</script>

<Card.Root class="gap-2">
	<Card.Header>
		<Card.Title class="text-sm font-medium">{title}</Card.Title>
	</Card.Header>

	<Card.Content>
		<div
			class="mb-2 flex items-center justify-between text-[11px] tracking-wider text-muted-foreground uppercase"
		>
			<span>{label}</span>
			<span>Visitors</span>
		</div>
		<div class="space-y-1.5">
			{#each rows as row (row.label)}
				{@const pct = maxRowValue ? (row.value / maxRowValue) * 100 : 0}
				<div
					class="relative flex items-center justify-between overflow-hidden rounded-md px-2 py-1.5 text-xs"
				>
					<div
						class="absolute inset-y-0 left-0 rounded-md bg-chart-2/20"
						style:width="{pct}%"
						aria-hidden="true"
					></div>
					<span class="relative truncate pr-2 text-foreground/90">
						{row.label}
					</span>
					<span class="relative font-medium text-foreground tabular-nums">
						{row.value.toLocaleString()}
					</span>
				</div>
			{/each}
		</div>
	</Card.Content>
</Card.Root>
