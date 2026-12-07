<script lang="ts">
	import { mode } from "mode-watcher";
	import Clock3Icon from "@lucide/svelte/icons/clock-3";
	import HouseIcon from "@lucide/svelte/icons/house";
	import StoreIcon from "@lucide/svelte/icons/store";
	import UtensilsIcon from "@lucide/svelte/icons/utensils";
	import TruckIcon from "@lucide/svelte/icons/truck";
	import UserRoundIcon from "@lucide/svelte/icons/user-round";

	import {
		Map,
		MapMarker,
		MapRoute,
		MarkerContent,
		RouteMarker,
		RouteProgress,
	} from "$lib/registry/ui/map/index.js";
	import { Badge } from "$lib/registry/ui/badge/index.js";
	import { Button } from "$lib/registry/ui/button/index.js";
	import * as Card from "$lib/registry/ui/card/index.js";
	import {
		buildRouteUrl,
		deliveryMeals,
		dropoff,
		mapView,
		pickup,
		progressFraction,
		routeStyle,
		type OsrmRouteData,
	} from "./data.js";

	function formatDistance(meters?: number) {
		if (meters === undefined) return "--";
		if (meters < 1000) return `${Math.round(meters)} m`;
		return `${(meters / 1000).toFixed(1)} km`;
	}

	function formatDuration(seconds?: number) {
		if (seconds === undefined) return "--";
		const minutes = Math.round(seconds / 60);
		if (minutes < 60) return `${minutes} min`;
		const hours = Math.floor(minutes / 60);
		const remainingMinutes = minutes % 60;
		return `${hours}h ${remainingMinutes}m`;
	}

	let routeData = $state.raw<OsrmRouteData | null>(null);
	let loading = $state(true);
	const remainingRouteColor = $derived(
		mode.current === "dark" ? routeStyle.remaining.color.dark : routeStyle.remaining.color.light
	);
	const remainingDuration = $derived(
		routeData ? routeData.duration * (1 - progressFraction) : undefined
	);
	const remainingDistance = $derived(
		routeData ? routeData.distance * (1 - progressFraction) : undefined
	);

	$effect(() => {
		async function fetchRoute() {
			loading = true;
			try {
				const response = await fetch(buildRouteUrl(pickup, dropoff));
				const data = await response.json();
				const route = data?.routes?.[0];
				if (!route?.geometry?.coordinates) return;

				routeData = {
					coordinates: route.geometry.coordinates as [number, number][],
					duration: route.duration as number,
					distance: route.distance as number,
				};
			} catch (error) {
				console.error("Failed to fetch route:", error);
			} finally {
				loading = false;
			}
		}

		fetchRoute();
	});
</script>

<div class="flex min-h-screen items-center justify-center p-8">
	<div class="mx-auto grid w-[1200px] rounded-xl border bg-sidebar md:grid-cols-[1.05fr_1fr]">
		<div class="flex flex-col p-5 md:p-6">
			<div class="space-y-1">
				<h3 class="text-2xl font-semibold tracking-tight">Track Delivery</h3>
				<p class="text-sm text-muted-foreground">Mon, Feb 10 · 2–3 PM</p>
			</div>

			<Card.Root class="mt-5">
				<Card.Header>
					<Card.Title class="font-medium">
						Order items ({deliveryMeals.length})
					</Card.Title>
				</Card.Header>
				<Card.Content class="space-y-5">
					{#each deliveryMeals as meal (meal.name)}
						<div class="flex items-center gap-3">
							<div class="grid size-8 place-items-center rounded-full bg-muted text-xs">
								<UtensilsIcon class="size-4 text-muted-foreground" />
							</div>
							<div class="min-w-4 flex-1">
								<p class="truncate pb-1 text-sm font-medium">
									{meal.name}
								</p>
								<p class="text-xs text-muted-foreground">
									{meal.price}
								</p>
							</div>
							<Badge variant="secondary" class="h-6 rounded-full px-2.5">
								x{meal.quantity}
							</Badge>
						</div>
					{/each}
					<div class="flex items-center justify-between border-t border-border/60 pt-3 text-sm">
						<span class="text-muted-foreground">Bundle total</span>
						<span class="font-medium">$189.00</span>
					</div>
				</Card.Content>
			</Card.Root>

			<div class="mt-4 grid gap-3 sm:grid-cols-2">
				<Card.Root>
					<Card.Content class="space-y-2">
						<p class="text-sm text-muted-foreground">Pickup confirmed</p>
						<p class="text-sm font-medium">Mon, Feb 10 at 1:48 PM</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Content class="space-y-2">
						<p class="text-sm text-muted-foreground">Remaining travel</p>
						<p class="flex items-baseline gap-1.5 text-sm font-medium">
							{formatDuration(remainingDuration)}
							<span class="font-normal text-muted-foreground">
								{formatDistance(remainingDistance)}
							</span>
						</p>
					</Card.Content>
				</Card.Root>
			</div>

			<div class="mt-6 flex flex-wrap items-center gap-2">
				<Button size="sm">
					<Clock3Icon />
					View timeline
				</Button>
				<Button variant="outline" size="sm">
					<UserRoundIcon />
					Contact courier
				</Button>
			</div>
		</div>

		<div
			class="relative h-[450px] overflow-hidden rounded-xl shadow-sm max-md:order-first md:h-full"
		>
			<Map
				{loading}
				bounds={mapView.bounds}
				fitBoundsOptions={{ padding: mapView.padding }}
				minZoom={mapView.minZoom}
				maxZoom={mapView.maxZoom}
			>
				<MapRoute
					id="delivery-route"
					coordinates={routeData?.coordinates ?? []}
					progress={progressFraction}
					color={remainingRouteColor}
					width={routeStyle.remaining.width}
					opacity={routeStyle.remaining.opacity}
					interactive={false}
				>
					<RouteProgress
						color={routeStyle.progress.color}
						width={routeStyle.progress.width}
						opacity={routeStyle.progress.opacity}
					/>

					<RouteMarker at="progress">
						<MarkerContent>
							<div
								class="relative grid size-9 place-items-center rounded-full shadow-md"
								style:background-color={routeStyle.progress.color}
							>
								<TruckIcon class="size-4 text-white" />
								<div
									class="absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 rounded-md border bg-popover px-2 py-1 text-xs font-medium whitespace-nowrap text-popover-foreground shadow-md"
								>
									{formatDuration(remainingDuration)} away
									<span
										class="absolute top-full left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-r border-b bg-popover"
									></span>
								</div>
							</div>
						</MarkerContent>
					</RouteMarker>
				</MapRoute>

				<MapMarker longitude={pickup.lng} latitude={pickup.lat}>
					<MarkerContent>
						<div class="grid size-7 place-items-center rounded-full bg-emerald-500 shadow-md">
							<StoreIcon class="size-3.5 text-white" />
						</div>
					</MarkerContent>
				</MapMarker>

				<MapMarker longitude={dropoff.lng} latitude={dropoff.lat}>
					<MarkerContent>
						<div class="grid size-7 place-items-center rounded-full bg-rose-500 shadow-md">
							<HouseIcon class="size-3.5 text-white" />
						</div>
					</MarkerContent>
				</MapMarker>
			</Map>
		</div>
	</div>
</div>
