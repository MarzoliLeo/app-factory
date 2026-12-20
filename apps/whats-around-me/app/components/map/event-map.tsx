import "maplibre-gl/dist/maplibre-gl.css";
// The worker decodes map tiles off the main thread. Vite serves it as its own file: MapLibre is told where.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { GeoJSONSource, IControl, Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";

import { useMessages } from "../../hooks/use-messages";
import { shownTheme, useTheme } from "../../hooks/use-theme";
import type { Coordinates } from "../../models/location";
import type { EventListing } from "../../models/event-listing";
import { firstViewBounds } from "./event-points";
import { EventGroupPin } from "./event-group-pin";
import { EventPin } from "./event-pin";
import { MapGroups, MAX_MAP_ZOOM, type MapMark } from "./map-groups";
import { zoneBounds, zoneCircle, type MapDistance } from "./map-distance";

/**
 * Free vector maps from OpenFreeMap (OpenStreetMap data, no key, no request limit): light and dark styles.
 * Their attribution is shown by MapLibre in the corner of the map, as the licence asks.
 */
const MAP_STYLES = {
  light: "https://tiles.openfreemap.org/styles/bright",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

/** The search bar and the distances lie over the top of the map: the views below stay clear of them, in pixels. */
const CONTROLS_HEIGHT = 150;
/** A pin stands above its spot (picture, point and number: ~60 px): the northernmost one needs that much more room. */
const PINS_PADDING = { top: CONTROLS_HEIGHT + 60, bottom: 40, left: 40, right: 40 };
/** The zone's circle can go closer to the edges: it is a line, not a pin. */
const ZONE_PADDING = { top: CONTROLS_HEIGHT, bottom: 28, left: 20, right: 20 };

/** From this width the event panel stands on the left of the map instead of at the bottom (Tailwind's "md"). */
const WIDE_MAP = 768;
/** Where the chosen pin goes, from the centre of the map: in the part the panel leaves free. */
const PIN_OFFSET = { narrow: [0, -50] as [number, number], wide: [0, 0] as [number, number] };

export type EventMapProps = {
  center: Coordinates;
  /** The events to show: already filtered by the distance, if one is chosen. */
  events: EventListing[];
  /** The zone chosen with the distance filter, or null before any choice (the map opens on the nearest events). */
  distance: MapDistance | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** A group of events at one spot was tapped: the page lists them. */
  onOpenGroup: (events: EventListing[]) => void;
};

/** What is drawn on the map (an event or a group), the MapLibre marker and the element React draws it into. */
type Pin = { mark: MapMark; element: HTMLElement; marker: Marker };

/**
 * The map, drawn with MapLibre GL (WebGL) only in the browser: the library is loaded when the map is first shown,
 * so the other pages do not download it. Every event is a round pin with its own picture (a MapLibre marker whose
 * content React draws through a portal), so each one can be recognised at a glance. Pins never cover each other:
 * events too close at the current zoom become one group pin (map-groups.ts), which splits as the map comes closer.
 * The searched place is a ring; the button in the corner shows where the visitor is, as a blue dot.
 */
export function EventMap({ center, events, distance, selectedId, onSelect, onOpenGroup }: EventMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const createMarker = useRef<((element: HTMLElement) => Marker) | null>(null);
  const [ready, setReady] = useState(false);
  const theme = useTheme();
  const drawnTheme = useRef(theme);
  const [pins, setPins] = useState<Pin[]>([]);
  // The map's own event handlers live as long as the map: they read the latest values through these refs.
  const select = useRef(onSelect);
  select.current = onSelect;
  const openGroup = useRef(onOpenGroup);
  openGroup.current = onOpenGroup;
  const latestCenter = useRef(center);
  latestCenter.current = center;
  const t = useMessages();
  // The view the map opened with for this search and distance; the button under the zoom brings it back.
  const showStartingView = useRef(() => {});
  showStartingView.current = () => {
    const instance = map.current;
    if (!instance) return;
    const bounds = distance ? zoneBounds(center, distance) : firstViewBounds(center, events);
    instance.fitBounds(bounds, { padding: distance ? ZONE_PADDING : PINS_PADDING, maxZoom: 15, duration: 600 });
  };

  useEffect(() => {
    let cancelled = false;
    void import("maplibre-gl").then((maplibre) => {
      if (cancelled || !container.current) return;
      maplibre.setWorkerUrl(workerUrl);
      drawnTheme.current = shownTheme();
      const instance = new maplibre.Map({
        container: container.current,
        style: MAP_STYLES[drawnTheme.current],
        center: [latestCenter.current.longitude, latestCenter.current.latitude],
        zoom: 11,
        maxZoom: MAX_MAP_ZOOM,
        attributionControl: { compact: true },
      });
      map.current = instance;
      createMarker.current = (element) => new maplibre.Marker({ element, anchor: "bottom" });
      instance.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      instance.addControl(
        new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }),
        "top-right",
      );
      instance.addControl(startingViewControl(t.map.startingView, () => showStartingView.current()), "top-right");

      instance.on("load", () => {
        // The chosen zone: a soft disc with a dashed edge, under everything else. Its opacity fades in and out.
        const colors = ownLayerColors();
        instance.addSource("zone", { type: "geojson", data: NOTHING });
        instance.addLayer({
          id: "zone-fill",
          type: "fill",
          source: "zone",
          paint: { ...colors["zone-fill"], "fill-opacity": 0.08, "fill-opacity-transition": { duration: 400 } },
        });
        instance.addLayer({
          id: "zone-edge",
          type: "line",
          source: "zone",
          paint: { ...colors["zone-edge"], "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.7 },
        });
        instance.addSource("center", { type: "geojson", data: point(latestCenter.current) });
        instance.addLayer({
          id: "center",
          type: "circle",
          source: "center",
          paint: { "circle-radius": 9, "circle-color": "rgba(0,0,0,0)", "circle-stroke-width": 3, ...colors.center },
        });
        collapseCredits(instance);
        setReady(true);
      });
      // A tap on the map itself (not on a pin, which handles its own tap) closes the event panel.
      instance.on("click", (click) => {
        if (!(click.originalEvent.target as Element).closest(".event-pin")) select.current(null);
      });
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // The map is created once; new searches update the pins below.
  }, []);

  // Another theme: the map changes style under the pins, keeping its position, the zone and the searched place.
  useEffect(() => {
    if (!ready || drawnTheme.current === theme) return;
    drawnTheme.current = theme;
    map.current?.setStyle(MAP_STYLES[theme], { transformStyle: keepOwnLayers });
  }, [ready, theme]);

  // A new search or another distance regroups the events; the same events again (e.g. after saving one) change
  // nothing, so the map stays where the visitor put it. After each zoom the pins are redrawn for the new zoom:
  // a pin that is still there keeps its element (no flicker), only the new ones drop in.
  const eventIds = events.map((event) => event.id).join(",");
  useEffect(() => {
    const instance = map.current;
    const makeMarker = createMarker.current;
    if (!ready || !instance || !makeMarker) return;

    const groups = new MapGroups(events);
    let drawn = new Map<string, Pin>();
    const redraw = () => {
      const next = new Map<string, Pin>();
      for (const mark of groups.marksAt(instance.getZoom())) {
        const kept = drawn.get(mark.key);
        if (kept) kept.marker.setLngLat([mark.at.longitude, mark.at.latitude]);
        const element = kept?.element ?? document.createElement("div");
        const marker = kept?.marker ?? makeMarker(element).setLngLat([mark.at.longitude, mark.at.latitude]).addTo(instance);
        next.set(mark.key, { mark, element, marker });
      }
      for (const [key, pin] of drawn) if (!next.has(key)) pin.marker.remove();
      drawn = next;
      setPins([...next.values()]);
    };
    redraw();
    instance.on("zoomend", redraw);
    return () => {
      instance.off("zoomend", redraw);
      drawn.forEach((pin) => pin.marker.remove());
    };
  }, [ready, eventIds]);

  // A group opens by zooming in to where it splits; events at one spot never split, so they are listed instead.
  const openMark = (mark: Extract<MapMark, { kind: "group" }>) => {
    const instance = map.current;
    if (!instance) return;
    if (mark.splitsAtZoom > MAX_MAP_ZOOM) return openGroup.current(mark.events);
    onSelect(null);
    instance.easeTo({ center: [mark.at.longitude, mark.at.latitude], zoom: mark.splitsAtZoom, duration: 500 });
  };

  // The view: the whole chosen zone, or (before any choice) the searched place and its nearest events.
  // It moves on a new search or a new distance, not when the same events come back.
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    (instance.getSource("center") as GeoJSONSource).setData(point(center));
    (instance.getSource("zone") as GeoJSONSource).setData(distance ? zoneCircle(center, distance) : NOTHING);
    showStartingView.current();
  }, [ready, center.latitude, center.longitude, distance, distance ? "" : eventIds]);

  // The chosen event's pin (or the group it is in) comes in front, and the map glides to put the event in the
  // part the panel leaves free. It runs when the choice changes, not on every zoom.
  useEffect(() => {
    for (const pin of pins) pin.element.style.zIndex = holds(pin.mark, selectedId) ? "1" : "";
  }, [pins, selectedId]);
  useEffect(() => {
    const chosen = events.find((event) => event.id === selectedId);
    const instance = map.current;
    if (!chosen || !instance) return;
    const offset = instance.getContainer().clientWidth < WIDE_MAP ? PIN_OFFSET.narrow : PIN_OFFSET.wide;
    instance.easeTo({ center: [chosen.longitude, chosen.latitude], offset, duration: 400 });
  }, [selectedId]);

  return (
    <>
      <div ref={container} className="size-full" />
      {pins.map(({ mark, element }) =>
        createPortal(
          mark.kind === "event" ? (
            <EventPin event={mark.event} selected={mark.event.id === selectedId} onSelect={() => onSelect(mark.event.id)} />
          ) : (
            <EventGroupPin
              events={mark.events}
              samePlace={mark.splitsAtZoom > MAX_MAP_ZOOM}
              selected={holds(mark, selectedId)} onOpen={() => openMark(mark)} />
          ),
          element,
          mark.key,
        ),
      )}
    </>
  );
}

