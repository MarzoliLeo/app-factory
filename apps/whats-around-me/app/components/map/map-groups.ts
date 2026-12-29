import Supercluster from "supercluster";

import type { EventOutline } from "../../models/event-listing";

/**
 * How close two pins may come, in screen pixels, before they become one group. A pin is 44 px wide: with 64 px
 * between centres there is always some map between two pictures, so they never cover each other.
 */
const GROUP_RADIUS_PX = 64;
/** The deepest zoom the map allows. Events still grouped there share one spot: the group opens as a list. */
export const MAX_MAP_ZOOM = 18;

type Spot = { longitude: number; latitude: number };

/** One thing drawn on the map at the current zoom: a single event, or a group of events too close to tell apart. */
export type MapMark =
  | { kind: "event"; key: string; event: EventOutline; at: Spot }
  | {
      kind: "group";
      key: string;
      /** The group's events, the featured ones first, then the nearest to the searched place: the first one's picture is shown. */
      events: EventOutline[];
      at: Spot;
      /** The zoom at which the group splits; above MAX_MAP_ZOOM it never does (one venue, several events). */
      splitsAtZoom: number;
    };

/** [west, south, east, north]. */
export type MapBox = [number, number, number, number];
const WORLD: MapBox = [-180, -85, 180, 85];

type EventProperties = { event: EventOutline };

/**
 * Groups the events that would overlap on screen. The work is done by Supercluster (the same library MapLibre uses
 * inside): it indexes the events once, then answers in a few milliseconds which groups exist at each zoom level.
 * Everything happens in the browser on the events already found: no request to the server.
 */
export class MapGroups {
  private readonly index = new Supercluster<EventProperties>({
    radius: GROUP_RADIUS_PX,
    // MapLibre's tiles are 512 px: with the same extent, Supercluster's distances are screen pixels.
    extent: 512,
    // Groups are kept up to the deepest zoom, so events at the very same spot never end up on top of each other.
    maxZoom: MAX_MAP_ZOOM + 1,
  });

  constructor(events: EventOutline[]) {
    this.index.load(
      events.map((event) => ({
        type: "Feature" as const,
        properties: { event },
        geometry: { type: "Point" as const, coordinates: [event.longitude, event.latitude] },
      })),
    );
  }

  /**
   * What to draw at this zoom, inside the box. Groups only change at whole zoom levels; in between the map just stretches, so pins
   * only move apart. Each mark has a key that stays the same while it exists, so a pin is not redrawn on every move.
   */
  marksAt(zoom: number, box = WORLD): MapMark[] {
    const level = Math.min(Math.floor(zoom), MAX_MAP_ZOOM);
    return this.index.getClusters(box, level).map((feature) => {
      const [longitude, latitude] = feature.geometry.coordinates;
      const at = { longitude, latitude };
      if (!("cluster" in feature.properties)) {
        const { event } = feature.properties as EventProperties;
        return { kind: "event", key: event.id, event, at };
      }
      const clusterId = feature.properties.cluster_id;
      const events = this.index
        .getLeaves(clusterId, Number.POSITIVE_INFINITY)
        .map((leaf) => leaf.properties.event)
        .sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false) || a.distanceKm - b.distanceKm);
      return {
        kind: "group",
        key: events.map((event) => event.id).sort().join(","),
        events,
        at,
        splitsAtZoom: this.index.getClusterExpansionZoom(clusterId),
      };
    });
  }
}

/** [[west, south], [east, north]] around some events: the view that opens a group. */
export function boundsOf(events: EventOutline[]): [[number, number], [number, number]] {
  const longitudes = events.map((event) => event.longitude);
  const latitudes = events.map((event) => event.latitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}

/** The events a tap can open at once: those with a pin of their own, and the groups that open as a list. */
export function openableEvents(marks: MapMark[]): EventOutline[] {
  return marks.flatMap((mark) => (mark.kind === "event" ? [mark.event] : mark.splitsAtZoom > MAX_MAP_ZOOM ? mark.events : []));
}
