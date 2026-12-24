import OlMap from 'ol/Map.js';
import { getIntersection } from 'ol/extent.js';
import View from 'ol/View.js';
import VectorTileLayer from 'ol/layer/VectorTile.js';
import { fromLonLat } from 'ol/proj.js';
import { applyStyle } from 'ol-mapbox-style';

export interface VectorMap {
  update(center: { lat: number; lng: number }, zoom: number, size: { width: number; height: number }): void;
  dispose(): void;
}

/** OpenLayers' default EPSG:3857 view uses the same 256 * 2^zoom world size as the pins. */
export function createVectorMap(target: HTMLElement, ready: () => void, failed: () => void): VectorMap {
  const layer = new VectorTileLayer({ declutter: true });
  const view = new View({ multiWorld: true });
  const map = new OlMap({ target, view, controls: [], interactions: [] });
  let disposed = false;
  let hasTiles = false;
  const failedTiles = new Set<string>();
  const controller = new AbortController();

  // OpenFreeMap publishes versioned tile URLs via TileJSON. Resolve them from the style.
  applyStyle(layer, 'https://tiles.openfreemap.org/styles/liberty', {
    source: 'openmaptiles',
    webfonts: false,
    // Re-resolve TileJSON on retry, including after a rejected metadata request.
    transformRequest(url, type) {
      if (type !== 'Tiles') return url;
      return fetch(url, { signal: controller.signal }).then(response => {
        if (!response.ok) throw new Error('Vector tile unavailable');
        return response;
      });
    },
  }).then(() => {
    if (disposed) return;
    const source = layer.getSource();
    if (!source) return failed();
    const grid = source.getTileGrid();
    if (!grid) return failed();

    // A previously rendered view can be cached when a pan or zoom needs entirely new tiles.
    // Keep partial results visible and offer retry only if the whole current view failed.
    const checkCoverage = () => {
      if (disposed || !failedTiles.size) return;
      const resolution = view.getResolution();
      if (!resolution) return;
      const z = grid.getZForResolution(resolution, source.zDirection);
      const extent = view.calculateExtent(map.getSize());
      const bounds = grid.getExtent();
      let visible = 0;
      let errors = 0;
      grid.forEachTileCoord(bounds ? getIntersection(extent, bounds) : extent, z, coord => {
        visible++;
        if (failedTiles.has(coord.join('/'))) errors++;
      });
      if (visible > 0 && visible === errors) failed();
    };
    map.on('moveend', checkCoverage);
    source.on('tileloadend', event => {
      failedTiles.delete(event.tile.getTileCoord().join('/'));
      if (!disposed && !hasTiles) {
        hasTiles = true;
        ready();
      }
    });
    source.on('tileloaderror', event => {
      failedTiles.add(event.tile.getTileCoord().join('/'));
      checkCoverage();
    });
    map.addLayer(layer);
  }).catch(() => {
    if (!disposed) failed();
  });

  return {
    update(center, zoom, size) {
      map.setSize([size.width, size.height]);
      view.setCenter(fromLonLat([center.lng, center.lat]));
      view.setZoom(zoom);
    },
    dispose() {
      disposed = true;
      controller.abort();
      map.dispose();
      layer.dispose();
    },
  };
}
