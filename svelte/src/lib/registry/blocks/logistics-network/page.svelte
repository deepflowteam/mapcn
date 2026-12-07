<script lang="ts">
	import { SidebarInset, SidebarProvider } from "$lib/registry/ui/sidebar/index.js";
	import { hubs, routes, type Filter } from "./data.js";
	import FilterSidebar from "./components/filter-sidebar.svelte";
	import NetworkMap from "./components/network-map.svelte";

	let hidden = $state.raw<Set<Filter>>(new Set());

	function toggle(filter: Filter) {
		const next = new Set(hidden);
		if (next.has(filter)) next.delete(filter);
		else next.add(filter);
		hidden = next;
	}

	const visibleHubs = $derived(hubs.filter((hub) => !hidden.has(hub.region)));
	const visibleRoutes = $derived.by(() => {
		const visibleHubIds = new Set(visibleHubs.map((hub) => hub.id));
		return routes.filter(
			(route) =>
				!hidden.has(route.mode) &&
				!hidden.has(route.status) &&
				visibleHubIds.has(route.from) &&
				visibleHubIds.has(route.to)
		);
	});
</script>

<SidebarProvider>
	<FilterSidebar {hubs} {routes} {visibleRoutes} {hidden} onToggle={toggle} />
	<SidebarInset>
		<NetworkMap hubs={visibleHubs} routes={visibleRoutes} />
	</SidebarInset>
</SidebarProvider>
