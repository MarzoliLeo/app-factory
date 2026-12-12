/**
 * YYYY-MM-DD in the local time zone, `offset` days from now: the date the dev server calls "today"
 * (app/models/day-range.ts, dayOf). toISOString() would give the UTC date, a day behind around midnight in Italy.
 */
export function localDay(offset = 0): string {
  const date = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
