<script lang="ts">
	import ClockIcon from "@lucide/svelte/icons/clock";
	import MapPinIcon from "@lucide/svelte/icons/map-pin";
	import PhoneIcon from "@lucide/svelte/icons/phone";
	import SearchIcon from "@lucide/svelte/icons/search";
	import type { Attachment } from "svelte/attachments";

	import * as Sidebar from "$lib/registry/ui/sidebar/index.js";
	import { Input } from "$lib/registry/ui/input/index.js";
	import { cn } from "$lib/utils.js";
	import type { Store } from "../data.js";

	interface StoreListProps {
		stores: Store[];
		query: string;
		onQueryChange: (value: string) => void;
		selectedId: string | null;
		onSelect: (id: string) => void;
	}

	let { stores, query, onQueryChange, selectedId, onSelect }: StoreListProps = $props();

	const itemRefs = new Map<string, HTMLButtonElement>();

	function itemRef(id: string): Attachment<HTMLButtonElement> {
		return (el) => {
			itemRefs.set(id, el);
			return () => {
				itemRefs.delete(id);
			};
		};
	}

	$effect(() => {
		if (!selectedId) return;
		itemRefs.get(selectedId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
	});
</script>

<Sidebar.Root collapsible="offcanvas">
	<Sidebar.Header class="gap-3 p-4">
		<div>
			<h2 class="text-lg font-semibold tracking-tight text-foreground">Find a store</h2>
			<p class="text-sm text-muted-foreground">
				{stores.length}
				{stores.length === 1 ? "location" : "locations"} near you
			</p>
		</div>
		<div class="relative">
			<SearchIcon class="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				value={query}
				oninput={(e) => onQueryChange(e.currentTarget.value)}
				placeholder="Search name or address"
				class="bg-background pl-8"
				aria-label="Search stores"
			/>
		</div>
	</Sidebar.Header>

	<Sidebar.Separator class="mx-0" />

	<Sidebar.Content>
		{#if stores.length === 0}
			<div class="p-6 text-center text-sm text-muted-foreground">No stores match your search.</div>
		{:else}
			<Sidebar.Group class="p-2">
				<Sidebar.Menu class="gap-1">
					{#each stores as store (store.id)}
						{@const active = store.id === selectedId}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={active} class="h-auto flex-col items-stretch gap-0 p-3">
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										{@attach itemRef(store.id)}
										onclick={() => onSelect(store.id)}
										aria-current={active}
									>
										<div class="flex items-center justify-between gap-2">
											<span class="font-medium text-foreground">
												{store.name}
											</span>
											<span
												class={cn(
													"flex items-center gap-1.5 text-xs font-medium",
													store.openNow ? "text-foreground" : "text-muted-foreground"
												)}
											>
												<span
													class={cn(
														"size-1.5 rounded-full",
														store.openNow ? "bg-emerald-500" : "bg-neutral-500"
													)}
												></span>
												{store.openNow ? "Open" : "Closed"}
											</span>
										</div>

										<div
											class="mt-2 space-y-1.5 text-xs font-normal text-muted-foreground tabular-nums"
										>
											<p class="flex items-center gap-1.5">
												<MapPinIcon class="size-3.5 shrink-0" />
												{store.address}, {store.neighborhood}
											</p>
											<p class="flex items-center gap-1.5">
												<ClockIcon class="size-3.5 shrink-0" />
												{store.hours}
											</p>
											<p class="flex items-center gap-1.5">
												<PhoneIcon class="size-3.5 shrink-0" />
												{store.phone}
											</p>
										</div>
									</button>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.Group>
		{/if}
	</Sidebar.Content>
</Sidebar.Root>
