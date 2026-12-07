<script lang="ts">
	import { cn } from "$lib/utils.js";
	import { MapMarker, MarkerContent, MarkerTooltip } from "$lib/registry/ui/map/index.js";
	import { statusMeta, type EdgeNode } from "../data.js";

	interface EdgeNodeMarkerProps {
		node: EdgeNode;
	}

	let { node }: EdgeNodeMarkerProps = $props();

	const meta = $derived(statusMeta[node.status]);
</script>

<MapMarker longitude={node.lng} latitude={node.lat}>
	<MarkerContent>
		<div class="group flex size-4 items-center justify-center">
			<span
				class={cn(
					"inline-flex size-2 rounded-full transition-transform group-hover:scale-125",
					meta.dot
				)}
			></span>
		</div>
	</MarkerContent>
	<MarkerTooltip offset={10} class="min-w-28 border bg-popover p-2 text-popover-foreground">
		<div class="flex items-center gap-1.5">
			<span class={cn("size-1.5 rounded-full", meta.dot)}></span>
			<span class="text-[11px] font-medium">{node.city}</span>
			<span class="ml-auto font-mono text-[11px] text-muted-foreground uppercase">
				{node.id}
			</span>
		</div>
		<div class="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
			<span>{node.status === "down" ? "—" : `${node.latency} ms`}</span>
			<span class="tabular-nums">{node.uptime.toFixed(2)}%</span>
		</div>
	</MarkerTooltip>
</MapMarker>
