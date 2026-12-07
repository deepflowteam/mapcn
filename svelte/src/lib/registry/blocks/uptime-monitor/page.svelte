<script lang="ts">
	import { Map, MapControls, MapGeoJSON } from "$lib/registry/ui/map/index.js";
	import EdgeNodeMarker from "./components/edge-node-marker.svelte";
	import StatusSidebar from "./components/status-sidebar.svelte";
	import { edgeNodes, mapView, WORLD_GEOJSON } from "./data.js";
</script>

<div class="flex min-h-screen items-center justify-center p-4">
	<div class="flex h-[500px] w-full max-w-4xl overflow-hidden rounded-xl border bg-card shadow-sm">
		<StatusSidebar nodes={edgeNodes} />

		<div class="relative min-w-0 flex-1">
			<Map
				blank
				center={mapView.center}
				zoom={mapView.zoom}
				minZoom={mapView.minZoom}
				maxZoom={mapView.maxZoom}
				scrollZoom={false}
				dragRotate={false}
				pitchWithRotate={false}
			>
				<MapGeoJSON data={WORLD_GEOJSON} linePaint={false} />

				{#each edgeNodes as node (node.id)}
					<EdgeNodeMarker {node} />
				{/each}

				<MapControls class="bottom-2" />
			</Map>
		</div>
	</div>
</div>
