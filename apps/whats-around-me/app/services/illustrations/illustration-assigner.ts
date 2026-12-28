import { categoryOf, ILLUSTRATIONS } from "../../models/illustration";
import { boxContaining } from "../geo/distance";
import type { IllustrationRow, StoredEventRepository } from "../import/stored-event-repository";
import { NEAR_KM, pickIllustrations, type IllustratedEvent, type PlacedEvent } from "./illustration-picker";

type Events = Pick<StoredEventRepository, "illustrationsOf" | "illustratedIn" | "setIllustrations">;

/**
 * Gives an illustrative image to the events of a source that have none yet (new ones, and those written before the
 * images existed), or whose type changed. Called after every import and every published submission. The choice is
 * kept in the event table, so an event always shows the same image (illustration-picker.ts says how it is chosen).
 */
export class IllustrationAssigner {
  constructor(
    private readonly events: Events,
    private readonly today: () => string = () => new Date().toISOString().slice(0, 10),
    private readonly catalogue = ILLUSTRATIONS,
  ) {}

  /** Returns how many events got an image. */
  async assignMissing(source: string): Promise<number> {
    const toAssign: PlacedEvent[] = (await this.events.illustrationsOf(source)).filter(
      (row) => this.catalogue.of(row.category).length > 0 && !this.suits(row),
    );
    if (toAssign.length === 0) return 0;

    // Only events still to come count: an image used by something already over can be used again.
    const nearby = (await this.events.illustratedIn(boxContaining(toAssign, NEAR_KM), this.today())).filter(
      (row): row is IllustratedEvent => this.suits(row),
    );
    const chosen = pickIllustrations(toAssign, nearby, this.catalogue);
    await this.events.setIllustrations(chosen);
    return chosen.size;
  }

  /** It has an image, still in the list and of its type. */
  private suits(row: IllustrationRow): boolean {
    return this.catalogue.has(row.illustration) && categoryOf(row.illustration) === row.category;
  }
}
