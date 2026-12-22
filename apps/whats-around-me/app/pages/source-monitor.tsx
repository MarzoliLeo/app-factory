import { useState } from "react";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/source-monitor";
import { cloudflareContext } from "../../server/cloudflare-context";
import { InfoTip } from "../components/info-tip";
import { AreaChoice } from "../components/monitor/area-choice";
import { AreaFigures } from "../components/monitor/area-figures";
import { DayTrend } from "../components/monitor/day-trend";
import { SourceRoad } from "../components/monitor/source-road";
import { SourceTable } from "../components/monitor/source-table";
import { useLocale, useMessages } from "../hooks/use-messages";
import { monitorMessages } from "../i18n/monitor-messages";
import { MIN_OPENED } from "../models/source-score";
import { requireReviewer } from "../services/auth/require-reviewer";
import { createSourceReporter } from "../services/container";

/** The page of the sources, only for the reviewer: coverage of each area, trend, score of each source (docs/source-benchmark.md). */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  await requireReviewer(cloudflare, request);
  return (await createSourceReporter(cloudflare.env)).report();
}

/** Following a sign to its row changes only the part after "#": nothing new to read. */
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname && defaultShouldRevalidate;
}

export default function SourceMonitorPage({ loaderData: { areas, manualTasks } }: Route.ComponentProps) {
  const locale = useLocale();
  const title = useMessages().sourceMonitor;
  const t = monitorMessages[locale];
  const [chosen, setChosen] = useState(areas[0]!.area);
  const report = areas.find(({ area }) => area === chosen)!;
  return (
    <div className="animate-fade-in mx-auto grid w-full max-w-5xl gap-8 md:gap-10">
      <section className="grid gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <h2 className="flex items-center gap-1 text-lg font-bold">
          {t.coverageTitle}
          <InfoTip label={t.coverageTitle}>{t.coverageInfo}</InfoTip>
        </h2>
        <AreaChoice t={t} areas={areas} chosen={chosen} onChoose={setChosen} />
      </section>
      {/* A new key: the chosen area fades in, with every open row closed. */}
      <div key={chosen} className="animate-fade-in grid gap-8 md:gap-10">
        <AreaFigures t={t} report={report} />
        <section className="grid gap-3">
          <h2 className="flex items-center gap-1 text-lg font-bold">
            {t.historyTitle}
            <InfoTip label={t.historyTitle}>{t.historyInfo}</InfoTip>
          </h2>
          <DayTrend t={t} days={report.history} full={report.coverage.towns} />
        </section>
        <section className="grid gap-3">
          <h2 className="text-lg font-bold">{t.trendTitle}</h2>
          <DayTrend t={t} days={report.trend} />
        </section>
        <section className="grid gap-4">
          <h2 className="flex items-center gap-1 text-lg font-bold">
            {t.roadTitle}
            <InfoTip label={t.roadTitle}>{t.roadInfo(MIN_OPENED)}</InfoTip>
          </h2>
          <SourceRoad t={t} sources={report.sources} />
        </section>
        <section className="grid gap-3">
          <h2 className="text-lg font-bold">{t.tableTitle}</h2>
          <SourceTable t={t} sources={report.sources} />
        </section>
      </div>
      <section className="grid gap-1">
        <h2 className="text-lg font-bold">{t.tasksTitle}</h2>
        <ul className="grid divide-y divide-separator">
          {manualTasks.map(({ id, title: task, nextDueOn }) => (
            <li key={id} className="grid gap-0.5 py-2.5 md:flex md:justify-between md:gap-6">
              <span className="font-medium">{task}</span>
              <span className="text-muted md:shrink-0">{nextDueOn ? t.due(new Date(nextDueOn).toLocaleDateString(locale, { timeZone: "UTC", dateStyle: "long" })) : t.done}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
