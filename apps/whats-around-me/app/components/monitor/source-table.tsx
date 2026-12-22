import type { MonitorMessages } from "../../i18n/monitor-messages";
import type { ReportedSource } from "../../services/sources/source-report";
import { ChevronDownIcon } from "../icons";
import { percent } from "./meter";

const PARTS = ["interest", "contribution", "quality", "reliability"] as const;
/** Under this a part is highlighted: it is what holds the source back. */
const LOW = 35;
const COLUMNS = "md:grid-cols-[minmax(0,1fr)_3.5rem_8.5rem_repeat(4,5.25rem)_4rem_4rem_4rem_1.25rem]";

/** Every source in a row, best first; a row opens (its arrow says so) on what its score is made of. On a phone the columns become a small grid. */
export function SourceTable({ t, sources }: { t: MonitorMessages; sources: ReportedSource[] }) {
  const { source, ...others } = t.columns;
  return (
    <div>
      <div aria-hidden className={`hidden gap-3 border-b border-border pb-2 text-sm font-semibold text-muted md:grid ${COLUMNS}`}>
        <span>{source}</span>
        {Object.entries(others).map(([key, label]) => (
          <span key={key} className={key === "verdict" ? "" : "text-right"}>
            {label}
          </span>
        ))}
      </div>
      <ul className="grid divide-y divide-separator">
        {sources.map((source) => (
          <li key={source.source.id} id={rowId(source.source.id)} className="scroll-mt-4">
            <details className="group">
              <summary className={`grid cursor-pointer list-none grid-cols-4 items-center gap-x-3 gap-y-2.5 rounded-lg py-3.5 transition-colors hover:bg-surface-secondary ${COLUMNS}`}>
                <span className="col-span-4 flex items-center justify-between gap-3 font-bold md:col-span-1">
                  {source.source.name}
                  <Arrow className="md:hidden" />
                </span>
                <Cell label={t.columns.total}>
                  <span className="text-xl leading-none font-extrabold">{source.score.total ?? "–"}</span>
                </Cell>
                <span className="col-span-3 justify-self-start md:col-span-1">
                  <Advice t={t} source={source} />
                </span>
                {PARTS.map((part) => (
                  <Cell key={part} label={t.columns[part]}>
                    <Part value={source.score[part]} />
                  </Cell>
                ))}
                <Cell label={t.columns.events}>{source.measures.events}</Cell>
                <Cell label={t.columns.towns}>{source.towns.covered}</Cell>
                <Cell label={t.columns.onlyHere}>{source.towns.onlyHere}</Cell>
                <Arrow className="hidden md:block" />
              </summary>
              <Details t={t} source={source} />
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

const rowId = (sourceId: string) => `source-${sourceId}`;

/** Opens the row of a source and brings it into view: what a dot of the road does (source-road.tsx). */
export function openSourceRow(sourceId: string): void {
  const row = document.getElementById(rowId(sourceId))?.querySelector("details");
  if (!row) return;
  row.open = true;
  row.scrollIntoView({ block: "start", behavior: "smooth" });
  row.querySelector("summary")?.focus({ preventScroll: true });
}

function Arrow({ className }: { className: string }) {
  return <ChevronDownIcon className={`size-5 shrink-0 text-muted transition-transform group-open:rotate-180 ${className}`} />;
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="grid gap-0.5 font-semibold tabular-nums md:text-right">
      <span className="truncate text-xs font-normal text-muted md:sr-only">{label}</span>
      <span>{children}</span>
    </span>
  );
}

function Part({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted">–</span>;
  return value < LOW ? <span className="rounded-md bg-warning-soft px-1.5 py-0.5 font-extrabold text-warning-soft-foreground">{value}</span> : value;
}

function Advice({ t, source: { started, score } }: { t: MonitorMessages; source: ReportedSource }) {
  const look = score.verdict === "keep" ? "bg-accent-soft text-accent-soft-foreground" : score.verdict === "too-early" ? "bg-default text-muted" : "bg-warning-soft text-warning-soft-foreground";
  return <span className={`inline-block rounded-full px-2.5 py-1 text-sm leading-tight font-semibold ${look}`}>{started ? t.verdicts[score.verdict] : t.onHold}</span>;
}

function Details({ t, source: { source, measures, members } }: { t: MonitorMessages; source: ReportedSource }) {
  const d = t.details;
  const per100 = (value: number, of: number) => (of === 0 ? "–" : Math.round((value / of) * 100));
  const rows: [string, React.ReactNode][] = [
    [d.openedPer100, per100(measures.opened, measures.events)],
    [d.actionsPer100, per100(measures.actions, measures.opened)],
    [d.newPerMonth, measures.newPerMonth ?? "–"],
    [d.unique, percent(measures.uniqueShare)],
    [d.variety, percent(measures.variety)],
    [d.place, percent(measures.placeShare)],
    [d.times, percent(measures.timesShare)],
    [d.description, percent(measures.descriptionShare)],
    [d.price, percent(measures.priceShare)],
    [d.daysAhead, measures.daysAhead ?? "–"],
    [d.importsOk, measures.importsOkShare === null ? "–" : percent(measures.importsOkShare)],
    [d.daysSinceNew, measures.daysSinceNew ?? "–"],
    [d.licence, <a key="licence" href={source.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{source.licence}</a>],
  ];
  return (
    <div className="animate-fade-in grid gap-4 pb-5">
      <dl className="grid gap-x-10 rounded-card bg-surface-secondary px-4 py-2 text-sm md:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-1.5">
            <dt className="text-muted">{label}</dt>
            <dd className="font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {members.length > 0 && (
        <p className="text-sm text-muted">
          <span className="font-semibold text-foreground">{t.members(members.length)}: </span>
          {members.map(({ name, measures: own }) => `${townName(name, source.id)} ${own.events}`).join(", ")}
        </p>
      )}
    </div>
  );
}

/** "municipium-san-mauro-pascoli" → "San Mauro Pascoli". */
function townName(member: string, sourceId: string): string {
  return member.slice(sourceId.length + 1).replace(/(^|-)(\p{L})/gu, (_, dash: string, letter: string) => (dash ? " " : "") + letter.toUpperCase());
}
