import { createCookie } from "react-router";
import { z } from "zod";

import { PLACE_WINDOW_HOURS } from "../../../models/plan";
import type { SearchedPlace, SearchedPlaceStore } from "./place-allowance";

const placesSchema = z.array(z.object({ name: z.string(), latitude: z.number(), longitude: z.number(), searchedAt: z.number() }));

/**
 * The places of a visitor without an account, in a cookie of their own browser: nothing about them reaches our
 * database. It is signed, so it cannot be changed; whoever deletes it starts again, and that is accepted.
 */
export class VisitorPlaces implements SearchedPlaceStore {
  private readonly cookie;
  /** The Set-Cookie header to send back, when a place was added. */
  setCookie: string | null = null;

  constructor(
    private readonly cookieHeader: string | null,
    secret: string,
  ) {
    this.cookie = createCookie("places", { path: "/", sameSite: "lax", httpOnly: true, secure: !import.meta.env.DEV, maxAge: PLACE_WINDOW_HOURS * 60 * 60, secrets: [secret] });
  }

  async since(moment: number): Promise<SearchedPlace[]> {
    const { data = [] } = placesSchema.safeParse(await this.cookie.parse(this.cookieHeader));
    return data.filter(({ searchedAt }) => searchedAt > moment);
  }

  async add(place: SearchedPlace): Promise<void> {
    const kept = await this.since(place.searchedAt - PLACE_WINDOW_HOURS * 60 * 60 * 1000);
    this.setCookie = await this.cookie.serialize([...kept, place]);
  }
}
