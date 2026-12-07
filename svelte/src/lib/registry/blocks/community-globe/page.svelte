<script lang="ts" module>
	import type { Member, MemberGroup } from "./data.js";

	type Filter = "all" | "awake";

	const GLOBE_PROJECTION = { type: "globe" };
	const MARKER_SPACING_PX = 60;
	const WORLD_SIZE_PX = 512;
	const HIDE_COVERED_CLASS =
		"[&_.maplibregl-marker[style*='opacity:_0;']]:pointer-events-none [&_.maplibregl-popup[style*='opacity:_0;']_*]:pointer-events-none!";

	function groupMembers(items: Member[], zoom: number) {
		const spacing = (MARKER_SPACING_PX / (WORLD_SIZE_PX * 2 ** zoom)) * 360;
		const groups: MemberGroup[] = [];

		for (const member of items) {
			const group = groups.find(({ lng, lat }) => {
				const dx = (member.lng - lng) * Math.cos((lat * Math.PI) / 180);
				return Math.hypot(dx, member.lat - lat) < spacing;
			});

			if (!group) {
				groups.push({ lng: member.lng, lat: member.lat, members: [member] });
				continue;
			}

			const count = group.members.push(member);
			group.lng += (member.lng - group.lng) / count;
			group.lat += (member.lat - group.lat) / count;
		}

		return groups;
	}
</script>

<script lang="ts">
	import type * as MapLibreGL from "maplibre-gl";

	import * as Tabs from "$lib/registry/ui/tabs/index.js";
	import { Map, MapControls, MapGeoJSON, MapPopup } from "$lib/registry/ui/map/index.js";
	import MemberAvatar from "./components/member-avatar.svelte";
	import MemberList from "./components/member-list.svelte";
	import MemberMarker from "./components/member-marker.svelte";
	import { mapView, members, WORLD_GEOJSON } from "./data.js";

	const awakeMembers = members.filter((member) => member.awake);

	let map = $state.raw<MapLibreGL.Map | null>(null);
	let filter = $state<Filter>("all");
	let zoom = $state(mapView.zoom);
	let selectedId = $state<string | null>(null);

	const visibleMembers = $derived(filter === "awake" ? awakeMembers : members);

	const groups = $derived(groupMembers(visibleMembers, zoom));

	const selected = $derived(visibleMembers.find((member) => member.id === selectedId));
	$effect(() => {
		if (selectedId && !selected) selectedId = null;
	});

	const handleSelect = (member: Member) => {
		selectedId = member.id;
		map?.flyTo({
			center: [member.lng, member.lat],
			zoom: mapView.maxZoom,
		});
	};
</script>

<div class="flex h-dvh flex-col-reverse bg-background md:flex-row">
	<aside
		class="flex h-1/2 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:h-auto md:w-72 md:border-r"
	>
		<div class="p-3">
			<p class="text-sm font-medium text-foreground">Community</p>
			<p class="mt-0.5 text-xs text-muted-foreground tabular-nums">
				{members.length} members, {awakeMembers.length} awake
			</p>
			<Tabs.Root value={filter} onValueChange={(value) => (filter = value as Filter)} class="mt-3">
				<Tabs.List class="w-full">
					<Tabs.Trigger value="all">All</Tabs.Trigger>
					<Tabs.Trigger value="awake">Awake</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		</div>
		<MemberList members={visibleMembers} selectedId={selected?.id} onSelect={handleSelect} />
	</aside>

	<div class="relative min-h-0 min-w-0 flex-1">
		<Map
			bind:map
			blank
			projection={GLOBE_PROJECTION}
			center={mapView.center}
			zoom={mapView.zoom}
			minZoom={mapView.minZoom}
			maxZoom={mapView.maxZoom}
			class={HIDE_COVERED_CLASS}
			onViewportChange={(viewport) => (zoom = Math.round(viewport.zoom * 2) / 2)}
		>
			<MapGeoJSON data={WORLD_GEOJSON} linePaint={false} />

			{#each groups as group (group.members[0].id)}
				<MemberMarker {group} selectedId={selected?.id} onSelect={handleSelect} />
			{/each}

			{#if selected}
				{#key selected.id}
					<MapPopup
						longitude={selected.lng}
						latitude={selected.lat}
						offset={20}
						closeButton
						closeOnClick={false}
						focusAfterOpen={false}
						locationOccludedOpacity={0}
						onClose={() => (selectedId = null)}
						class="pr-8"
					>
						<div class="flex items-center gap-2.5">
							<MemberAvatar member={selected} />
							<div>
								<p class="text-xs font-medium">{selected.name}</p>
								<p class="text-[11px] text-muted-foreground">
									{selected.city}
								</p>
							</div>
						</div>
						<p class="mt-2 text-[11px] text-muted-foreground tabular-nums">
							{selected.localTime} local, {selected.awake ? "awake" : "asleep"}
						</p>
					</MapPopup>
				{/key}
			{/if}

			<MapControls class="bottom-2" />
		</Map>
	</div>
</div>
