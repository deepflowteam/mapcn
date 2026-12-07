<script lang="ts">
	import type { Snippet } from "svelte";
	import {
		Sidebar,
		SidebarContent,
		SidebarGroup,
		SidebarGroupContent,
		SidebarGroupLabel,
		SidebarHeader,
		SidebarMenu,
		SidebarMenuBadge,
		SidebarMenuButton,
		SidebarMenuItem,
		SidebarSeparator,
	} from "$lib/registry/ui/sidebar/index.js";
	import MapPinIcon from "@lucide/svelte/icons/map-pin";
	import NetworkIcon from "@lucide/svelte/icons/network";
	import PlaneIcon from "@lucide/svelte/icons/plane";
	import TruckIcon from "@lucide/svelte/icons/truck";
	import { cn } from "$lib/utils.js";
	import { regionLabels, statusConfig, type Filter, type Hub, type Route } from "../data.js";

	interface FilterSidebarProps {
		hubs: Hub[];
		routes: Route[];
		visibleRoutes: Route[];
		hidden: Set<Filter>;
		onToggle: (filter: Filter) => void;
	}

	let { hubs, routes, visibleRoutes, hidden, onToggle }: FilterSidebarProps = $props();

	const totalShipments = $derived(visibleRoutes.reduce((s, r) => s + r.shipments, 0));
	const onTimeShipments = $derived(
		visibleRoutes.filter((r) => r.status === "active").reduce((s, r) => s + r.shipments, 0)
	);
	const delayedShipments = $derived(totalShipments - onTimeShipments);
	const onTimeRate = $derived(
		totalShipments ? Math.round((onTimeShipments / totalShipments) * 100) : 0
	);
	const activeCount = $derived(routes.filter((r) => r.status === "active").length);
	const delayedCount = $derived(routes.filter((r) => r.status === "delayed").length);
	const airRouteCount = $derived(routes.filter((r) => r.mode === "air").length);
	const groundRouteCount = $derived(routes.filter((r) => r.mode === "ground").length);
	const statusSegments = $derived(
		(
			[
				["active", onTimeShipments],
				["delayed", delayedShipments],
			] as const
		).filter(([, value]) => value > 0)
	);

	const statuses = ["active", "delayed"] as const;
	const regions = ["west", "midwest", "south", "northeast"] as const;
</script>

{#snippet Stat({ label, value }: { label: string; value: number | string })}
	<div class="flex flex-col gap-1">
		<dt class="text-xs text-muted-foreground">{label}</dt>
		<dd class="text-lg font-medium tabular-nums">{value}</dd>
	</div>
{/snippet}

{#snippet plane()}
	<PlaneIcon />
{/snippet}

{#snippet truck()}
	<TruckIcon />
{/snippet}

{#snippet mapPin()}
	<MapPinIcon />
{/snippet}

{#snippet FilterItem({
	label,
	count,
	hidden,
	onToggle,
	children,
}: {
	label: string;
	count: number;
	hidden: boolean;
	onToggle: () => void;
	children: Snippet;
})}
	<SidebarMenuItem class={cn("transition-opacity", hidden && "opacity-50")}>
		<SidebarMenuButton aria-pressed={!hidden} onclick={onToggle}>
			{@render children()}
			<span>{label}</span>
		</SidebarMenuButton>
		<SidebarMenuBadge>{count}</SidebarMenuBadge>
	</SidebarMenuItem>
{/snippet}

<Sidebar collapsible="offcanvas">
	<SidebarHeader class="p-4">
		<div class="flex items-center gap-2">
			<div
				class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
			>
				<NetworkIcon class="size-4" />
			</div>
			<div class="flex flex-col gap-0.5 leading-none">
				<span class="text-sm font-medium">Logistics Network</span>
				<span class="text-xs text-muted-foreground">Domestic Routes</span>
			</div>
		</div>
	</SidebarHeader>

	<SidebarSeparator class="mx-0" />

	<SidebarContent>
		<SidebarGroup class="gap-3 px-4 pt-4 pb-2">
			<dl class="grid grid-cols-2 gap-4">
				{@render Stat({ label: "Shipments", value: totalShipments.toLocaleString() })}
				{@render Stat({ label: "On time", value: `${onTimeRate}%` })}
			</dl>
			<div class="flex h-1 gap-0.5">
				{#each statusSegments as [status, value] (status)}
					<span
						class="rounded-full"
						style:flex-grow={value}
						style:background-color={statusConfig[status].color}
					></span>
				{/each}
			</div>
		</SidebarGroup>

		<SidebarGroup>
			<SidebarGroupLabel>Transport Mode</SidebarGroupLabel>
			<SidebarGroupContent>
				<SidebarMenu>
					{@render FilterItem({
						label: "Air Freight",
						count: airRouteCount,
						hidden: hidden.has("air"),
						onToggle: () => onToggle("air"),
						children: plane,
					})}
					{@render FilterItem({
						label: "Ground",
						count: groundRouteCount,
						hidden: hidden.has("ground"),
						onToggle: () => onToggle("ground"),
						children: truck,
					})}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>

		<SidebarGroup>
			<SidebarGroupLabel>Status</SidebarGroupLabel>
			<SidebarGroupContent>
				<SidebarMenu>
					{#each statuses as status (status)}
						{#snippet dot()}
							<span class="flex size-4 items-center justify-center">
								<span
									class="size-2 rounded-full"
									style:background-color={statusConfig[status].color}
								></span>
							</span>
						{/snippet}
						{@render FilterItem({
							label: statusConfig[status].label,
							count: status === "active" ? activeCount : delayedCount,
							hidden: hidden.has(status),
							onToggle: () => onToggle(status),
							children: dot,
						})}
					{/each}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>

		<SidebarGroup>
			<SidebarGroupLabel>Region</SidebarGroupLabel>
			<SidebarGroupContent>
				<SidebarMenu>
					{#each regions as region (region)}
						{@render FilterItem({
							label: regionLabels[region],
							count: hubs.filter((h) => h.region === region).length,
							hidden: hidden.has(region),
							onToggle: () => onToggle(region),
							children: mapPin,
						})}
					{/each}
				</SidebarMenu>
			</SidebarGroupContent>
		</SidebarGroup>
	</SidebarContent>
</Sidebar>
