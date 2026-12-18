-- "ON DELETE set null" added by hand: drizzle-kit leaves it out of ALTER TABLE (the schema has it).
ALTER TABLE `event` ADD `duplicate_of` text REFERENCES event(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `event_duplicate_of_idx` ON `event` (`duplicate_of`);