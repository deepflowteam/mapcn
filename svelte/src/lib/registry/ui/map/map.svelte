<script lang="ts" module>
	import type * as MapLibreGL from "maplibre-gl";
	import type { Snippet } from "svelte";
	import type { MapStyleOption, MapViewport, Theme } from "./map-utils.js";

	export type MapProps = {
		children?: Snippet;
		/** Additional CSS classes for the map container */
		class?: string;
		/**
		 * Theme for the map. If not provided, automatically detects the document
		 * theme, then the system preference.
		 */
		theme?: Theme;
		/** Custom map styles for light and dark themes. Overrides the default Carto styles. */
		styles?: {
			light?: MapStyleOption;
			dark?: MapStyleOption;
		};
		/**
		 * Use a transparent, tile-less basemap instead of the default Carto street
		 * basemap — a blank canvas. Used alone it renders nothing; add your own
		 * layers on top (`<MapGeoJSON>`, `<MapArc>`, markers, etc.). Ideal for data
		 * visualizations (choropleths, arcs, dot maps). Globes get a tinted sphere.
		 * Ignored when an explicit `styles` prop is provided.
		 */
		blank?: boolean;
		/** Map projection type. Use `{ type: "globe" }` for 3D globe view. */
		projection?: MapLibreGL.ProjectionSpecification;
		/**
		 * Viewport. Sets the initial view, and the map jumps whenever it changes.
		 * Bind it (`bind:viewport`) to also receive the viewport as the user pans,
		 * zooms, rotates or pitches: a controlled map.
		 */
		viewport?: Partial<MapViewport>;
		/** Callback fired continuously as the viewport changes (pan, zoom, rotate, pitch). */
		onViewportChange?: (viewport: MapViewport) => void;
		/** Show a loading indicator on the map */
		loading?: boolean;
		/** The MapLibre map instance, once created. Bind it (`bind:map`) to use it. */
		map?: MapLibreGL.Map | null;
	} & Omit<MapLibreGL.MapOptions, "container" | "style">;
</script>

