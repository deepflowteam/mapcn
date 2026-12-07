<script lang="ts" module>
	export type MapControlsProps = {
		/** Position of the controls on the map (default: "bottom-right") */
		position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
		/** Show zoom in/out buttons (default: true) */
		showZoom?: boolean;
		/** Show compass button to reset bearing (default: false) */
		showCompass?: boolean;
		/** Show locate button to find user's location (default: false) */
		showLocate?: boolean;
		/** Show fullscreen toggle button (default: false) */
		showFullscreen?: boolean;
		/** Additional CSS classes for the controls container */
		class?: string;
		/** Callback with user coordinates when located */
		onLocate?: (coords: { longitude: number; latitude: number }) => void;
	};

	const positionClasses = {
		"top-left": "top-2 left-2",
		"top-right": "top-2 right-2",
		"bottom-left": "bottom-2 left-2",
		"bottom-right": "bottom-10 right-2",
	};
</script>

<script lang="ts">
	import LoaderCircleIcon from "@lucide/svelte/icons/loader-circle";
	import LocateIcon from "@lucide/svelte/icons/locate";
	import MaximizeIcon from "@lucide/svelte/icons/maximize";
	import MinusIcon from "@lucide/svelte/icons/minus";
	import PlusIcon from "@lucide/svelte/icons/plus";
	import { cn } from "$lib/utils.js";
	import CompassButton from "./compass-button.svelte";
	import { useMap } from "./context.js";
	import ControlButton from "./control-button.svelte";
	import ControlGroup from "./control-group.svelte";

	let {
		position = "bottom-right",
		showZoom = true,
		showCompass = false,
		showLocate = false,
		showFullscreen = false,
		class: className,
		onLocate,
	}: MapControlsProps = $props();

	const mapContext = useMap();
	let waitingForLocation = $state(false);

	function handleZoomIn() {
		const map = mapContext.map;
		map?.zoomTo(map.getZoom() + 1, { duration: 300 });
	}

	function handleZoomOut() {
		const map = mapContext.map;
		map?.zoomTo(map.getZoom() - 1, { duration: 300 });
	}

	function handleResetBearing() {
		mapContext.map?.resetNorthPitch({ duration: 300 });
	}

	function handleLocate() {
		if (!("geolocation" in navigator)) return;
		waitingForLocation = true;
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				const coords = {
					longitude: pos.coords.longitude,
					latitude: pos.coords.latitude,
				};
				mapContext.map?.flyTo({
					center: [coords.longitude, coords.latitude],
					zoom: 14,
					duration: 1500,
				});
				onLocate?.(coords);
				waitingForLocation = false;
			},
			(error) => {
				console.error("Error getting location:", error);
				waitingForLocation = false;
			},
			// Without a timeout the spec default is Infinity: a dismissed permission
			// prompt would leave the button disabled forever.
			{ timeout: 10000 }
		);
	}

	function handleFullscreen() {
		const container = mapContext.map?.getContainer();
		if (!container) return;
		if (document.fullscreenElement) {
			document.exitFullscreen();
		} else {
			container.requestFullscreen();
		}
	}
</script>

<div class={cn("absolute z-10 flex flex-col gap-1.5", positionClasses[position], className)}>
	{#if showZoom}
		<ControlGroup>
			<ControlButton onclick={handleZoomIn} label="Zoom in">
				<PlusIcon class="size-4" />
			</ControlButton>
			<ControlButton onclick={handleZoomOut} label="Zoom out">
				<MinusIcon class="size-4" />
			</ControlButton>
		</ControlGroup>
	{/if}
	{#if showCompass}
		<ControlGroup>
			<CompassButton onclick={handleResetBearing} />
		</ControlGroup>
	{/if}
	{#if showLocate}
		<ControlGroup>
			<ControlButton onclick={handleLocate} label="Find my location" disabled={waitingForLocation}>
				{#if waitingForLocation}
					<LoaderCircleIcon class="size-4 animate-spin" />
				{:else}
					<LocateIcon class="size-4" />
				{/if}
			</ControlButton>
		</ControlGroup>
	{/if}
	{#if showFullscreen}
		<ControlGroup>
			<ControlButton onclick={handleFullscreen} label="Toggle fullscreen">
				<MaximizeIcon class="size-4" />
			</ControlButton>
		</ControlGroup>
	{/if}
</div>
