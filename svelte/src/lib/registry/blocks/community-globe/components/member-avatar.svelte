<script lang="ts">
	import { cn } from "$lib/utils.js";
	import { getAvatarUrl, type Member } from "../data.js";

	interface MemberAvatarProps {
		member: Member;
		alt?: string;
		dimmed?: boolean;
		class?: string;
	}

	let { member, alt = "", dimmed, class: className }: MemberAvatarProps = $props();

	let failed = $state(false);

	function getInitials(name: string) {
		return name
			.split(" ")
			.map((part) => part[0])
			.slice(0, 2)
			.join("");
	}
</script>

<div
	class={cn(
		"flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-medium text-muted-foreground",
		dimmed && "opacity-70",
		className
	)}
>
	{#if failed}
		{getInitials(member.name)}
	{:else}
		<img
			src={getAvatarUrl(member.id)}
			{alt}
			draggable={false}
			onerror={() => (failed = true)}
			class="size-full object-cover"
		/>
	{/if}
</div>