<script lang="ts">
	import "maplibre-gl/dist/maplibre-gl.css";
	import { tick, untrack } from "svelte";
	import { cn } from "$lib/utils.js";
	import { setMapContext } from "./context.js";
	import {
		blankGlobeStyle,
		blankMapStyle,
		defaultStyles,
		getViewport,
		loadMapLibre,
		type MapLibreModule,
	} from "./map-utils.js";
	import { useResolvedTheme } from "./resolved-theme.svelte.js";

	let {
		children,
		class: className,
		theme: themeProp,
		styles,
		blank = false,
		projection,
		viewport = $bindable(),
		onViewportChange,
		loading = false,
		// No fallback: `bind:map` to an `undefined` variable must not throw.
		map: mapProp = $bindable(),
		...props
	}: MapProps = $props();

	let container: HTMLDivElement;
	let mapLib = $state.raw<MapLibreModule | null>(null);
	let mapInstance = $state.raw<MapLibreGL.Map | null>(null);
	let isLoaded = $state(false);
	let isStyleLoaded = $state(false);
	let loadError = $state.raw<unknown>(null);
	let currentStyle: MapStyleOption | null = null;
	let styleSwapInFlight = false;
	let internalUpdate = false;

	const resolvedTheme = useResolvedTheme(() => themeProp);

	// Prevent equivalent inline style objects from triggering a full map style reload.
	const stylesKey = $derived(JSON.stringify(styles) ?? "");
	const isGlobe = $derived(projection?.type === "globe");

	const mapStyles = $derived.by(() => {
		void stylesKey;
		const stableStyles = untrack(() => styles);
		// Explicit styles win. Otherwise `blank` opts into the transparent
		// tile-less basemap; with neither, fall back to the Carto defaults.
		if (stableStyles) {
			return {
				dark: stableStyles.dark ?? defaultStyles.dark,
				light: stableStyles.light ?? defaultStyles.light,
			};
		}
		if (blank) {
			const style = isGlobe ? blankGlobeStyle : blankMapStyle;
			return { dark: style, light: style };
		}
		return defaultStyles;
	});

	// Initialize the map once maplibre-gl has loaded
	$effect(() => {
		let cancelled = false;
		let instance: MapLibreGL.Map | undefined;

		loadMapLibre()
			.then((lib) => {
				if (cancelled || !container) return;

				untrack(() => {
					// Latest props, not the first render's
					const initialStyle = resolvedTheme.current === "dark" ? mapStyles.dark : mapStyles.light;
					currentStyle = initialStyle;

					// Create the map (no painter means WebGL2 is unavailable)
					const created = new lib.Map({
						container,
						style: initialStyle,
						renderWorldCopies: false,
						attributionControl: {
							compact: true,
						},
						...props,
						...$state.snapshot(viewport),
					});
					if (!created.painter) throw new lib.GPUInitializationError({}, null);
					instance = created;

					// Track load state
					created.on("load", () => (isLoaded = true));
					created.on("style.load", () => {
						styleSwapInFlight = false;
						isStyleLoaded = true;
					});
					// Skip viewport changes triggered by internal updates
					created.on("move", () => {
						if (internalUpdate) return;
						const next = getViewport(created);
						viewport = next;
						onViewportChange?.(next);
					});

					// set values for context
					mapLib = lib;
					mapInstance = created;
					mapProp = created;
				});
			})
			.catch((error) => {
				if (cancelled) return;
				loadError = error;
			});

		return () => {
			cancelled = true;
			if (!instance) return;
			instance.remove();
			isLoaded = false;
			isStyleLoaded = false;
			mapInstance = null;
			mapProp = null;
		};
	});

	// Rethrow from an effect so a <svelte:boundary> catches it
	$effect(() => {
		if (loadError) throw loadError;
	});

	// Sync the viewport prop to the map
	$effect(() => {
		if (!mapInstance || !viewport) return;
		// Read every field (including the center's elements) before the early
		// return, so in-place changes like `viewport.center[0] = x` stay tracked.
		const { center, zoom, bearing, pitch } = $state.snapshot(viewport);
		if (mapInstance.isMoving()) return;

		const current = getViewport(mapInstance);
		const next = {
			center: center ?? current.center,
			zoom: zoom ?? current.zoom,
			bearing: bearing ?? current.bearing,
			pitch: pitch ?? current.pitch,
		};

		if (
			next.center[0] === current.center[0] &&
			next.center[1] === current.center[1] &&
			next.zoom === current.zoom &&
			next.bearing === current.bearing &&
			next.pitch === current.pitch
		) {
			return;
		}

		internalUpdate = true;
		mapInstance.jumpTo(next);
		internalUpdate = false;
	});

	// Handle style change: close the gate first (so layer children tear down
	// and re-add on the incoming style), then swap once those effects have run.
	$effect(() => {
		const map = mapInstance;
		if (!map) return;

		const newStyle = resolvedTheme.current === "dark" ? mapStyles.dark : mapStyles.light;
		if (currentStyle === newStyle) return;

		currentStyle = newStyle;
		isStyleLoaded = false;
		tick().then(() => {
			if (mapInstance !== map || currentStyle !== newStyle) return;
			styleSwapInFlight = true;
			// Full reload (no diff) so `style.load` fires deterministically. A
			// successful diff would never fire it, leaving isStyleLoaded stuck false.
			map.setStyle(newStyle, { diff: false });
		});
	});

	// Sync projection when the prop changes after mount.
	$effect(() => {
		if (!mapInstance || !isStyleLoaded || !projection) return;
		if (styleSwapInFlight) return;
		mapInstance.setProjection(projection);
	});

	setMapContext({
		get map() {
			return mapInstance;
		},
		get mapLib() {
			return mapLib;
		},
		get isLoaded() {
			return isLoaded && isStyleLoaded;
		},
		get isGlobe() {
			return isGlobe;
		},
		get resolvedTheme() {
			return resolvedTheme.current;
		},
	});
</script>

<!-- `data-slot` (Svelte only) lets scripts/mapcn-sync.mjs scope the MapLibre styles to these maps. -->
<div bind:this={container} data-slot="map" class={cn("relative h-full w-full", className)}>
	{#if !isLoaded || loading}
		<div class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
			<div class="flex gap-1">
				<span class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60"></span>
				<span
					class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 [animation-delay:150ms]"
				></span>
				<span
					class="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 [animation-delay:300ms]"
				></span>
			</div>
		</div>
	{/if}
	<!-- SSR-safe: children render only when the map exists on the client -->
	{#if mapInstance}
		{@render children?.()}
	{/if}
</div>
