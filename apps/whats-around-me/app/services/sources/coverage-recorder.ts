import { SOURCE_AREAS } from "../../models/data-source";
import { dayIn } from "../../models/time-zone";
import type { CoverageHistoryRepository } from "./coverage-history-repository";
import type { SourceFactsRepository } from "./source-facts-repository";
import { TownCoverage, type TownList } from "./town-coverage";

/** Writes down today's coverage of each area. Runs once a day, after the imports of the night (server/worker.ts). */
export class CoverageRecorder {
  constructor(
    private readonly facts: SourceFactsRepository,
    private readonly history: CoverageHistoryRepository,
    private readonly towns: TownList,
  ) {}

  async run(now: Date): Promise<void> {
    const day = dayIn(now, "UTC");
    const events = await this.facts.events();
    const coverage = new TownCoverage(this.towns, events.filter(({ lastDay }) => lastDay >= day));
    await this.history.save(
      SOURCE_AREAS.map((area) => {
        const { covered, events: toCome } = coverage.of(area, day, day);
        return { area, day, coveredTowns: covered, events: toCome };
      }),
    );
  }
}
