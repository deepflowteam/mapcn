# mapcn for Svelte

This fork of [AnmolSaini16/mapcn](https://github.com/AnmolSaini16/mapcn) (MIT) adds a Svelte 5 port of the map components, published as a [shadcn-svelte](https://shadcn-svelte.com) registry. The React components, docs site and registry are upstream's and stay untouched, so upstream changes merge cleanly.

## Install

```bash
npx shadcn-svelte@latest add https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/static/r/map.json
```

This installs the components into `$lib/components/ui/map/`, adds `maplibre-gl` and `@lucide/svelte`, and adds the MapLibre popup and attribution styles to your global CSS.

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

The registry is generated into `svelte/static/r/` and served straight from this repository's `main` branch, so a push publishes it.

## What the fork adds

| Path | What |
| --- | --- |
| `svelte/` | SvelteKit project holding the port, a demo page and the registry build |
| `svelte/src/lib/registry/ui/map/` | Port of `src/registry/map.tsx`, one file per component |
| `svelte/registry.json`, `svelte/scripts/build-registry.ts` | Registry definition and build (`npm run registry:build` in `svelte/`) |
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
| `viewport` + `onViewportChange` (controlled) | `bind:viewport`. A plain `viewport` sets the initial view and jumps the map when it changes. `onViewportChange` is still available. |
| `useMap()` hook | `useMap()` returns a context object whose `map`, `mapLib`, `isLoaded` and `resolvedTheme` are reactive getters: read them inside `$derived` or `$effect`. |
| Error boundary around `<Map>` | Wrap it in `<svelte:boundary>`: load and WebGL errors are thrown from an effect. |
| Theme detection (`next-themes`) | Reads a `dark`/`light` class or `data-theme` on `<html>` (works with mode-watcher), then the system preference. |

Callback props keep their React names (`onClick`, `onHover`, `onDragEnd`, …) so upstream changes map 1:1.

## Keeping up with upstream

Every day `upstream-sync.yml` fetches upstream `main`. When there are new commits, it pushes them to `upstream-main` and opens or updates the pull request **Sync upstream AnmolSaini16/mapcn** into `main`. The pull request lists:

- the upstream commits;
- whether the merge is clean, and if so the results of `npm run check` and `npm run registry:build` in `svelte/` on the merged tree;
- each changed declaration in `src/registry/map.tsx` (component, helper or type) with the Svelte file that holds it, and each changed block file with its counterpart.

To process one:

1. Merge it, resolving conflicts if the workflow reported any. Upstream files should merge as-is; the only upstream files this fork edits are `tsconfig.json` and `eslint.config.mjs` (one line each).
2. For each entry under **Mirror in the Svelte port**, apply the same change to its counterpart. **No Svelte counterpart found** means a new or renamed declaration: port it, or map it in `DECLARATION_FILES` in `svelte/scripts/upstream-report.ts`.
3. Under **Shared registry, CSS and dependencies**, mirror item, CSS and dependency changes in `svelte/registry.json` and `svelte/src/routes/layout.css`.
4. In `svelte/`: `npm run check`, then `npm run registry:build`, and commit `registry.json` and `static/r/`. CI fails when the committed registry is out of date.
5. Check in a browser: `npm run dev` in `svelte/` (demo pages under `src/routes/`).

Run the report locally at any time, from the repository root:

```bash
git fetch upstream main   # remote: https://github.com/AnmolSaini16/mapcn.git
node svelte/scripts/upstream-report.ts main upstream/main
```

## Porting conventions

- One React component per Svelte file, named in kebab-case (`MapRoute` → `map-route.svelte`). Framework-free code goes in `.ts` files and is copied as is: `map-utils.ts`, `route-utils.ts`, `arc-utils.ts`. Keep names, doc comments, class strings, defaults, layer and source ids identical to upstream.
- `useEffect` → `$effect`, `useMemo` → `$derived`. Instances React creates once with `useMemo(…, [])` are created at the top of the script inside `untrack`. Effects React runs only on `[isLoaded, map]` read other props through `untrack`.
- Where React relies on stable identity (`useStableValue`), compare a `JSON.stringify` key in a `$derived`, so inline objects and arrays don't re-run effects.
- Contexts (`context.ts`, `route-context.ts`) are objects with getters, so consumers stay reactive.
- `createPortal` → the `portal` attachment (`portal.ts`), on an element wrapped in a Svelte-owned `<div hidden>`. Never attach it to a component's root node: see the comment in `portal.ts`.
