import type { Location } from "../../models/location";
import type { Geocoder, GeocodingLanguage } from "./geocoder";

/** Shared between requests: remembers until when each service should be skipped. */
export type CircuitBreakerState = Map<string, number>;

export class CircuitOpenError extends Error {
  constructor(name: string) {
    super(`${name} is paused after a recent failure`);
    this.name = "CircuitOpenError";
  }
}

/**
 * Decorator (Circuit Breaker pattern): after a failure, stop calling the service for a while
 * and fail immediately, so the fallback answers at once instead of waiting for another timeout.
 */
export class CircuitBreakerGeocoder implements Geocoder {
  private static readonly PAUSE_MS = 5 * 60 * 1000;

  constructor(
    private readonly name: string,
    private readonly inner: Geocoder,
    private readonly state: CircuitBreakerState,
  ) {}

  search(text: string, language: GeocodingLanguage): Promise<Location[]> {
    return this.guard(() => this.inner.search(text, language));
  }

  reverse(latitude: number, longitude: number, language: GeocodingLanguage): Promise<Location> {
    return this.guard(() => this.inner.reverse(latitude, longitude, language));
  }

  private async guard<T>(call: () => Promise<T>): Promise<T> {
    const pausedUntil = this.state.get(this.name) ?? 0;
    if (Date.now() < pausedUntil) throw new CircuitOpenError(this.name);
    try {
      return await call();
    } catch (error) {
      this.state.set(this.name, Date.now() + CircuitBreakerGeocoder.PAUSE_MS);
      throw error;
    }
  }
}
