import { and, asc, eq, gt, lte } from "drizzle-orm";

import type { Database } from "../../database/database";
import { searchedPlace } from "../../database/schema";
import type { SearchedPlace, SearchedPlaceStore } from "./place-allowance";

/** The places of someone with an account (table "searched_place"): the same on all their devices. */
export class AccountPlaces implements SearchedPlaceStore {
  /** One request looks at them twice (check, use). */
  private read: { moment: Date; places: Promise<SearchedPlace[]> } | null = null;

  constructor(
    private readonly db: Database,
    private readonly userId: string,
  ) {}

  since(moment: number): Promise<SearchedPlace[]> {
    this.read ??= { moment: new Date(moment), places: this.select(new Date(moment)) };
    return this.read.places;
  }

  /** The new one takes the place of those that no longer count: at most a handful of rows per person. */
  async add({ searchedAt, ...place }: SearchedPlace): Promise<void> {
    const expired = this.read?.moment ?? new Date(0);
    await this.db.batch([
      this.db.delete(searchedPlace).where(and(eq(searchedPlace.userId, this.userId), lte(searchedPlace.searchedAt, expired))),
      this.db.insert(searchedPlace).values({ ...place, userId: this.userId, searchedAt: new Date(searchedAt) }).onConflictDoNothing(),
    ]);
  }

  private async select(moment: Date): Promise<SearchedPlace[]> {
    const rows = await this.db
      .select()
      .from(searchedPlace)
      .where(and(eq(searchedPlace.userId, this.userId), gt(searchedPlace.searchedAt, moment)))
      .orderBy(asc(searchedPlace.searchedAt));
    return rows.map(({ name, latitude, longitude, searchedAt }) => ({ name, latitude, longitude, searchedAt: searchedAt.getTime() }));
  }
}
