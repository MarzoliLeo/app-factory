import type { Coordinates } from "../../models/location";
import type { Theme } from "../../models/theme";
import { shownTheme } from "../../hooks/use-theme";
import { collapseCredits, loadMapLibre, MAP_STYLES } from "./live-map";

/** Close enough to read the names of the streets around. */
const ZOOM = 15.5;

/** A small map of one spot, to look at: it does not move under the finger that scrolls the page. */
export interface StillMap {
  /** Stands on the spot: the page draws into it. */
  pin: HTMLElement;
  show: (at: Coordinates) => void;
  recolour: (theme: Theme) => void;
  close: () => void;
}

export async function openStillMap(parent: HTMLElement, at: Coordinates): Promise<StillMap> {
  const maplibre = await loadMapLibre();
  const container = document.createElement("div");
  container.className = "size-full";
  parent.appendChild(container);
  let theme = shownTheme();
  const center = ({ longitude, latitude }: Coordinates): [number, number] => [longitude, latitude];
  const map = new maplibre.Map({ container, style: MAP_STYLES[theme], center: center(at), zoom: ZOOM, interactive: false, attributionControl: { compact: true } });
  map.once("load", () => collapseCredits(map));
  const pin = document.createElement("div");
  const marker = new maplibre.Marker({ element: pin, anchor: "center" }).setLngLat(center(at)).addTo(map);
  return {
    pin,
    show(next) {
      marker.setLngLat(center(next));
      map.jumpTo({ center: center(next) });
    },
    recolour(next) {
      if (next === theme) return;
      theme = next;
      map.setStyle(MAP_STYLES[next]);
    },
    close() {
      map.remove();
      container.remove();
    },
  };
}
