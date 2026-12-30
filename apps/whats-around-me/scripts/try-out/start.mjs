// Starts the app ready to be tried by hand: real events copied from the published site, ready-made accounts
// (accounts.mjs), emails that stay on this computer (/dev/mailbox), payments in the Stripe Sandbox or simulated.
//
//   pnpm try-out             goes on from where the last time ended
//   pnpm try-out --fresh     starts over with new data
//   pnpm try-out --prepare   only prepares the data
//
// Nothing here touches the published site: from there it only reads.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { askStripeKey } from "./ask-stripe-key.mjs";
import { prepareData } from "./prepare-data.mjs";

const VARS = ".dev.vars";
const onlyPrepare = process.argv.includes("--prepare");

let key = savedKey();
if (!key && !onlyPrepare && process.stdin.isTTY) {
  key = await askStripeKey();
  if (key) {
    // Saved only when Stripe accepts it.
    prepareStripe(key);
    writeFileSync(VARS, `${readFileSync(VARS, "utf8").trimEnd()}\nSTRIPE_SECRET_KEY=${key}\n`);
  }
} else if (key) {
  prepareStripe(key);
}
// Two sets of data: a customer of the simulated payments does not exist in Stripe.
const folder = `.wrangler/try-out-${key ? "stripe" : "simulated"}`;
if (process.argv.includes("--fresh")) rmSync(folder, { recursive: true, force: true });
// Written last: data left halfway are prepared again.
const ready = `${folder}/ready`;
const isReady = existsSync(ready);
if (!isReady) rmSync(folder, { recursive: true, force: true });
// Every time: data prepared weeks ago miss the columns added since.
run(`pnpm exec wrangler d1 migrations apply DB --local --persist-to ${folder}`, { CI: "1" });
if (!isReady) {
  await prepareData(folder);
  writeFileSync(ready, new Date().toISOString());
}

console.log(`\nPayments: ${key ? "Stripe Sandbox" : "simulated (no Stripe key in .dev.vars)"}. Accounts: scripts/try-out/accounts.mjs\n`);
if (!onlyPrepare) {
  spawn("pnpm dev --mode try-out", { shell: true, stdio: "inherit", env: { ...process.env, TRY_OUT_STATE_DIR: folder } }).on("exit", (code) => process.exit(code ?? 0));
}

function savedKey() {
  return existsSync(VARS) ? /^STRIPE_SECRET_KEY=["']?([^"'\s]+)/m.exec(readFileSync(VARS, "utf8"))?.[1] : undefined;
}

function prepareStripe(secretKey) {
  run("node scripts/stripe-setup.mjs", { STRIPE_SECRET_KEY: secretKey });
}

function run(command, env = {}) {
  const { status } = spawnSync(command, { shell: true, stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, ...env } });
  if (status !== 0) process.exit(status ?? 1);
}
