CREATE TABLE `event` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`group_id` text,
	`title` text NOT NULL,
	`description` text,
	`category` text NOT NULL,
	`first_day` text NOT NULL,
	`last_day` text NOT NULL,
	`days` text NOT NULL,
	`opening_hours` text,
	`venue_name` text,
	`address` text,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`edition` integer,
	`suggested_company` text NOT NULL,
	`image` text,
	`url` text NOT NULL,
	`translations` text NOT NULL,
	`content_hash` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `event_position_idx` ON `event` (`latitude`,`longitude`);--> statement-breakpoint
CREATE INDEX `event_source_idx` ON `event` (`source`);--> statement-breakpoint
CREATE INDEX `event_last_day_idx` ON `event` (`last_day`);--> statement-breakpoint
CREATE TABLE `import_run` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source` text NOT NULL,
	`started_at` integer NOT NULL,
	`finished_at` integer NOT NULL,
	`status` text NOT NULL,
	`received` integer NOT NULL,
	`added` integer NOT NULL,
	`updated` integer NOT NULL,
	`unchanged` integer NOT NULL,
	`removed` integer NOT NULL,
	`message` text
);
--> statement-breakpoint
CREATE INDEX `import_run_source_idx` ON `import_run` (`source`,`started_at`);