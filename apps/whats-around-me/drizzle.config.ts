// Drizzle Kit: turns app/services/database/schema.ts into SQL migrations in /migrations (`pnpm db:generate`).
// Wrangler then applies them to the database (`pnpm db:migrate:local`, later `--remote` for production).
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./app/services/database/schema.ts",
  out: "./migrations",
});
