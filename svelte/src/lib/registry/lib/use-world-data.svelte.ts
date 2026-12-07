export const WORLD_GEOJSON =
	"https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";

export interface WorldFeatureProperties {
	NAME_LONG: string;
}

export type WorldData = GeoJSON.FeatureCollection<GeoJSON.Geometry, WorldFeatureProperties>;

/**
 * Fetches the world countries GeoJSON. Call it during component
 * initialisation; read `.current` (null until loaded) inside the template,
 * `$derived` or `$effect` to react when the data arrives.
 */
export function useWorldData(url: string = WORLD_GEOJSON): { readonly current: WorldData | null } {
	// Raw: the data is handed to MapLibre, which can't clone a `$state` proxy.
	let data = $state.raw<WorldData | null>(null);

	$effect(() => {
		let active = true;
		fetch(url)
			.then((res) => res.json() as Promise<WorldData>)
			.then((world) => {
				if (active) data = world;
			});
		return () => {
			active = false;
		};
	});

	return {
		get current() {
			return data;
		},
	};
}
