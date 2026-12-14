import { addDays, weekdayOf, type DayRange } from "../../models/day-range";

export type DatePreset = "today" | "weekend" | "nextWeek";

const SATURDAY = 6;
const SUNDAY = 0;

/** The quick choices in the date panel, computed from the visitor's own today (see useToday). */
export function presetRange(preset: DatePreset, today: string): DayRange {
  const weekday = weekdayOf(today);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "nextWeek":
      return { from: today, to: addDays(today, 6) };
    case "weekend": {
      if (weekday === SUNDAY) return { from: today, to: today };
      const daysToSaturday = (SATURDAY - weekday + 7) % 7;
      const saturday = addDays(today, daysToSaturday);
      return { from: saturday, to: addDays(saturday, 1) };
    }
  }
}
