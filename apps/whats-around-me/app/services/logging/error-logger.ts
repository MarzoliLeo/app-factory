import { MAX_DETAIL_LENGTH, newReportId, type ErrorReport } from "../../models/error-report";

/**
 * Records a problem in the Cloudflare log, as one JSON line: dashboard → Workers → whats-around-me → Observability
 * (kept 3 days), or live with `pnpm logs:live`. Search for the code shown on the error page to find the report.
 */
export class ErrorLogger {
  /** Returns the report's code. */
  report(report: ErrorReport, id: string = newReportId()): string {
    const detail = report.detail?.slice(0, MAX_DETAIL_LENGTH) ?? null;
    console.error(JSON.stringify({ errorId: id, ...report, message: report.message.slice(0, 500), detail }));
    return id;
  }
}
