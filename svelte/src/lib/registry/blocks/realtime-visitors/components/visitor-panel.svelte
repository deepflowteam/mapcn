<script lang="ts">
	import { Separator } from "$lib/registry/ui/separator/index.js";
	import * as Tabs from "$lib/registry/ui/tabs/index.js";
	import { getFlagUrl, type Country, type Source } from "../data.js";
	import BreakdownList from "./breakdown-list.svelte";

	interface VisitorPanelProps {
		eventCount: number;
		countries: Country[];
		sources: Source[];
		selectedCode: string | null;
		onSelect: (code: string) => void;
	}

	let { eventCount, countries, sources, selectedCode, onSelect }: VisitorPanelProps = $props();
</script>

{#snippet stat(label: string, value: number)}
	<div>
		<dt class="text-xs text-muted-foreground">{label}</dt>
		<dd class="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
			{value}
		</dd>
	</div>
{/snippet}

<div class="flex min-h-0 flex-col p-5 md:w-96">
	<dl class="grid grid-cols-2 gap-4">
		{@render stat("Events", eventCount)}
		{@render stat("Countries", countries.length)}
	</dl>

	<Separator class="my-5" />

	<Tabs.Root value="country" class="min-h-0 flex-1 gap-4">
		<div class="flex items-center justify-between">
			<Tabs.List>
				<Tabs.Trigger value="country">Country</Tabs.Trigger>
				<Tabs.Trigger value="source">Source</Tabs.Trigger>
			</Tabs.List>
			<span class="pr-2.5 text-xs text-muted-foreground">Active visitors</span>
		</div>

		<Tabs.Content value="country" class="min-h-0">
			<BreakdownList
				rows={countries.map(({ code, name, visitors }) => ({
					id: code,
					label: name,
					image: getFlagUrl(code),
					visitors,
				}))}
				selectedId={selectedCode}
				{onSelect}
			/>
		</Tabs.Content>
		<Tabs.Content value="source" class="min-h-0">
			<BreakdownList
				rows={sources.map(({ name, visitors }) => ({
					id: name,
					label: name,
					visitors,
				}))}
			/>
		</Tabs.Content>
	</Tabs.Root>

	<p class="mt-4 text-xs leading-relaxed text-muted-foreground">
		Active in the last 5 minutes. Pick a country to locate it.
	</p>
</div>
