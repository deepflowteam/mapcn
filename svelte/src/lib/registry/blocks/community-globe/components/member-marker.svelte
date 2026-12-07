<script lang="ts">
	import MoonIcon from "@lucide/svelte/icons/moon";

	import { MapMarker, MarkerContent, MarkerTooltip, useMap } from "$lib/registry/ui/map/index.js";
	import { mapView, type Member, type MemberGroup } from "../data.js";
	import MemberAvatar from "./member-avatar.svelte";

	interface MemberMarkerProps {
		group: MemberGroup;
		selectedId?: string;
		onSelect: (member: Member) => void;
	}

	let { group, selectedId, onSelect }: MemberMarkerProps = $props();

	const mapContext = useMap();
	const lead = $derived(group.members[0]);
	const count = $derived(group.members.length);

	const handleClick = () => {
		const map = mapContext.map;
		if (!map || count === 1 || map.getZoom() >= mapView.maxZoom) {
			onSelect(lead);
			return;
		}
		map.flyTo({
			center: [group.lng, group.lat],
			zoom: Math.min(map.getZoom() + 2, mapView.maxZoom),
		});
	};
</script>

<MapMarker longitude={group.lng} latitude={group.lat} opacityWhenCovered={0} onClick={handleClick}>
	<MarkerContent>
		<div class="relative transition-transform hover:scale-110">
			<MemberAvatar
				member={lead}
				alt={lead.name}
				dimmed={!lead.awake}
				class="size-9 shadow-md ring-2 ring-background"
			/>
			{#if count > 1}
				<span
					class="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-foreground text-[10px] font-medium text-background tabular-nums ring-2 ring-background"
				>
					{count}
				</span>
			{:else if !lead.awake}
				<span
					class="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-background text-muted-foreground"
				>
					<MoonIcon class="size-2.5 fill-current" />
				</span>
			{/if}
		</div>
	</MarkerContent>
	{#if count > 1 || lead.id !== selectedId}
		<MarkerTooltip offset={26} class="min-w-36 border bg-popover p-2 text-popover-foreground">
			<div class="space-y-1.5">
				{#each group.members as member (member.id)}
					<div class="text-[11px]">
						<div class="flex items-center justify-between gap-3">
							<span class="font-medium">{member.name}</span>
							{#if !member.awake}
								<MoonIcon class="size-2.5 text-muted-foreground" />
							{/if}
						</div>
						<div class="mt-0.5 flex items-center justify-between gap-3 text-muted-foreground">
							<span>{member.city}</span>
							<span class="tabular-nums">{member.localTime}</span>
						</div>
					</div>
				{/each}
			</div>
		</MarkerTooltip>
	{/if}
</MapMarker>
