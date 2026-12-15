import { useState } from "react";

export type DeviceLocationState = "idle" | "locating" | "denied";

/** Asks the browser for the device position once; reports progress and refusal. */
export function useDeviceLocation(onLocated: (latitude: number, longitude: number) => void) {
  const [state, setState] = useState<DeviceLocationState>("idle");

  function requestLocation() {
    if (!("geolocation" in navigator)) {
      setState("denied");
      return;
    }
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState("idle");
        onLocated(coords.latitude, coords.longitude);
      },
      () => setState("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  }

  /** Forgets a refusal, once the visitor has read it or moved on. */
  const forgetRefusal = () => setState((now) => (now === "denied" ? "idle" : now));

  return { state, requestLocation, forgetRefusal };
}
