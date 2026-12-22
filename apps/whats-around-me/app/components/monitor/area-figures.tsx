import type { MonitorMessages } from "../../i18n/monitor-messages";
import type { AreaReport } from "../../services/sources/source-report";
import { ChevronDownIcon } from "../icons";
import { Meter, percent } from "./meter";

/** One area: its figures, then its provinces, each opening the towns that still have nothing. */
export function AreaFigures({ t, report }: { t: MonitorMessages; report: AreaReport }) {
  const { coverage, contacts, sources } = report;
  const started = sources.filter((source) => source.started).length;
  const figures: [string, number][] = [
    [t.eventsNow, coverage.events],
    [t.eventsSoon, coverage.soon],
    [t.sourcesOn, started],
    [t.sourcesOnHold, sources.length - started],
    [t.sitesToWrite, contacts.to_write],
    [t.sitesAnswered, contacts.granted],
  ];
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-12">
      <dl className="grid content-start divide-y divide-separator">
        {figures.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="text-xl leading-none font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid content-start gap-1">
        <h3 className="font-bold">{t.provinces(report.area)}</h3>
        <ul className="grid divide-y divide-separator">
          {coverage.provinces.map(({ name, towns, covered, missing }) => (
            <li key={name}>
              <details className="group">
                <summary className="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_5.5rem_1.25rem] items-center gap-3 rounded-lg py-2 transition-colors hover:bg-surface-secondary">
                  <span className="truncate font-medium group-open:font-bold">{name}</span>
                  <Meter share={covered / towns} />
                  <span className="text-right text-sm text-muted tabular-nums">
                    <span className="font-bold text-foreground">{percent(covered / towns)}</span> {covered}/{towns}
                  </span>
                  {missing.length > 0 && <ChevronDownIcon className="size-5 text-muted transition-transform group-open:rotate-180" />}
                </summary>
                {missing.length > 0 && (
                  <p className="animate-fade-in pb-3 text-sm text-muted">
                    <span className="font-semibold text-foreground">{t.missing(missing.length)}: </span>
                    {missing.join(", ")}
                  </p>
                )}
              </details>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
