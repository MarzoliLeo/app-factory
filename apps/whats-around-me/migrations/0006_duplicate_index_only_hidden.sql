DROP INDEX `event_duplicate_of_idx`;--> statement-breakpoint
CREATE INDEX `event_duplicate_of_idx` ON `event` (`duplicate_of`) WHERE "event"."duplicate_of" is not null;