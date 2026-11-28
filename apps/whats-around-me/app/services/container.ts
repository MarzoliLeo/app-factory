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
import { PhotonGeocoder } from "./geo/photon-geocoder";
import { TravelTimeEstimator } from "./geo/travel-time-estimator";
import { CachedJsonFetcher } from "./http/cached-json-fetcher";
import { FetchJsonFetcher } from "./http/json-fetcher";

const USER_AGENT = "whats-around-me/0.1";
const SIX_HOURS = 6 * 60 * 60;

export function createFindEventsUseCase(env: Env): FindEventsUseCase {
  const http = new FetchJsonFetcher(USER_AGENT);
  const events = new EventSearchService(createProviders(env, http), new TravelTimeEstimator());
  return new FindEventsUseCase(new PhotonGeocoder(http), events);
}

function createProviders(env: Env, http: FetchJsonFetcher): EventProvider[] {
  const providers: EventProvider[] = [
    new EmiliaRomagnaTourismProvider(new ErtClient(new CachedJsonFetcher(http, SIX_HOURS)), new ErtEventMapper()),
  ];
  if (env.TICKETMASTER_API_KEY) {
    const client = new TicketmasterClient(http, env.TICKETMASTER_API_KEY);
    providers.push(new TicketmasterProvider(client, new TicketmasterEventMapper()));
  }
  return providers;
}
