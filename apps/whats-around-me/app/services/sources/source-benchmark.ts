import { DATA_SOURCES, eventDataSource, type DataSource } from "../../models/data-source";
import { hasExactPlace } from "../../models/event-gaps";
import { INTEREST_DAYS, scoreOf, type SourceMeasures, type SourceScore } from "../../models/source-score";
import { dayIn } from "../../models/time-zone";
import type { AllSourceFacts, EventFacts, SourceFactsRepository } from "./source-facts-repository";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Fewer days of imports say nothing about how many new events a month brings. */
const MIN_IMPORT_DAYS = 7;
const CATEGORIES = 10;

export interface MeasuredSource {
  measures: SourceMeasures;
  score: SourceScore;
}

/** One licence and area; the towns on the same platform are together, with each of them in `members`. */
export interface BenchmarkedSource extends MeasuredSource {
  source: DataSource;
  members: ({ name: string } & MeasuredSource)[];
}

/** How the sources do, one against the other (docs/source-benchmark.md). Everything is worked out when asked. */
export class SourceBenchmark {
  constructor(
    private readonly repository: Pick<SourceFactsRepository, "read">,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async run(): Promise<BenchmarkedSource[]> {
    const now = this.now();
    const facts = await this.repository.read(dayIn(new Date(now.getTime() - INTEREST_DAYS * DAY_MS), "UTC"));
    const doubled = new Set(facts.events.flatMap(({ id, duplicateOf }) => (duplicateOf ? [id, duplicateOf] : [])));
    const names = new Set([...facts.events, ...facts.imports].map(({ source }) => source));

    return DATA_SOURCES.filter(({ usedFor }) => usedFor === "events").map((source) => {
      const own = [...names].filter((name) => eventDataSource(name)?.id === source.id).sort();
      const measured = (group: string[]) => {
        const measures = measure(only(facts, new Set(group)), doubled, now);
        return { measures, score: scoreOf(measures) };
      };
      return { source, ...measured(own), members: own.length > 1 ? own.map((name) => ({ name, ...measured([name]) })) : [] };
    });
  }
}

function only({ events, imports, engagement }: AllSourceFacts, sources: Set<string>): AllSourceFacts {
  const own = ({ source }: { source: string }) => sources.has(source);
  return { events: events.filter(own), imports: imports.filter(own), engagement: engagement.filter(own) };
}

function measure({ events, imports, engagement }: AllSourceFacts, doubled: Set<string>, now: Date): SourceMeasures {
  const share = (has: (event: EventFacts) => boolean) => (events.length === 0 ? 0 : events.filter(has).length / events.length);
  const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
  const runs = total(imports.map((facts) => facts.runs));
  const lastNewAt = Math.max(0, ...imports.map((facts) => facts.lastNewAt ?? 0));
  return {
    events: events.length,
    opened: total(engagement.map((facts) => facts.opened)),
    actions: total(engagement.map((facts) => facts.actions)),
    newPerMonth: newPerMonth(imports, now),
    uniqueShare: share(({ id }) => !doubled.has(id)),
    variety: variety(events),
    placeShare: share(({ venueName, address }) => hasExactPlace({ venueName, address })),
    timesShare: share((event) => event.hasTimes),
    descriptionShare: share((event) => event.hasDescription),
    priceShare: share((event) => event.hasPrice),
    daysAhead: daysAhead(events, now),
    importsOkShare: runs === 0 ? null : total(imports.map((facts) => facts.ok)) / runs,
    daysSinceNew: lastNewAt === 0 ? null : Math.floor((now.getTime() - lastNewAt) / DAY_MS),
  };
}

function newPerMonth(imports: AllSourceFacts["imports"], now: Date): number | null {
  if (imports.length === 0) return null;
  const days = (now.getTime() - Math.min(...imports.map((facts) => facts.firstRunAt))) / DAY_MS;
  return days < MIN_IMPORT_DAYS ? null : Math.round((imports.reduce((sum, facts) => sum + facts.added, 0) / days) * 30);
}

/** Shannon's evenness over the categories. */
function variety(events: EventFacts[]): number {
  const counts = new Map<string, number>();
  for (const { category } of events) counts.set(category, (counts.get(category) ?? 0) + 1);
  const entropy = [...counts.values()].reduce((sum, count) => sum - (count / events.length) * Math.log(count / events.length), 0);
  return Math.abs(entropy) / Math.log(CATEGORIES);
}

function daysAhead(events: EventFacts[], now: Date): number | null {
  const today = Date.parse(dayIn(now, "UTC"));
  const ahead = events.map(({ firstDay }) => Math.round((Date.parse(firstDay) - today) / DAY_MS)).filter((days) => days >= 0).sort((a, b) => a - b);
  return ahead.length === 0 ? null : ahead[Math.floor(ahead.length / 2)];
}
