import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { GeoJSONSource, MapMouseEvent, Marker } from "maplibre-gl";

import { useMessages } from "../../hooks/use-messages";
import { useTheme } from "../../hooks/use-theme";
import type { Coordinates } from "../../models/location";
import type { EventOutline } from "../../models/event-listing";
import { firstViewBounds } from "./event-points";
import { EventGroupPin } from "./event-group-pin";
import { EventPin } from "./event-pin";
import { NOTHING, openMap, point, recolour, type LiveMap } from "./live-map";
import { MapGroups, MAX_MAP_ZOOM, openableEvents, type MapBox, type MapMark } from "./map-groups";
import { zoneBounds, zoneCircle, type MapDistance } from "./map-distance";

/** The search bar and the distances lie over the top of the map: the views below stay clear of them, in pixels. */
const CONTROLS_HEIGHT = 150;
/** A pin stands above its spot (picture, point and star: ~75 px): the northernmost one needs that much more room. */
const PINS_PADDING = { top: CONTROLS_HEIGHT + 75, bottom: 40, left: 40, right: 40 };
/** The zone's circle can go closer to the edges: it is a line, not a pin. */
const ZONE_PADDING = { top: CONTROLS_HEIGHT, bottom: 28, left: 20, right: 20 };

/** From this width the event panel stands on the left of the map instead of at the bottom (Tailwind's "md"). */
const WIDE_MAP = 768;
/** Where the chosen pin goes, from the centre of the map: in the part the panel leaves free. */
const PIN_OFFSET = { narrow: [0, -50] as [number, number], wide: [0, 0] as [number, number] };

export type EventMapProps = {
  center: Coordinates;
  /** The events to show: already filtered by the distance, if one is chosen. */
  events: EventOutline[];
  /** The zone chosen with the distance filter, or null before any choice (the map opens on the nearest events). */
  distance: MapDistance | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** A group of events at one spot was tapped: the page lists them. */
  onOpenGroup: (events: EventOutline[]) => void;
  /** The events a tap could open in the part of the map in sight, each time it changes: to have them ready. */
  onInSight: (events: EventOutline[]) => void;
};

/** Pins are drawn a little beyond the edges, in parts of the visible map: a drag finds them already there. */
const DRAWN_BEYOND = 0.5;

/** What is drawn on the map (an event or a group), the MapLibre marker and the element React draws it into. */
type Pin = { mark: MapMark; element: HTMLElement; marker: Marker };

/**
 * The events on the map of this tab (live-map.ts), only in the browser. Every event is a round pin with its own picture
 * (a MapLibre marker whose content React draws through a portal), so each one can be recognised at a glance. Pins never cover each other:
 * events too close at the current zoom become one group pin (map-groups.ts), which splits as the map comes closer.
 * The searched place is a ring; the button in the corner shows where the visitor is, as a blue dot.
 */
