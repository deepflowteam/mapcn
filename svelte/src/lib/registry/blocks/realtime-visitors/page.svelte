<script lang="ts">
	import VisitorGlobe from "./components/visitor-globe.svelte";
	import VisitorPanel from "./components/visitor-panel.svelte";
	import { getSnapshot, UPDATE_INTERVAL_MS } from "./data.js";

	let updates = $state(0);
	let selectedCode = $state<string | null>(null);

	const { visitorCount, eventCount, countries, sources } = $derived(getSnapshot(updates));

	$effect(() => {
		const interval = setInterval(() => (updates += 1), UPDATE_INTERVAL_MS);
		return () => clearInterval(interval);
	});

	const toggleCountry = (code: string) => (selectedCode = selectedCode === code ? null : code);
</script>

<div class="flex min-h-screen items-center justify-center p-4">
	<div
		class="flex w-full max-w-6xl flex-col overflow-hidden rounded-xl border bg-card text-card-foreground md:h-[580px] md:flex-row"
	>
		<div class="relative h-[424px] min-w-0 pt-20 md:h-auto md:flex-1 md:pt-0">
			<VisitorGlobe {countries} {selectedCode} onSelect={toggleCountry} />

			<div class="pointer-events-none absolute top-5 left-5">
				<p class="flex items-center gap-2 text-xs text-muted-foreground">
					<span class="size-1.5 rounded-full bg-emerald-500"></span>
					Active visitors
				</p>
				<p class="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
					{visitorCount}
				</p>
			</div>
		</div>

		<VisitorPanel {eventCount} {countries} {sources} {selectedCode} onSelect={toggleCountry} />
	</div>
</div>
