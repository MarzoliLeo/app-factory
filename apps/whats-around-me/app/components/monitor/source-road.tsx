import { usePointed } from "../../hooks/use-pointed";
import type { MonitorMessages } from "../../i18n/monitor-messages";
import { MIN_OPENED, type SourceScore } from "../../models/source-score";
import type { ReportedSource } from "../../services/sources/source-report";
import { PointedLabel } from "./pointed-label";
import { openSourceRow } from "./source-table";

/** In the order they are travelled; on a phone the road climbs, so the end is at the top. */
const STRETCHES: SourceScore["verdict"][] = ["too-early", "reconsider", "watch", "keep"];

/**
 * The sources as dots along a road in four stretches, from the start to "keep": five or fifty, it reads the same.
 * Pointing at a dot, or tapping it, says which source it is; pressing it again opens its numbers below.
 */
export function SourceRoad({ t, sources }: { t: MonitorMessages; sources: ReportedSource[] }) {
  const { pointed, container, markProps, leave } = usePointed(openSourceRow);
  const shown = sources.find(({ source }) => source.id === pointed?.id);
  return (
    <div className="grid gap-3">
      <div ref={container} onPointerLeave={leave} className="relative">
        <ol className="flex flex-col-reverse md:grid md:grid-cols-4">
          {STRETCHES.map((verdict) => (
            <Stretch key={verdict} title={t.stretches[verdict]} empty={t.noneHere} sources={sources.filter(({ score }) => score.verdict === verdict)}>
              {(source) => (
                <button type="button" {...markProps(source.source.id)} aria-label={source.source.name} className="group/dot grid size-8 cursor-pointer place-items-center rounded-full pointer-coarse:size-11">
                  <span className={`size-4.5 rounded-full border-[3px] border-accent transition-transform group-hover/dot:scale-130 ${source.started ? "bg-accent" : ""} ${pointed?.id === source.source.id ? "scale-130" : ""}`} />
                </button>
              )}
            </Stretch>
          ))}
        </ol>
        {pointed && shown && (
          <PointedLabel at={pointed}>
            <span className="block font-bold">{shown.source.name}</span>
            <span className="block">{state(t, shown)}</span>
            <span className="block">{t.eventsAndTowns(shown.measures.events, shown.towns.covered)}</span>
            {/* Pressing must not take the focus from the dot: this label would close before the click. */}
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => openSourceRow(shown.source.id)} className="pointer-events-auto mt-1 block min-h-8 cursor-pointer font-semibold underline underline-offset-4">
              {t.seeNumbers}
            </button>
          </PointedLabel>
        )}
      </div>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-full bg-accent" />
          {t.sourcesOn}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-full border-[3px] border-accent" />
          {t.sourcesOnHold}
        </span>
      </p>
    </div>
  );
}

type StretchProps = { title: string; empty: string; sources: ReportedSource[]; children: (source: ReportedSource) => React.ReactNode };

function Stretch({ title, empty, sources, children }: StretchProps) {
  return (
    <li className="group/stretch relative grid grid-rows-[auto_1fr] gap-2 pb-6 pl-11 md:grid-rows-[1fr_auto] md:pr-4 md:pb-0 md:pl-0">
      {/* The road: asphalt with its dashed line, upright on a phone and flat on a computer. */}
      <span aria-hidden className="absolute inset-y-0 left-0 grid w-7 place-items-center bg-surface-tertiary group-first/stretch:rounded-b-lg group-last/stretch:rounded-t-lg md:static md:order-2 md:-mr-4 md:h-7 md:w-auto md:group-first/stretch:rounded-l-lg md:group-first/stretch:rounded-r-none md:group-last/stretch:rounded-r-lg md:group-last/stretch:rounded-l-none">
        <span className="h-full border-l-2 border-dashed border-border-strong md:h-0 md:w-full md:border-t-2 md:border-l-0" />
      </span>
      <h3 className="text-sm font-bold text-muted md:order-3">{title}</h3>
      {sources.length === 0 ? (
        <p className="self-end text-sm text-muted md:order-1">{empty}</p>
      ) : (
        <ul className="-ml-1.5 flex flex-wrap content-end md:order-1">
          {sources.map((source) => (
            <li key={source.source.id}>{children(source)}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Its score; before there is one, why not. */
function state(t: MonitorMessages, { score, measures, started }: ReportedSource): string {
  if (!started) return t.onHold;
  return score.total === null ? t.openedOf(measures.opened, MIN_OPENED) : t.scored(score.total, t.verdicts[score.verdict]);
}