/**
 * A MapLibre button under zoom and position: back to the view the map opened with, after zooming or dragging far.
 * Built by hand because MapLibre has no such control; its look comes from the other buttons (app.css).
 */
function startingViewControl(label: string, onPress: () => void): IControl {
  const group = document.createElement("div");
  group.className = "maplibregl-ctrl maplibregl-ctrl-group";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "starting-view-button";
  button.title = label;
  button.setAttribute("aria-label", label);
  // Four corners of a frame: "show it all".
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/></svg>';
  button.addEventListener("click", onPress);
  group.appendChild(button);
  return { onAdd: () => group, onRemove: () => group.remove() };
}

/** Whether this pin shows the chosen event, on its own or inside a group. */
function holds(mark: MapMark, id: string | null): boolean {
  return mark.kind === "event" ? mark.event.id === id : mark.events.some((event) => event.id === id);
}

/**
 * MapLibre opens the credits (OpenStreetMap licence) on small maps and closes them only at the first drag: here they
 * start closed, as the round (i) button that opens them. Closed or open, they stay on the map, as the licence asks.
 */
function collapseCredits(instance: MapLibreMap) {
  const credits = instance.getContainer().querySelector(".maplibregl-ctrl-attrib.maplibregl-compact");
  credits?.classList.remove("maplibregl-compact-show");
  credits?.removeAttribute("open");
}

function point({ latitude, longitude }: Coordinates) {
  return { type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates: [longitude, latitude] } };
}

/** An empty layer: no zone chosen. */
const NOTHING = { type: "FeatureCollection" as const, features: [] };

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
