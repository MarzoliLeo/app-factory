import { useMessages } from "../../hooks/use-messages";
import { useSecondsLeft } from "../../hooks/use-seconds-left";
import { formatMinutes } from "../../i18n/format";

type Props = { seconds: number; onEnd: () => void };

/** Hours, minutes and seconds on three brown road signs, like the date of an event (DateSign): each digit drops in as it changes. */
export function Countdown({ seconds, onEnd }: Props) {
  const units = useMessages().plans.noPlaces.units;
  const left = useSecondsLeft(seconds, onEnd);
  const parts = [
    { unit: units.hours, value: Math.floor(left / 3600) },
    { unit: units.minutes, value: Math.floor(left / 60) % 60 },
    { unit: units.seconds, value: left % 60 },
  ];
  return (
    // Read once, in minutes: a screen reader must not be interrupted every second.
    <div role="timer" aria-label={formatMinutes(Math.max(1, Math.ceil(left / 60)))} className="flex justify-center gap-2.5">
      {parts.map(({ unit, value }) => (
        <div key={unit} aria-hidden="true" className="grid justify-items-center gap-1.5">
          <div className="rounded-lg bg-sign p-[3px] text-on-sign">
            <div className="flex h-15 w-17 items-center justify-center overflow-hidden rounded-[5px] border-[1.5px] border-on-sign text-[2.125rem] leading-none font-extrabold tabular-nums">
              {[...String(value).padStart(2, "0")].map((digit, place) => (
                <span key={`${place}:${digit}`} className="countdown-digit">
                  {digit}
                </span>
              ))}
            </div>
          </div>
          <span className="text-xs font-medium text-muted">{unit}</span>
        </div>
      ))}
    </div>
  );
}
