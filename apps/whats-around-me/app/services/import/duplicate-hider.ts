import type { Coordinates } from "../../models/location";
import { boxContaining } from "../geo/distance";
import { findDuplicateMarks } from "./duplicate-finder";
import { MAX_DISTANCE_KM } from "./same-event";
import type { StoredEventRepository } from "./stored-event-repository";

/** Shows once the events published twice (duplicate-finder.ts), after some events were written. */
export class DuplicateHider {
  constructor(private readonly events: Pick<StoredEventRepository, "duplicateCandidates" | "markDuplicates">) {}

  /**
   * Looks again for duplicates in the area of the written events. Removed events need nothing: the database itself
   * shows again what was hidden behind them.
   */
  async hideAround(written: Coordinates[]): Promise<void> {
    const candidates = await this.events.duplicateCandidates(boxContaining(written, MAX_DISTANCE_KM));
    await this.events.markDuplicates(findDuplicateMarks(candidates));
  }
}
