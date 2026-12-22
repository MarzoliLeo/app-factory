import { useState } from "react";

import type { MonitorMessages } from "../../i18n/monitor-messages";
import { MIN_OPENED, type SourceScore } from "../../models/source-score";
import type { ReportedSource } from "../../services/sources/source-report";

/** In the order they are travelled; on a phone the road climbs, so the end is at the top. */
const STRETCHES: SourceScore["verdict"][] = ["too-early", "reconsider", "watch", "keep"];
/** More signs than this in a stretch are behind a button: the road reads the same with five sources or fifty. */
const SIGNS_SHOWN = 6;

/** The sources as road signs along a road in four stretches, from the start to "keep". A sign leads to its numbers below. */
export function SourceRoad({ t, sources }: { t: MonitorMessages; sources: ReportedSource[] }) {
  return (
    <ol className="flex flex-col-reverse md:grid md:grid-cols-4">
      {STRETCHES.map((verdict) => (
        <Stretch key={verdict} t={t} verdict={verdict} sources={sources.filter(({ score }) => score.verdict === verdict)} />
      ))}
    </ol>
  );
}

function Stretch({ t, verdict, sources }: { t: MonitorMessages; verdict: SourceScore["verdict"]; sources: ReportedSource[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? sources : sources.slice(0, SIGNS_SHOWN);
  return (
    <li className="group/stretch relative grid grid-rows-[auto_1fr] gap-3 pb-6 pl-11 md:grid-rows-[1fr_auto] md:pr-4 md:pb-0 md:pl-0">
      {/* The road: asphalt with its dashed line, upright on a phone and flat on a computer. */}
      <span aria-hidden className="absolute inset-y-0 left-0 grid w-7 place-items-center bg-surface-tertiary group-first/stretch:rounded-b-lg group-last/stretch:rounded-t-lg md:static md:order-2 md:-mr-4 md:h-7 md:w-auto md:group-first/stretch:rounded-l-lg md:group-first/stretch:rounded-r-none md:group-last/stretch:rounded-r-lg md:group-last/stretch:rounded-l-none">
        <span className="h-full border-l-2 border-dashed border-border-strong md:h-0 md:w-full md:border-t-2 md:border-l-0" />
      </span>
      <h3 className="text-sm font-bold text-muted md:order-3">{t.stretches[verdict]}</h3>
      <ul className="flex flex-col content-end items-start justify-end gap-2 md:order-1">
        {shown.map((source) => (
          <li key={source.source.id} className="max-w-full">
            <Sign t={t} source={source} />
          </li>
        ))}
        {sources.length > shown.length && (
          <li>
            <button type="button" onClick={() => setAll(true)} className="min-h-11 cursor-pointer font-semibold text-accent-soft-foreground underline underline-offset-4">
              {t.more(sources.length - shown.length)}
            </button>
          </li>
        )}
        {sources.length === 0 && <li className="text-sm text-muted">{t.noneHere}</li>}
      </ul>
    </li>
  );
}

function Sign({ t, source: { source, score, measures, started } }: { t: MonitorMessages; source: ReportedSource }) {
  return (
    <a href={`#${rowId(source.id)}`} className="block rounded-lg bg-sign p-[3px] text-on-sign transition-transform hover:-translate-y-0.5">
      <span className="flex items-center gap-2.5 rounded-md border-2 border-on-sign px-2.5 py-1.5">
        {score.total !== null && <span className="text-xl leading-none font-extrabold">{score.total}</span>}
        <span className="grid min-w-0">
          <span className="text-sm leading-tight font-bold">{source.name}</span>
          {score.total === null && <span className="text-xs text-on-sign-muted">{started ? t.openedOf(measures.opened, MIN_OPENED) : t.onHold}</span>}
        </span>
      </span>
    </a>
  );
}

export const rowId = (sourceId: string) => `source-${sourceId}`;
