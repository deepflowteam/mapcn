import { getContext, setContext } from "svelte";
import type { RouteAnchor } from "./route-utils.js";

// Like the map context, the value is an object with getters, so children that
// read `route.traveled` inside `$derived`/`$effect` react when it changes.

export type RouteContextValue = {
	/** Resolved route id — child layers namespace themselves with it. */
	readonly id: string;
	/** True once the base source and layer are on the map. */
	readonly ready: boolean;
	readonly coordinates: [number, number][];
	/** The traveled slice of the route. Empty when `progress` is unset. */
	readonly traveled: [number, number][];
	readonly progress: number | undefined;
	/** Base line style, with `active` overrides already applied. */
	readonly color: string;
	readonly width: number;
	readonly opacity: number;
	readonly dashArray: [number, number] | undefined;
	/** Layer the route sits below. Child layers insert before it too. */
	readonly beforeId: string | undefined;
	/**
	 * Resolves an anchor to a coordinate. `null` when the route is empty, or
	 * for `"progress"` while `progress` is unset.
	 */
	pointAt: (at: RouteAnchor) => [number, number] | null;
	/** Registers a child layer so it follows the route when `active` flips. */
	registerLayer: (layerId: string) => () => void;
};

const ROUTE_KEY = Symbol("mapcn.route");

export function setRouteContext(value: RouteContextValue) {
	return setContext(ROUTE_KEY, value);
}

export function useMapRoute(): RouteContextValue {
	const context = getContext<RouteContextValue | undefined>(ROUTE_KEY);
	if (!context) {
		throw new Error("Route components must be used within MapRoute");
	}
	return context;
}
