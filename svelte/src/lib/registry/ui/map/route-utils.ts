// Framework-free route math shared by MapRoute and its children. Mirrors the
// route helpers in upstream `src/registry/map.tsx`; keep them in step.

/** A position along a route: an endpoint, the progress cut, or a 0-1 fraction. */
export type RouteAnchor = "start" | "end" | "progress" | number;

export type RouteMeasure = {
	/** Distance from the first coordinate to each vertex. */
	cumulative: number[];
	/** Length of the whole route. `0` for routes with fewer than two vertices. */
	total: number;
};

export const EMPTY_ROUTE_MEASURE: RouteMeasure = { cumulative: [], total: 0 };
export const EMPTY_COORDINATES: [number, number][] = [];

export function clampFraction(value: number) {
	if (!Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value));
}

/**
 * Cumulative length along the route. Segment lengths use an equirectangular
 * approximation (longitude scaled by cos(latitude)) — accurate enough for
 * splitting a route at a fraction, and much cheaper than haversine.
 */
export function measureRoute(coordinates: [number, number][]): RouteMeasure {
	if (coordinates.length < 2) return EMPTY_ROUTE_MEASURE;

	const cumulative = [0];
	let total = 0;

	for (let i = 1; i < coordinates.length; i += 1) {
		const [lng1, lat1] = coordinates[i - 1];
		const [lng2, lat2] = coordinates[i];
		const midLat = ((lat1 + lat2) / 2) * (Math.PI / 180);
		total += Math.hypot((lng2 - lng1) * Math.cos(midLat), lat2 - lat1);
		cumulative.push(total);
	}

	return { cumulative, total };
}

/** Index of the segment that contains `distance`, clamped to the route. */
export function findSegmentIndex(cumulative: number[], distance: number) {
	let low = 0;
	let high = cumulative.length - 1;

	while (low < high) {
		const mid = Math.floor((low + high) / 2);
		if (cumulative[mid] < distance) low = mid + 1;
		else high = mid;
	}

	return Math.min(low === 0 ? 0 : low - 1, cumulative.length - 2);
}

/** The [longitude, latitude] sitting `fraction` of the way along the route. */
export function pointAtFraction(
	coordinates: [number, number][],
	measure: RouteMeasure,
	fraction: number
): [number, number] | null {
	if (coordinates.length === 0) return null;
	if (coordinates.length === 1 || measure.total === 0) return coordinates[0];

	const target = measure.total * clampFraction(fraction);
	const index = findSegmentIndex(measure.cumulative, target);
	const [lng1, lat1] = coordinates[index];
	const [lng2, lat2] = coordinates[index + 1];
	const segment = measure.cumulative[index + 1] - measure.cumulative[index];
	const ratio = segment === 0 ? 0 : (target - measure.cumulative[index]) / segment;

	return [lng1 + (lng2 - lng1) * ratio, lat1 + (lat2 - lat1) * ratio];
}

/**
 * The portion of the route up to `fraction`. The final point is interpolated,
 * so the slice ends exactly at the fraction rather than at the nearest vertex.
 */
export function sliceAtFraction(
	coordinates: [number, number][],
	measure: RouteMeasure,
	fraction: number
): [number, number][] {
	if (coordinates.length < 2) return [];

	const t = clampFraction(fraction);
	if (t <= 0 || measure.total === 0) return [];
	if (t >= 1) return coordinates;

	const target = measure.total * t;
	const index = findSegmentIndex(measure.cumulative, target);
	const point = pointAtFraction(coordinates, measure, t);
	const traveled = coordinates.slice(0, index + 1);
	if (point) traveled.push(point);

	return traveled;
}
