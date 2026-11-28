import type { Event } from "../../../../models/event";
import type { EventProvider, EventQuery } from "../../event-provider";
import type { TicketmasterClient } from "./ticketmaster-client";
import type { TicketmasterEventMapper } from "./ticketmaster-event-mapper";

/** Concerts, theatre and sport from Ticketmaster. Registered only when an API key is configured. */
export class TicketmasterProvider implements EventProvider {
  readonly name = "ticketmaster";

  constructor(
    private readonly client: TicketmasterClient,
    private readonly mapper: TicketmasterEventMapper,
  ) {}

  async search(query: EventQuery): Promise<Event[]> {
    const events = await this.client.searchEvents(query);
    return events.map((raw) => this.mapper.toEvent(raw)).filter((event): event is Event => event !== null);
  }
}