export function EventMap({ center, events, distance, selectedId, onSelect, onOpenGroup, onInSight }: EventMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LiveMap | null>(null);
  const [ready, setReady] = useState(false);
  const theme = useTheme();
  const [pins, setPins] = useState<Pin[]>([]);
  // The map's own event handlers live as long as the map: they read the latest values through these refs.
  const select = useRef(onSelect);
  select.current = onSelect;
  const openGroup = useRef(onOpenGroup);
  openGroup.current = onOpenGroup;
  const inSight = useRef(onInSight);
  inSight.current = onInSight;
  const latestCenter = useRef(center);
  latestCenter.current = center;
  const t = useMessages();
  // The view the map opened with for this search and distance; the button under the zoom brings it back.
  const showStartingView = useRef((_duration: number) => {});
  showStartingView.current = (duration) => {
    const instance = map.current?.map;
    if (!instance) return;
    const bounds = distance ? zoneBounds(center, distance) : firstViewBounds(center, events);
    instance.fitBounds(bounds, { padding: distance ? ZONE_PADDING : PINS_PADDING, maxZoom: 15, duration });
  };

  // The map of this tab, made at the first visit and kept: it is hung into this page, and taken out on leaving.
  useEffect(() => {
    let cancelled = false;
    void openMap(latestCenter.current).then((live) => {
      if (cancelled || !container.current) return;
      container.current.appendChild(live.element);
      live.map.resize();
      map.current = live;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.element.remove();
      map.current = null;
    };
  }, []);

  // A tap on the map itself (not on a pin, which handles its own tap) closes the event panel; the button in the corner
  // goes back to the view the map opened with.
  useEffect(() => {
    const live = map.current;
    if (!ready || !live) return;
    const onClick = (click: MapMouseEvent) => {
      if (!(click.originalEvent.target as Element).closest(".event-pin")) select.current(null);
    };
    live.map.on("click", onClick);
    live.startingView.onclick = () => showStartingView.current(600);
    return () => void live.map.off("click", onClick);
  }, [ready]);
  useEffect(() => {
    if (!ready || !map.current) return;
    map.current.startingView.title = t.map.startingView;
    map.current.startingView.setAttribute("aria-label", t.map.startingView);
  }, [ready, t]);

  // Another theme: the map changes style under the pins, keeping its position, the zone and the searched place.
  useEffect(() => {
    if (ready && map.current) recolour(map.current, theme);
  }, [ready, theme]);

  // A new search or another distance regroups the events; the same events again (e.g. after saving one) change
  // nothing, so the map stays where the visitor put it. Only the pins in sight are
  // drawn, however many events there are: again after each zoom, and as soon as a drag reaches the edge of the drawn part:
  // a pin that is still there keeps its element (no flicker), only the new ones drop in.
  const eventIds = events.map((event) => event.id).join(",");
  useEffect(() => {
    if (!ready || !map.current) return;
    const { map: instance, createMarker: makeMarker } = map.current;

    const groups = new MapGroups(events);
    let drawn = new Map<string, Pin>();
    let drawnBox: MapBox = [0, 0, 0, 0];
    const redraw = () => {
      const next = new Map<string, Pin>();
      drawnBox = widened(visibleBox(instance));
      const marks = groups.marksAt(instance.getZoom(), drawnBox);
      inSight.current(openableEvents(marks));
      for (const mark of marks) {
        const kept = drawn.get(mark.key);
        if (kept) kept.marker.setLngLat([mark.at.longitude, mark.at.latitude]);
        const element = kept?.element ?? pinElement();
        const marker = kept?.marker ?? makeMarker(element).setLngLat([mark.at.longitude, mark.at.latitude]).addTo(instance);
        next.set(mark.key, { mark, element, marker });
      }
      for (const [key, pin] of drawn) if (!next.has(key)) pin.marker.remove();
      drawn = next;
      setPins([...next.values()]);
    };
    const redrawAtEdge = () => {
      if (!instance.isZooming() && !contains(drawnBox, visibleBox(instance))) redraw();
    };
    redraw();
    instance.on("moveend", redraw);
    instance.on("move", redrawAtEdge);
    return () => {
      instance.off("moveend", redraw);
      instance.off("move", redrawAtEdge);
      drawn.forEach((pin) => pin.marker.remove());
    };
  }, [ready, eventIds]);

  // A group opens by zooming in to where it splits; events at one spot never split, so they are listed instead.
  const openMark = (mark: Extract<MapMark, { kind: "group" }>) => {
    const instance = map.current?.map;
    if (!instance) return;
    if (mark.splitsAtZoom > MAX_MAP_ZOOM) return openGroup.current(mark.events);
    onSelect(null);
    instance.easeTo({ center: [mark.at.longitude, mark.at.latitude], zoom: mark.splitsAtZoom, duration: 500 });
  };

  // The view: the whole chosen zone, or (before any choice) the searched place and its nearest events.
  // It moves on a new search or a new distance, not when the same events come back, even after another tab.
  useEffect(() => {
    const live = map.current;
    if (!ready || !live) return;
    const { map: instance } = live;
    (instance.getSource("center") as GeoJSONSource).setData(point(center));
    (instance.getSource("zone") as GeoJSONSource).setData(distance ? zoneCircle(center, distance) : NOTHING);
    const view = JSON.stringify([center.latitude, center.longitude, distance, distance ? "" : eventIds]);
    if (live.view === view) return;
    showStartingView.current(live.view === null ? 0 : 600);
    live.view = view;
  }, [ready, center.latitude, center.longitude, distance, distance ? "" : eventIds]);

  // The chosen event's pin (or the group it is in) comes in front, over the featured ones, which stand over the others, and the map glides to put the event in the
  // part the panel leaves free. It runs when the choice changes, not on every zoom.
  useEffect(() => {
    for (const pin of pins) pin.element.style.zIndex = holds(pin.mark, selectedId) ? "2" : isFeatured(pin.mark) ? "1" : "";
  }, [pins, selectedId]);
  useEffect(() => {
    const chosen = events.find((event) => event.id === selectedId);
    const instance = map.current?.map;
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

/** A quick second click on a pin is still for the pin: it must not reach the map, which would zoom under the panel. */
function pinElement(): HTMLElement {
  const element = document.createElement("div");
  element.addEventListener("dblclick", (event) => event.stopPropagation());
  return element;
}

function visibleBox(map: LiveMap["map"]): MapBox {
  const bounds = map.getBounds();
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()];
}

function widened([west, south, east, north]: MapBox): MapBox {
  const [x, y] = [(east - west) * DRAWN_BEYOND, (north - south) * DRAWN_BEYOND];
  return [west - x, south - y, east + x, north + y];
}

function contains(outer: MapBox, inner: MapBox): boolean {
  return outer[0] <= inner[0] && outer[1] <= inner[1] && outer[2] >= inner[2] && outer[3] >= inner[3];
}

/** The first of a group is the featured one, if there is any. */
function isFeatured(mark: MapMark): boolean {
  return Boolean((mark.kind === "event" ? mark.event : mark.events[0]).featured);
}

/** Whether this pin shows the chosen event, on its own or inside a group. */
function holds(mark: MapMark, id: string | null): boolean {
  return mark.kind === "event" ? mark.event.id === id : mark.events.some((event) => event.id === id);
}
