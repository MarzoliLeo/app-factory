import type { MonitorMessages } from "../../i18n/monitor-messages";
import type { SourceArea } from "../../models/data-source";
import type { AreaReport } from "../../services/sources/source-report";
import { Meter, percent } from "./meter";

type Props = { t: MonitorMessages; areas: AreaReport[]; chosen: SourceArea; onChoose: (area: SourceArea) => void };

/** The areas side by side, each with how much of it is covered; tapping one shows it below. */
export function AreaChoice({ t, areas, chosen, onChoose }: Props) {
  return (
    <div className="grid gap-2 md:grid-cols-3 md:gap-3">
      {areas.map(({ area, coverage }) => {
        const share = coverage.covered / coverage.towns;
        return (
          <button
            key={area}
            type="button"
            aria-pressed={area === chosen}
            onClick={() => onChoose(area)}
            className="grid cursor-pointer gap-2 rounded-card border-2 border-transparent bg-surface-secondary px-4 py-3.5 text-left transition-colors hover:border-border-strong aria-pressed:border-accent"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-bold">{t.areas[area]}</span>
              <span className="text-2xl leading-none font-extrabold">{percent(share)}</span>
            </span>
            <Meter share={share} />
            <span className="text-sm text-muted">{t.townsCovered(coverage.covered, coverage.towns)}</span>
          </button>
        );
      })}
    </div>
  );
}
