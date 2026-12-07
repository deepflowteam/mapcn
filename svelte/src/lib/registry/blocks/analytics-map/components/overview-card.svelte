<script lang="ts">
	import * as Card from "$lib/registry/ui/card/index.js";
	import { ChartContainer } from "$lib/registry/ui/chart/index.js";
	import TrendingUpIcon from "@lucide/svelte/icons/trending-up";
	import { curveNatural } from "d3-shape";
	import { Area, Chart, Layer, LinearGradient, PieChart, Spline } from "layerchart";
	import {
		deviceCategoryChartConfig,
		deviceCategoryData,
		usersPerDay,
		usersPerDayChartConfig,
	} from "../data.js";
</script>

{#snippet metricChart()}
	<ChartContainer config={usersPerDayChartConfig} class="aspect-auto h-14 w-full">
		<Chart
			data={usersPerDay}
			x={(d: (typeof usersPerDay)[number]) => Number(d.day)}
			y="users"
			yDomain={[0, null]}
			yNice
			padding={5}
		>
			<Layer type="svg">
				<LinearGradient vertical>
					{#snippet stopsContent()}
						<stop offset="0%" stop-color="var(--color-users)" stop-opacity={0.4} />
						<stop offset="100%" stop-color="var(--color-users)" stop-opacity={0} />
					{/snippet}
					{#snippet children({ gradient })}
						<Area curve={curveNatural} fill={gradient} fillOpacity={0.6} />
						<Spline curve={curveNatural} stroke="var(--color-users)" strokeWidth={1.5} />
					{/snippet}
				</LinearGradient>
			</Layer>
		</Chart>
	</ChartContainer>
{/snippet}

<Card.Root class="absolute top-4 left-4 z-10 w-60 gap-1 bg-card/80 backdrop-blur-sm">
	<Card.Header>
		<div>
			<p class="pb-2 text-[10px] tracking-wider text-muted-foreground uppercase">
				Users in last 30 days
			</p>
			<p class="text-3xl leading-none font-semibold">17,234</p>
		</div>
	</Card.Header>

	<Card.Content>
		{@render metricChart()}
		<div class="mt-2 flex items-center gap-1.5 text-xs">
			<TrendingUpIcon class="size-3 text-foreground" />
			<span class="font-medium text-foreground">+12.5%</span>
			<span class="text-muted-foreground">vs previous 30 days</span>
		</div>

		<div class="mt-4 border-t border-border/60 pt-4 max-md:hidden">
			<p class="text-[10px] tracking-wider text-muted-foreground uppercase">
				Device category in last 30 days
			</p>

			<ChartContainer
				config={deviceCategoryChartConfig}
				class="mx-auto mt-3 aspect-square h-32 w-32"
			>
				<PieChart
					data={deviceCategoryData}
					key="name"
					value="value"
					c="fill"
					innerRadius={32}
					outerRadius={52}
					tooltipContext={false}
					props={{
						// Recharts' default: start at 3 o'clock, counter-clockwise, unsorted
						pie: { sort: null, startAngle: Math.PI / 2, endAngle: -Math.PI * 1.5 },
					}}
				/>
			</ChartContainer>

			<div class="mt-3 grid grid-cols-3 gap-2">
				{#each deviceCategoryData as device (device.name)}
					<div class="text-center">
						<p
							class="flex items-center justify-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase"
						>
							<span class="size-2 rounded-full" style:background-color={device.fill}></span>
							{device.name}
						</p>
						<p class="mt-1 leading-none font-medium text-foreground tabular-nums">
							{device.value}%
						</p>
					</div>
				{/each}
			</div>
		</div>
	</Card.Content>
</Card.Root>
