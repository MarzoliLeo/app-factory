// Secrets are not declared in wrangler.json (they never live in the repo), so we type them here.
// Local: .dev.vars · deployed environments: `wrangler secret put <NAME> --env <env>`.
interface Env {
  TICKETMASTER_API_KEY?: string;
}
