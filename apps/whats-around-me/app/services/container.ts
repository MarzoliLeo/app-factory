// Composition root: the only place that knows which concrete classes are used and how they are wired.
// Everything else receives its dependencies through the constructor (dependency injection),
// so swapping a source, a cache or a geocoder means changing this file only.

import { EventSearchService } from "./events/event-search-service";
import type { EventProvider } from "./events/event-provider";
import { EmiliaRomagnaTourismProvider } from "./events/providers/emilia-romagna-tourism/emilia-romagna-tourism-provider";
import { ErtClient } from "./events/providers/emilia-romagna-tourism/ert-client";
import { ErtEventMapper } from "./events/providers/emilia-romagna-tourism/ert-event-mapper";
import { TicketmasterClient } from "./events/providers/ticketmaster/ticketmaster-client";
import { TicketmasterEventMapper } from "./events/providers/ticketmaster/ticketmaster-event-mapper";
import { TicketmasterProvider } from "./events/providers/ticketmaster/ticketmaster-provider";
import { FindEventsUseCase } from "./find-events-use-case";
import { CircuitBreakerGeocoder, type CircuitBreakerState } from "./geo/circuit-breaker-geocoder";
import { FallbackGeocoder } from "./geo/fallback-geocoder";
import type { Geocoder } from "./geo/geocoder";
import { NominatimGeocoder } from "./geo/nominatim-geocoder";
import { PhotonGeocoder } from "./geo/photon-geocoder";
import { TravelTimeEstimator } from "./geo/travel-time-estimator";
import { CachedJsonFetcher } from "./http/cached-json-fetcher";
import { FetchJsonFetcher, type JsonFetcher } from "./http/json-fetcher";
import { MemoryCachedJsonFetcher, type MemoryCacheStore } from "./http/memory-cached-json-fetcher";

const USER_AGENT = "whats-around-me/0.1";
const SIX_HOURS = 6 * 60 * 60;
/** Places do not move: cache geocoding for a long time, as the free services ask. */
const THIRTY_DAYS = 30 * 24 * 60 * 60;

// State that must outlive a single request lives at module level: it lasts as long as the server instance.
const memoryCache: MemoryCacheStore = new Map();
const geocoderCircuits: CircuitBreakerState = new Map();

export function createFindEventsUseCase(env: Env): FindEventsUseCase {
  const http = new FetchJsonFetcher(USER_AGENT);
  const events = new EventSearchService(createProviders(env, http), new TravelTimeEstimator());
  return new FindEventsUseCase(createGeocoder(http), events);
}

/** Two cache layers: server memory first, then the Cloudflare cache (works on custom domains), then the network. */
function cached(http: JsonFetcher, ttlSeconds: number): JsonFetcher {
  return new MemoryCachedJsonFetcher(new CachedJsonFetcher(http, ttlSeconds), ttlSeconds, memoryCache);
}

/** Photon first (no hard rate limit); Nominatim when Photon is down or slow (max 1 request/second). */
function createGeocoder(http: JsonFetcher): Geocoder {
  const cachedHttp = cached(http, THIRTY_DAYS);
  return new FallbackGeocoder([
    new CircuitBreakerGeocoder("photon", new PhotonGeocoder(cachedHttp), geocoderCircuits),
    new CircuitBreakerGeocoder("nominatim", new NominatimGeocoder(cachedHttp), geocoderCircuits),
  ]);
}

function createProviders(env: Env, http: JsonFetcher): EventProvider[] {
  const providers: EventProvider[] = [
    new EmiliaRomagnaTourismProvider(new ErtClient(cached(http, SIX_HOURS)), new ErtEventMapper()),
  ];
  if (env.TICKETMASTER_API_KEY) {
    const client = new TicketmasterClient(http, env.TICKETMASTER_API_KEY);
    providers.push(new TicketmasterProvider(client, new TicketmasterEventMapper()));
  }
  return providers;
}
