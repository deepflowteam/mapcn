<script lang="ts">
	import { useMap } from "./context.js";
	import ControlButton from "./control-button.svelte";

	let { onclick }: { onclick: () => void } = $props();

	const mapContext = useMap();
	let compass = $state<SVGSVGElement>();

	$effect(() => {
		const map = mapContext.map;
		if (!map || !compass) return;

		const element = compass;
		const updateRotation = () => {
			const bearing = map.getBearing();
			const pitch = map.getPitch();
			element.style.transform = `rotateX(${pitch}deg) rotateZ(${-bearing}deg)`;
		};

		map.on("rotate", updateRotation);
		map.on("pitch", updateRotation);
		updateRotation();

		return () => {
			map.off("rotate", updateRotation);
			map.off("pitch", updateRotation);
		};
	});
</script>

<ControlButton {onclick} label="Reset bearing to north">
	<svg bind:this={compass} viewBox="0 0 24 24" class="size-5" style="transform-style: preserve-3d">
		<path d="M12 2L16 12H12V2Z" class="fill-red-500" />
		<path d="M12 2L8 12H12V2Z" class="fill-red-300" />
		<path d="M12 22L16 12H12V22Z" class="fill-muted-foreground/60" />
		<path d="M12 22L8 12H12V22Z" class="fill-muted-foreground/30" />
	</svg>
</ControlButton>
