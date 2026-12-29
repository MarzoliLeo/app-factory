import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

/** Asks for the test key without showing it; null to go on with simulated payments. A real key is refused. */
export async function askStripeKey() {
  console.log("\nTo try the real payment pages, paste the test key of your Stripe Sandbox (it starts with sk_test_) and press Enter.");
  console.log("It stays on this computer, in .dev.vars, and is not shown. Press only Enter for simulated payments.");
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const terminal = createInterface({ input: process.stdin, output: silent, terminal: true });
  try {
    for (;;) {
      const answer = (await terminal.question("")).trim();
      if (!answer) return null;
      if (/^(sk|rk)_test_\w+$/.test(answer)) return answer;
      console.log("This is not a test key (sk_test_…). Try again, or press only Enter.");
    }
  } finally {
    terminal.close();
  }
}
