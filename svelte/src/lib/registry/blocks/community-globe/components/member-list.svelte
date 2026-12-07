<script lang="ts">
	import MoonIcon from "@lucide/svelte/icons/moon";

	import type { Member } from "../data.js";
	import MemberAvatar from "./member-avatar.svelte";

	interface MemberListProps {
		members: Member[];
		selectedId?: string;
		onSelect: (member: Member) => void;
	}

	let { members, selectedId, onSelect }: MemberListProps = $props();

	let listRef = $state<HTMLUListElement | null>(null);
	let selectedRef = $state<HTMLButtonElement | null>(null);
	const memberCount = $derived(members.length);

	// Only the selected row binds to `selectedRef`, like a conditional React ref.
	function selectedRow(node: HTMLButtonElement) {
		selectedRef = node;
		return () => {
			if (selectedRef === node) selectedRef = null;
		};
	}

	$effect(() => {
		void selectedId;
		void memberCount;
		const list = listRef;
		const row = selectedRef;
		if (!list || !row) return;

		const listRect = list.getBoundingClientRect();
		const rowRect = row.getBoundingClientRect();
		if (rowRect.top < listRect.top) {
			list.scrollTop -= listRect.top - rowRect.top;
		} else if (rowRect.bottom > listRect.bottom) {
			list.scrollTop += rowRect.bottom - listRect.bottom;
		}
	});
</script>

<ul bind:this={listRef} class="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
	{#each members as member (member.id)}
		<li>
			<button
				{@attach member.id === selectedId ? selectedRow : undefined}
				type="button"
				onclick={() => onSelect(member)}
				aria-pressed={member.id === selectedId}
				class="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted aria-pressed:bg-muted"
			>
				<MemberAvatar {member} dimmed={!member.awake} />
				<div class="min-w-0 flex-1">
					<p class="truncate text-xs font-medium text-foreground">
						{member.name}
					</p>
					<p class="truncate text-[11px] text-muted-foreground">
						{member.city}
					</p>
				</div>
				<div
					class="flex shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums"
				>
					{#if !member.awake}
						<MoonIcon class="size-2.5" />
					{/if}
					{member.localTime}
				</div>
			</button>
		</li>
	{/each}
</ul>
