<script lang="ts" module>
	export const START_CENTER: [number, number] = [14, 18];

	const GLOBE_SCALE = 1.08;
	const WORLD_SIZE_PX = 512;
	const SPIN_DEGREES_PER_SECOND = 5;
</script>

<script lang="ts">
	import { useMap } from "$lib/registry/ui/map/index.js";
	import type { Country } from "../data.js";

	let { focus }: { focus?: Country } = $props();

	const mapContext = useMap();
	let hovered = $state(false);
	const lng = $derived(focus?.lng);
	const lat = $derived(focus?.lat);
	const spinning = $derived(mapContext.isLoaded && !hovered && !focus);

	$effect(() => {
		const map = mapContext.map;
		if (!map) return;
		const fit = () => {
			const { clientWidth, clientHeight } = map.getContainer();
			const diameter = Math.min(clientWidth, clientHeight) * GLOBE_SCALE;
			const shrink = Math.cos((map.getCenter().lat * Math.PI) / 180);
			map.setZoom(Math.log2((diameter * Math.PI * shrink) / WORLD_SIZE_PX));
		};
		fit();
		map.on("resize", fit);
		return () => {
			map.off("resize", fit);
		};
	});

	$effect(() => {
		const map = mapContext.map;
		if (!map) return;
		if (lng === undefined || lat === undefined) {
			const center: [number, number] = [map.getCenter().lng, START_CENTER[1]];
			map.easeTo({ center, duration: 1000 });
			return;
		}
		const center: [number, number] = [lng, lat];
		const recenter = () => map.jumpTo({ center });
		map.easeTo({ center, duration: 1000 });
		map.on("resize", recenter);
		return () => {
			map.off("resize", recenter);
		};
	});

	$effect(() => {
		const map = mapContext.map;
		if (!map) return;
		const container = map.getCanvasContainer();
		const move = (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return;
			const { left, top } = container.getBoundingClientRect();
			const x = event.clientX - left;
			const y = event.clientY - top;
			const nearest = map.project(map.unproject([x, y]));
			const onGlobe = Math.hypot(nearest.x - x, nearest.y - y) < 1;
			const onMarker = (event.target as Element).closest(".maplibregl-marker") !== null;
			hovered = onGlobe || onMarker;
		};
		const leave = () => (hovered = false);
		container.addEventListener("pointermove", move);
		container.addEventListener("pointerleave", leave);
		return () => {
			container.removeEventListener("pointermove", move);
			container.removeEventListener("pointerleave", leave);
		};
	});

	$effect(() => {
		const map = mapContext.map;
		if (!map || !spinning) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		let previous = performance.now();
		let frame = requestAnimationFrame(function spin(now) {
			if (!map.isMoving()) {
				const center = map.getCenter();
				const degrees = ((now - previous) / 1000) * SPIN_DEGREES_PER_SECOND;
				map.jumpTo({ center: [center.lng - degrees, center.lat] });
			}
			previous = now;
			frame = requestAnimationFrame(spin);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>
