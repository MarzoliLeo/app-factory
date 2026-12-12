// Shapes returned by the Ticketmaster Discovery API v2 (only the fields we use).
// Docs: https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/

export interface TicketmasterSearchResponse {
  _embedded?: { events: TicketmasterEvent[] };
}

export interface TicketmasterEvent {
  id: string;
  name: string;
  url: string;
  info?: string;
  description?: string;
  dates: {
    start: { localDate: string };
    end?: { localDate?: string };
  };
  classifications?: { segment?: { name: string } }[];
  /** The same picture in several sizes and shapes ("16_9", "3_2", "4_3"). */
  images?: TicketmasterImage[];
  _embedded?: { venues?: TicketmasterVenue[] };
}

export interface TicketmasterImage {
  url: string;
  ratio?: string;
  width?: number;
  height?: number;
}

export interface TicketmasterVenue {
  name?: string;
  address?: { line1?: string };
  city?: { name?: string };
  location?: { latitude: string; longitude: string };
}
