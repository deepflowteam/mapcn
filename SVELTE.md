# mapcn for Svelte

This fork of [AnmolSaini16/mapcn](https://github.com/AnmolSaini16/mapcn) (MIT) adds a Svelte 5 port of the map components, published as a [shadcn-svelte](https://shadcn-svelte.com) registry. The React components, docs site and registry are upstream's and stay untouched, so upstream changes merge cleanly.

## Install

```bash
npx shadcn-svelte@latest add https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/static/r/map.json
```

Requires Svelte 5.29 or later (the components use `{@attach}`). This installs the components into `$lib/components/ui/map/`, adds `maplibre-gl` and `@lucide/svelte`, and adds the MapLibre popup and attribution styles to your global CSS.

```svelte
<script lang="ts">
	import { Map, MapControls, MapMarker, MarkerContent, MarkerPopup } from "$lib/components/ui/map/index.js";
</script>

<div class="h-[400px]">
	<Map viewport={{ center: [126.978, 37.566], zoom: 12 }}>
		<MapControls />
		<MapMarker longitude={126.978} latitude={37.566}>
			<MarkerContent />
			<MarkerPopup>Seoul</MarkerPopup>
		</MapMarker>
	</Map>
</div>
```

### Into a folder of your choice, with updates

`shadcn-svelte add` always puts the map in the `ui` alias folder. To keep it elsewhere (say `components/mapcn` of a workspace UI package) and update it later in one command, use the sync script, from the folder that holds `components.json`:

```bash
curl -fsSL https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/scripts/mapcn-sync.mjs -o scripts/mapcn.mjs
node scripts/mapcn.mjs          # install, and again to update (or bun scripts/mapcn.mjs)
```

It writes the files to `<components alias>/mapcn/` (`--name` and `--dir` change that), replacing the folder each run and recording the commit in `.version`. It resolves the aliases of `components.json` (including a workspace package's `exports`), adds missing npm packages, and keeps the MapLibre popup and attribution styles between `mapcn:start` and `mapcn:end` comments in your stylesheet, scoped to `[data-slot="map"]` so other MapLibre maps keep their own popup styles. Pass a ref (`node scripts/mapcn.mjs <commit>`) to pin a version.

### Blocks

Blocks install as SvelteKit routes, with the shadcn-svelte components they use and the map:

```bash
npx shadcn-svelte@latest add https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/static/r/delivery-tracker.json
```

Available blocks: `analytics-card`, `analytics-map`, `choropleth`, `community-globe`, `delivery-tracker`, `heatmap`, `logistics-network`, `realtime-visitors`, `store-locator`, `uptime-monitor`. Blocks follow the map's own theme detection (`useMap().resolvedTheme`), so they work with [mode-watcher](https://mode-watcher.svecosystem.com) or a plain `dark` class.

The registry is generated into `svelte/static/r/` and served straight from this repository's `main` branch, so a push publishes it.

## What the fork adds

| Path | What |
| --- | --- |
| `svelte/` | SvelteKit project holding the port, a demo page and the registry build |
| `svelte/src/lib/registry/ui/map/` | Port of `src/registry/map.tsx`, one file per component |
| `svelte/src/lib/registry/blocks/` | Port of `src/registry/blocks/`, same layout (`page.tsx` → `page.svelte`) |
| `svelte/src/lib/registry/lib/` | Port of the lib files blocks use (`use-world-data`) |
| `svelte/src/lib/registry/ui/<name>/` | shadcn-svelte components the blocks use, installed here (`components.json`) so registry imports match the registry's default aliases |
| `svelte/src/routes/` | Demo pages: `/` (core), `/dev/*` (routes, GeoJSON, dots, arcs, clusters), `/blocks/<name>` |
| `svelte/scripts/build-registry.ts` | Generates `svelte/registry.json` (map files from the folder; block items derived from upstream `registry.json`) and builds `svelte/static/r/` (`npm run registry:build` in `svelte/`) |
| `svelte/scripts/mapcn-sync.mjs` | Installs or updates the map into any folder of a project (see Install) |
| `svelte/scripts/upstream-report.ts` | Lists upstream changes and the Svelte files that mirror them |
| `.github/workflows/upstream-sync.yml` | Daily upstream sync pull request |
| `.github/workflows/svelte-ci.yml` | Type check, format check, and registry-up-to-date check for `svelte/` |
| `tsconfig.json`, `eslint.config.mjs` | One line each, excluding `svelte/` from the Next.js toolchain |

## Differences from the React API

| React | Svelte |
| --- | --- |
| `className` | `class` |
| `children` | `children` snippet (`<MapMarker>…</MapMarker>` works the same) |
| `ref` on `<Map>` (the MapLibre instance) | `bind:map` |
| `viewport` + `onViewportChange` (controlled) | `bind:viewport`. A plain `viewport` sets the initial view and jumps the map whenever it is assigned again, even to an equal value after the user panned. To only observe the viewport, use `onViewportChange` or `bind:viewport`. |
| `useMap()` hook | `useMap()` returns a context object whose `map`, `mapLib`, `isLoaded`, `isGlobe` and `resolvedTheme` are reactive getters: read them inside `$derived` or `$effect`. |
| Error boundary around `<Map>` | Wrap it in `<svelte:boundary>`: load and WebGL errors are thrown from an effect. |
| Theme detection (`next-themes`) | Reads a `dark`/`light` class, `data-theme`, or (Svelte only) the inline `color-scheme` on `<html>`, then the system preference. mode-watcher adds no `light` class, only `color-scheme`. |
| `recharts` in blocks | layerchart, through shadcn-svelte's `chart` |

The `<Map>` container also carries `data-slot="map"`, which the sync script scopes its styles to.

Callback props keep their React names (`onClick`, `onHover`, `onDragEnd`, …) so upstream changes map 1:1.

## Keeping up with upstream

Every day `upstream-sync.yml` fetches upstream `main`. When there are new commits, it pushes them to `upstream-main` and opens or updates the pull request **Sync upstream AnmolSaini16/mapcn** into `main`. The pull request lists:

- the upstream commits;
- whether the merge is clean, and if so the results of `npm run check` and `npm run registry:build` in `svelte/` on the merged tree;
- each changed declaration in `src/registry/map.tsx` (component, helper or type) with the Svelte file that holds it, and each changed block file with its counterpart.

To process one:

1. Merge it, resolving conflicts if the workflow reported any. Upstream files should merge as-is; the only upstream files this fork edits are `tsconfig.json` and `eslint.config.mjs` (one line each).
2. For each entry under **Mirror in the Svelte port**, apply the same change to its counterpart. **No Svelte counterpart found** means a new or renamed declaration: port it, or map it in `DECLARATION_FILES` in `svelte/scripts/upstream-report.ts`.
3. Under **Shared registry, CSS and dependencies**: block items follow upstream `registry.json` automatically; map new React dependencies or lib files in `svelte/scripts/build-registry.ts`, and mirror `map` item and CSS changes in `svelte/registry.json` and `svelte/src/routes/layout.css`. A new upstream block needs a port in `svelte/src/lib/registry/blocks/<name>/` and a demo route; until then the build warns and skips it.
4. In `svelte/`: `npm run check`, then `npm run registry:build`, and commit `registry.json` and `static/r/`. CI fails when the committed registry is out of date.
5. Check in a browser: `npm run dev` in `svelte/` (`/`, `/dev/*`, `/blocks/<name>`), and compare blocks with `https://www.mapcn.dev/view/<name>`.

Run the report locally at any time, from the repository root:

```bash
git fetch upstream main   # remote: https://github.com/AnmolSaini16/mapcn.git
node svelte/scripts/upstream-report.ts main upstream/main
```

## Porting conventions

- One React component per Svelte file, named in kebab-case (`MapRoute` → `map-route.svelte`). Framework-free code goes in `.ts` files and is copied as is: `map-utils.ts`, `route-utils.ts`, `arc-utils.ts`, `dots-utils.ts`. Keep names, doc comments, class strings, defaults, layer and source ids identical to upstream.
- `useEffect` → `$effect`, `useMemo` → `$derived`. Instances React creates once with `useMemo(…, [])` are created at the top of the script inside `untrack`. Effects React runs only on `[isLoaded, map]` read other props through `untrack`.
- Where React relies on stable identity (`useStableValue`), compare a `JSON.stringify` key in a `$derived`, so inline objects and arrays don't re-run effects.
- Contexts (`context.ts`, `route-context.ts`) are objects with getters, so consumers stay reactive.
- Blocks: keep each React file as a Svelte file at the same path. A helper component defined inside a React file becomes a snippet in the same Svelte file; when it needs `useMap()` it must be a child component of `<Map>`, so it moves to `components/` (the heatmap's `globe-heatmap-layers.svelte`, the choropleth's `country-layer.svelte`). Import UI as `$lib/registry/ui/<name>/index.js` and map code as `$lib/registry/ui/map/index.js`: the CLI rewrites these to the user's aliases.
- `createPortal` → the `portal` attachment (`portal.ts`), on an element wrapped in a Svelte-owned `<div hidden>`. Never attach it to a component's root node: see the comment in `portal.ts`.
