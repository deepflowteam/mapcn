// Framework-free parts of `<MapArc>`. Mirrors the non-React parts of upstream
// `src/registry/map.tsx`; keep them in step.

import type * as MapLibreGL from "maplibre-gl";

/** A single arc to render inside <MapArc data={...}>. */
export type MapArcDatum = {
	/** Unique identifier for this arc. Required for hover state tracking and event payloads. */
	id: string | number;
	/** Start coordinate as [longitude, latitude]. */
	from: [number, number];
	/** End coordinate as [longitude, latitude]. */
	to: [number, number];
};

/** Event payload passed to MapArc interaction callbacks. */
export type MapArcEvent<T extends MapArcDatum = MapArcDatum> = {
	/** The arc datum that was hovered or clicked. */
	arc: T;
	/** Longitude of the cursor at the time of the event. */
	longitude: number;
	/** Latitude of the cursor at the time of the event. */
	latitude: number;
	/** The underlying MapLibre mouse event for advanced use cases. */
	originalEvent: MapLibreGL.MapMouseEvent;
};

export type MapArcLinePaint = NonNullable<MapLibreGL.LineLayerSpecification["paint"]>;
export type MapArcLineLayout = NonNullable<MapLibreGL.LineLayerSpecification["layout"]>;

export const DEFAULT_ARC_CURVATURE = 0.2;
export const DEFAULT_ARC_SAMPLES = 64;
export const ARC_HIT_MIN_WIDTH = 12;
export const ARC_HIT_PADDING = 6;

export const DEFAULT_ARC_PAINT: MapArcLinePaint = {
	"line-color": "#4285F4",
	"line-width": 2,
	"line-opacity": 0.85,
};

export const DEFAULT_ARC_LAYOUT: MapArcLineLayout = {
	"line-join": "round",
	"line-cap": "round",
};

export function buildArcCoordinates(
	from: [number, number],
	to: [number, number],
	curvature: number,
	samples: number
): [number, number][] {
	const [x0, y0] = from;
	const [xTo, y2] = to;
	// Unwrap the destination longitude so |dx| <= 180. This makes arcs that
	// straddle the antimeridian (e.g. Tokyo -> San Francisco) bow the short way
	// across the Pacific instead of the long way around the globe. Resulting
	// longitudes may fall outside [-180, 180]; MapLibre renders them correctly
	// on the globe projection, and on mercator when world copies are enabled.
	const rawDx = xTo - x0;
	const x2 = rawDx > 180 ? xTo - 360 : rawDx < -180 ? xTo + 360 : xTo;
	const dx = x2 - x0;
	const dy = y2 - y0;
	const distance = Math.hypot(dx, dy);

	if (distance === 0 || curvature === 0) return [from, [x2, y2]];

	const mx = (x0 + x2) / 2;
	const my = (y0 + y2) / 2;
	const nx = -dy / distance;
	const ny = dx / distance;
	const offset = distance * curvature;
	const cx = mx + nx * offset;
	const cy = my + ny * offset;

	const points: [number, number][] = [];
	const segments = Math.max(2, Math.floor(samples));
	for (let i = 0; i <= segments; i += 1) {
		const t = i / segments;
		const inv = 1 - t;
		const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x2;
		const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y2;
		points.push([x, y]);
	}
	return points;
}
