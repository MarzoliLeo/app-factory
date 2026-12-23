import { addDays, weekdayOf, type DayRange } from "../../models/day-range";

export type DatePreset = "today" | "weekend";

const SATURDAY = 6;
const SUNDAY = 0;

/** The quick choices beside the search bar, computed from the visitor's own today (see useToday). */
export function presetRange(preset: DatePreset, today: string): DayRange {
  const weekday = weekdayOf(today);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "weekend": {
      if (weekday === SUNDAY) return { from: today, to: today };
      const daysToSaturday = (SATURDAY - weekday + 7) % 7;
      const saturday = addDays(today, daysToSaturday);
      return { from: saturday, to: addDays(saturday, 1) };
    }
  }
}
