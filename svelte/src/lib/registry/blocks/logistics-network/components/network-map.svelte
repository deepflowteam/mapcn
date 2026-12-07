<script lang="ts">
	import {
		Map,
		MapArc,
		MapControls,
		MapMarker,
		MarkerContent,
		MarkerTooltip,
	} from "$lib/registry/ui/map/index.js";
	import { SidebarTrigger } from "$lib/registry/ui/sidebar/index.js";
	import {
		modeConfig,
		networkBounds,
		regionLabels,
		statusConfig,
		type Hub,
		type Route,
	} from "../data.js";
	import { Separator } from "$lib/registry/ui/separator/index.js";

	interface NetworkMapProps {
		hubs: Hub[];
		routes: Route[];
	}

	let { hubs, routes }: NetworkMapProps = $props();

	const arcs = $derived.by(() => {
		const hubById: Record<string, Hub> = Object.fromEntries(hubs.map((hub) => [hub.id, hub]));
		return routes.flatMap((route) => {
			const fromHub = hubById[route.from];
			const toHub = hubById[route.to];
			if (!fromHub || !toHub) return [];
			return [
				{
					id: `${route.from}-${route.to}`,
					from: [fromHub.lng, fromHub.lat] as [number, number],
					to: [toHub.lng, toHub.lat] as [number, number],
					color:
						route.status === "delayed" ? statusConfig.delayed.color : modeConfig[route.mode].color,
				},
			];
		});
	});
</script>

{#snippet MapControlsCard()}
	<div
		class="absolute top-4 left-4 z-20 flex items-center gap-3 rounded-lg border border-border/40 bg-background/70 px-2.5 py-1.5 backdrop-blur-sm"
	>
		<SidebarTrigger />
		<Separator orientation="vertical" class="h-4!" />
		<div class="flex items-center gap-3 text-xs">
			<div class="flex items-center gap-1.5">
				<span class="h-0.5 w-4 shrink-0 rounded-full" style:background-color={modeConfig.air.color}
				></span>
				<span>{modeConfig.air.label}</span>
			</div>
			<div class="flex items-center gap-1.5">
				<span
					class="h-0.5 w-4 shrink-0 rounded-full"
					style:background-color={modeConfig.ground.color}
				></span>
				<span>{modeConfig.ground.label}</span>
			</div>
			<div class="flex items-center gap-1.5">
				<span
					class="h-0.5 w-4 shrink-0 rounded-full"
					style:background-color={statusConfig.delayed.color}
				></span>
				<span>{statusConfig.delayed.label}</span>
			</div>
			<Separator orientation="vertical" class="h-4!" />
			<div class="flex items-center gap-1.5">
				<div class="size-2.5 shrink-0 rounded-full border border-white bg-blue-500 shadow-sm"></div>
				<span>Hub</span>
			</div>
		</div>
	</div>
{/snippet}

<div class="relative h-full">
	{@render MapControlsCard()}

	<Map
		bounds={networkBounds}
		fitBoundsOptions={{
			padding: { top: 80, bottom: 40, left: 40, right: 40 },
		}}
		projection={{ type: "globe" }}
	>
		<MapControls />
		<MapArc
			data={arcs}
			curvature={0.3}
			paint={{
				"line-color": ["get", "color"],
				"line-width": 2,
				"line-opacity": 0.65,
			}}
			interactive={false}
		/>

		{#each hubs as hub (hub.id)}
			<MapMarker longitude={hub.lng} latitude={hub.lat}>
				<MarkerContent>
					<div class="size-3 rounded-full border-2 border-white bg-blue-500 shadow-md"></div>
				</MarkerContent>
				<MarkerTooltip offset={16} class="border bg-background px-2.5 py-1.5 text-foreground">
					<p class="font-medium">{hub.city}</p>
					<p class="mt-1 text-muted-foreground">
						{hub.shipments.toLocaleString()} shipments<span class="mx-1">•</span>{regionLabels[
							hub.region
						]}
					</p>
				</MarkerTooltip>
			</MapMarker>
		{/each}
	</Map>
</div>
