import "maplibre-gl/dist/maplibre-gl.css";
// The worker decodes map tiles off the main thread. Vite serves it as its own file: MapLibre is told where.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

import { useEffect, useRef } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";

import type { Coordinates } from "../../models/location";
import type { EventListing } from "../../models/event-listing";
import { eventPoints, firstViewBounds } from "./event-points";

/**
 * Free vector maps from OpenFreeMap (OpenStreetMap data, no key, no request limit): light and dark styles.
 * Their attribution is shown by MapLibre in the corner of the map, as the licence asks.
 */
const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

export type EventMapProps = {
  center: Coordinates;
  events: EventListing[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

/**
 * The map, drawn with MapLibre GL (WebGL) only in the browser: the library is loaded when the map is first shown,
 * so the other pages do not download it. Every event is a dot (a GeoJSON layer, fast with thousands of points);
 * the searched place is a ring; the button in the corner shows where the visitor is, as a blue dot.
 */
export function EventMap({ center, events, selectedId, onSelect }: EventMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  // The map's own event handlers live as long as the map: they read the latest values through these refs.
  const select = useRef(onSelect);
  select.current = onSelect;
  const latest = useRef({ center, events });
  latest.current = { center, events };

  useEffect(() => {
    let cancelled = false;
    void import("maplibre-gl").then((maplibre) => {
      if (cancelled || !container.current) return;
      maplibre.setWorkerUrl(workerUrl);
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const colors = themeColors();
      const instance = new maplibre.Map({
        container: container.current,
        style: dark ? MAP_STYLES.dark : MAP_STYLES.light,
        center: [latest.current.center.longitude, latest.current.center.latitude],
        zoom: 11,
        attributionControl: { compact: true },
      });
      map.current = instance;
      instance.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      instance.addControl(
        new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }),
        "top-right",
      );

      instance.on("load", () => {
        instance.addSource("center", { type: "geojson", data: point(latest.current.center) });
        instance.addLayer({
          id: "center",
          type: "circle",
          source: "center",
          paint: { "circle-radius": 9, "circle-color": "rgba(0,0,0,0)", "circle-stroke-width": 3, "circle-stroke-color": colors.ink },
        });
        instance.addSource("events", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        instance.addLayer({
          id: "events",
          type: "circle",
          source: "events",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 4, 13, 7, 16, 9],
            "circle-color": colors.accent,
            "circle-stroke-width": 2,
            "circle-stroke-color": colors.surface,
          },
        });
        instance.addLayer({
          id: "event-selected",
          type: "circle",
          source: "events",
          filter: ["==", ["get", "id"], ""],
          paint: { "circle-radius": 12, "circle-color": colors.accent, "circle-stroke-width": 4, "circle-stroke-color": colors.surface },
        });
        showEvents(instance, latest.current.center, latest.current.events);
      });

      instance.on("click", (click) => {
        const [hit] = instance.queryRenderedFeatures(click.point, { layers: ["events"] });
        select.current(hit ? String(hit.properties.id) : null);
      });
      instance.on("mouseenter", "events", () => (instance.getCanvas().style.cursor = "pointer"));
      instance.on("mouseleave", "events", () => (instance.getCanvas().style.cursor = ""));
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // The map is created once; new searches update its layers below.
  }, []);

  // A new search moves the map; the same events again (e.g. after saving one) leave it where the visitor put it.
  const eventIds = events.map((event) => event.id).join(",");
  useEffect(() => {
    const instance = map.current;
    if (!instance?.getSource("events")) return;
    (instance.getSource("center") as GeoJSONSource).setData(point(center));
    showEvents(instance, center, events);
  }, [center.latitude, center.longitude, eventIds]);

  useEffect(() => {
    map.current?.getLayer("event-selected") && map.current.setFilter("event-selected", ["==", ["get", "id"], selectedId ?? ""]);
  }, [selectedId]);

  return <div ref={container} className="size-full" />;
}

function showEvents(instance: MapLibreMap, center: Coordinates, events: EventListing[]) {
  const features = eventPoints(events).map(({ id, latitude, longitude }) => ({
    type: "Feature" as const,
    properties: { id },
    geometry: { type: "Point" as const, coordinates: [longitude, latitude] },
  }));
  (instance.getSource("events") as GeoJSONSource).setData({ type: "FeatureCollection", features });
  instance.fitBounds(firstViewBounds(center, events), { padding: 56, maxZoom: 15, duration: 600 });
}

function point({ latitude, longitude }: Coordinates) {
  return { type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates: [longitude, latitude] } };
}

/** The map uses the app's own colours (app/styles/tokens.css), so it changes with the theme. */
function themeColors() {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return { accent: read("--accent"), surface: read("--surface"), ink: read("--ink") };
}
