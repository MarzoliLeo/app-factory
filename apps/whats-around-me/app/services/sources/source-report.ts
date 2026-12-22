import { eventDataSource, SOURCE_AREAS, type SourceArea } from "../../models/data-source";
import { addDays } from "../../models/day-range";
import { INTEREST_DAYS } from "../../models/source-score";
import { dayIn } from "../../models/time-zone";
import type { CoverageHistoryRepository, DayCoverage } from "./coverage-history-repository";
import type { BenchmarkedSource, SourceBenchmark } from "./source-benchmark";
import type { ContactFacts, DailyFacts, ManualTaskFacts, SourceFactsRepository } from "./source-facts-repository";
import { TownCoverage, type AreaCoverage, type SourceTowns, type TownList } from "./town-coverage";

export interface ReportedSource extends BenchmarkedSource {
  towns: SourceTowns;
  /** False until its first import: ready, but on hold. */
  started: boolean;
}

/** One column of a trend. */
export interface DayValue {
  day: string;
  value: number;
}

export interface AreaReport {
  area: SourceArea;
  coverage: AreaCoverage;
  /** Towns with events, from the first day saved to now. */
  history: DayValue[];
  /** Events the sources gave, day by day. */
  trend: DayValue[];
  /** Sites still to write to, written to, and answered. */
  contacts: Record<ContactFacts["status"], number>;
  sources: ReportedSource[];
}

export interface SourceReport {
  areas: AreaReport[];
  manualTasks: ManualTaskFacts[];
}

const SOON_DAYS = 30;
/** As many columns as fit on a phone: a longer history shows one day every two, then every three… */
const MAX_HISTORY_DAYS = 60;

/** What the page /admin/sources shows: how much of each area the app covers, and how each source does. */
export class SourceReporter {
  constructor(
    private readonly repository: SourceFactsRepository,
    private readonly history: CoverageHistoryRepository,
    private readonly benchmark: SourceBenchmark,
    private readonly towns: TownList,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async report(): Promise<SourceReport> {
    const now = this.now();
    const today = dayIn(now, "UTC");
    const [facts, history, daily, contacts, manualTasks] = await Promise.all([
      this.repository.read(addDays(today, -INTEREST_DAYS)),
      this.history.all(),
      this.repository.daily(),
      this.repository.contacts(),
      this.repository.manualTasks(),
    ]);
    const sources = this.benchmark.run(facts, now);
    const coverage = new TownCoverage(this.towns, facts.events.filter(({ lastDay }) => lastDay >= today));
    const covered = Object.fromEntries(
      SOURCE_AREAS.map((area) => [area, coverage.of(area, today, addDays(today, SOON_DAYS))]),
    ) as Record<SourceArea, AreaCoverage>;
    const ran = new Set(facts.imports.map(({ source }) => eventDataSource(source)?.id));
    return {
      areas: SOURCE_AREAS.map((area) => ({
        area,
        coverage: covered[area],
        history: historyOf(history.filter((saved) => saved.area === area), { day: today, value: covered[area].covered }),
        trend: trendOf(daily.filter(({ source }) => eventDataSource(source)?.area === area)),
        contacts: contactsOf(contacts, area),
        sources: sources
          .filter(({ source }) => source.area === area)
          .map((source) => ({ ...source, towns: coverage.ofSource(area, source.source.id), started: ran.has(source.source.id) }))
          .sort((a, b) => (b.score.total ?? -1) - (a.score.total ?? -1) || b.measures.events - a.measures.events),
      })),
      manualTasks,
    };
  }
}

/** The saved days, then how it is now in place of this morning's; evenly spaced when they are many. */
function historyOf(saved: DayCoverage[], now: DayValue): DayValue[] {
  const days = [...saved.filter(({ day }) => day < now.day).map(({ day, coveredTowns }) => ({ day, value: coveredTowns })), now];
  const step = Math.ceil(days.length / MAX_HISTORY_DAYS);
  return days.filter((_, index) => (days.length - 1 - index) % step === 0);
}

/** On a day a source failed, its events of the day before are still in the app: they count. */
function trendOf(daily: DailyFacts[]): AreaReport["trend"] {
  const last = new Map<string, number>();
  const days = [...new Set(daily.map(({ day }) => day))].sort();
  return days.map((day) => {
    for (const { source, received } of daily.filter((facts) => facts.day === day)) last.set(source, received);
    return { day, value: [...last.values()].reduce((sum, events) => sum + events, 0) };
  });
}

function contactsOf(contacts: ContactFacts[], area: SourceArea): AreaReport["contacts"] {
  const counts = { to_write: 0, sent: 0, granted: 0, refused: 0 };
  for (const contact of contacts) if (contact.area === area) counts[contact.status] = contact.sites;
  return counts;
}
