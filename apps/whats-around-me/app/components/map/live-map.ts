import "maplibre-gl/dist/maplibre-gl.css";
// The worker decodes map tiles off the main thread. Vite serves it as its own file: MapLibre is told where.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { IControl, Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";

import { shownTheme } from "../../hooks/use-theme";
import type { Coordinates } from "../../models/location";
import { MAX_MAP_ZOOM } from "./map-groups";

/**
 * Free vector maps from OpenFreeMap (OpenStreetMap data, no key, no request limit): light and dark styles.
 * Their attribution is shown by MapLibre in the corner of the map, as the licence asks.
 */
export const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/bright",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

/**
 * The one map of this browser tab. Starting MapLibre and drawing the first streets takes a phone a second or more: so
 * the map is made once and, when the person goes to another page, only taken out of it. Coming back it is all there.
 */
export interface LiveMap {
  map: MapLibreMap;
  /** What the page hangs into itself. */
  element: HTMLElement;
  createMarker: (element: HTMLElement) => Marker;
  /** The button in the corner: the page gives it its words and what it does. */
  startingView: HTMLButtonElement;
  theme: keyof typeof MAP_STYLES;
  /** Which search and distance the map is framed on; null before the first. */
  view: string | null;
}

let live: Promise<LiveMap> | null = null;

/** Ready as soon as the app can draw on it; the streets may still be appearing. */
export function openMap(center: Coordinates): Promise<LiveMap> {
  live ??= createMap(center).catch((error) => {
    live = null; // the next visit tries again
    throw error;
  });
  return live;
}

/** Downloads the library and the style, without drawing anything. */
export async function preloadMap(): Promise<void> {
  await Promise.all([import("maplibre-gl"), fetch(MAP_STYLES[shownTheme()]).then((style) => style.text())]);
}

export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  maplibre.setWorkerUrl(workerUrl);
  return maplibre;
}

async function createMap(center: Coordinates): Promise<LiveMap> {
  const maplibre = await loadMapLibre();
  const element = document.createElement("div");
  element.className = "size-full";
  const theme = shownTheme();
  const map = new maplibre.Map({
    container: element,
    style: MAP_STYLES[theme],
    center: [center.longitude, center.latitude],
    zoom: 11,
    maxZoom: MAX_MAP_ZOOM,
    attributionControl: { compact: true },
  });
  const startingView = document.createElement("button");
  map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "top-right");
  map.addControl(startingViewControl(startingView), "top-right");
  map.once("load", () => collapseCredits(map));
  await new Promise<void>((resolve) => void map.once("style.load", () => resolve()));
  addOwnLayers(map, center);
  collapseCredits(map);
  return { map, element, createMarker: (pin) => new maplibre.Marker({ element: pin, anchor: "bottom" }), startingView, theme, view: null };
}

/** The chosen zone, a soft disc with a dashed edge whose opacity fades in and out, and the ring on the searched place. */
function addOwnLayers(map: MapLibreMap, center: Coordinates): void {
  const colors = ownLayerColors();
  map.addSource("zone", { type: "geojson", data: NOTHING });
  map.addLayer({
    id: "zone-fill",
    type: "fill",
    source: "zone",
    paint: { ...colors["zone-fill"], "fill-opacity": 0.08, "fill-opacity-transition": { duration: 400 } },
  });
  map.addLayer({
    id: "zone-edge",
    type: "line",
    source: "zone",
    paint: { ...colors["zone-edge"], "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.7 },
  });
  map.addSource("center", { type: "geojson", data: point(center) });
  map.addLayer({
    id: "center",
    type: "circle",
    source: "center",
    paint: { "circle-radius": 9, "circle-color": "rgba(0,0,0,0)", "circle-stroke-width": 3, ...colors.center },
  });
}

/** The map in the colours of another theme, if it has not got them already. */
export function recolour(map: LiveMap, theme: LiveMap["theme"]): void {
  if (map.theme === theme) return;
  map.theme = theme;
  map.map.setStyle(MAP_STYLES[theme], { transformStyle: keepOwnLayers });
}

/**
 * A MapLibre button under zoom and position: back to the view the map opened with, after zooming or dragging far.
 * Built by hand because MapLibre has no such control; its look comes from the other buttons (app.css).
 */
function startingViewControl(button: HTMLButtonElement): IControl {
  const group = document.createElement("div");
  group.className = "maplibregl-ctrl maplibregl-ctrl-group";
  button.type = "button";
  button.className = "starting-view-button";
  // Four corners of a frame: "show it all".
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/></svg>';
  group.appendChild(button);
  return { onAdd: () => group, onRemove: () => group.remove() };
}

/**
 * MapLibre opens the credits (OpenStreetMap licence) on small maps and closes them only at the first drag: here they
 * start closed, as the round (i) button that opens them. Closed or open, they stay on the map, as the licence asks.
 */
export function collapseCredits(instance: MapLibreMap) {
  const credits = instance.getContainer().querySelector(".maplibregl-ctrl-attrib.maplibregl-compact");
  credits?.classList.remove("maplibregl-compact-show");
  credits?.removeAttribute("open");
}

export function point({ latitude, longitude }: Coordinates) {
  return { type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates: [longitude, latitude] } };
}

/** An empty layer: no zone chosen. */
export const NOTHING = { type: "FeatureCollection" as const, features: [] };

/** The colours of what the app draws on the map (the zone and the searched place), by layer, in the current theme. */
function ownLayerColors() {
  const accent = themeColor("--accent");
  return {
    "zone-fill": { "fill-color": accent },
    "zone-edge": { "line-color": accent },
    center: { "circle-stroke-color": themeColor("--foreground") },
  };
}

/** A new map style knows nothing of the app's own drawings: they are carried over from the old one, recoloured. */
function keepOwnLayers(previous: StyleSpecification | undefined, next: StyleSpecification): StyleSpecification {
  if (!previous) return next;
  const colors: Record<string, object> = ownLayerColors();
  const own = previous.layers.filter((layer) => layer.id in colors);
  const recoloured = own.map((layer) => ({ ...layer, paint: { ...layer.paint, ...colors[layer.id] } }) as typeof layer);
  const { zone, center } = previous.sources;
  return { ...next, sources: { ...next.sources, zone, center }, layers: [...next.layers, ...recoloured] };
}

/** A colour of the app's theme (app/styles/tokens.css), so the map's drawings follow light and dark mode. */
function themeColor(token: "--foreground" | "--accent"): string {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}
