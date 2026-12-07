<script lang="ts">
	import { cn } from "$lib/utils.js";
	import { getNetworkSummary, statusMeta, type EdgeNode } from "../data.js";

	interface StatusSidebarProps {
		nodes: EdgeNode[];
	}

	let { nodes }: StatusSidebarProps = $props();

	const summary = $derived(getNetworkSummary(nodes));
	const summaryMeta = $derived(statusMeta[summary.status]);
</script>

<div class="flex w-56 shrink-0 flex-col overflow-hidden border-r bg-card">
	<div class="border-b p-3">
		<p class="text-sm font-semibold text-foreground">Edge Network</p>

		<div class="mt-2 flex items-center gap-1.5">
			<span class={cn("size-2 rounded-full", summaryMeta.dot)}></span>
			<span class={cn("text-xs font-medium", summaryMeta.text)}>
				{summary.label}
			</span>
		</div>

		<div class="mt-3 grid grid-cols-2 gap-2">
			<div class="rounded-md border bg-background/60 p-2">
				<p class="text-[10px] tracking-wide text-muted-foreground uppercase">Uptime</p>
				<p class="text-sm font-semibold text-foreground tabular-nums">
					{summary.avgUptime.toFixed(2)}%
				</p>
			</div>
			<div class="rounded-md border bg-background/60 p-2">
				<p class="text-[10px] tracking-wide text-muted-foreground uppercase">Edges up</p>
				<p class="text-sm font-semibold text-foreground tabular-nums">
					{summary.operational}<span class="font-normal text-muted-foreground">
						/{summary.total}
					</span>
				</p>
			</div>
		</div>
	</div>

	<ul class="flex-1 divide-y overflow-y-auto">
		{#each nodes as node (node.id)}
			{@const meta = statusMeta[node.status]}
			<li class="flex items-center gap-2.5 px-3 py-2">
				<span class={cn("size-2 shrink-0 rounded-full", meta.dot)}></span>

				<div class="min-w-0 flex-1">
					<p class="truncate text-xs font-medium text-foreground">
						{node.city}
					</p>
					<p class="truncate text-[10px] text-muted-foreground">
						{node.region}
					</p>
				</div>

				<div class="flex shrink-0 flex-col items-end">
					<span class="font-mono text-[10px] text-muted-foreground uppercase">
						{node.id}
					</span>
					<span class="font-mono text-[10px] text-foreground tabular-nums">
						{node.status === "down" ? "—" : `${node.latency}ms`}
					</span>
				</div>
			</li>
		{/each}
	</ul>
</div>
