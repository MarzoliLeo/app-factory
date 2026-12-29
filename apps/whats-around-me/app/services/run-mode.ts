// How the server was started. Online both are false.

/** The automated browser tests: `pnpm dev --mode e2e`. */
export const AUTOMATED_TESTS = import.meta.env.MODE === "e2e";

/** A person trying everything with ready-made accounts: `pnpm try-out` (scripts/try-out/). */
export const TRY_OUT = import.meta.env.MODE === "try-out";
