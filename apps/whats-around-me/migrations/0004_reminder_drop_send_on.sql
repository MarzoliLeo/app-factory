-- Rebuilds the reminder table without send_on (replaced by send_at, filled in 0003). SQLite cannot drop a
-- column that has an index, so drizzle-kit copies the table.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_reminder` (
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`send_at` integer NOT NULL,
	`time_zone` text NOT NULL,
	`locale` text NOT NULL,
	PRIMARY KEY(`user_id`, `event_id`),
	FOREIGN KEY (`user_id`,`event_id`) REFERENCES `saved_event`(`user_id`,`event_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_reminder`("user_id", "event_id", "send_at", "time_zone", "locale") SELECT "user_id", "event_id", "send_at", "time_zone", "locale" FROM `reminder`;--> statement-breakpoint
DROP TABLE `reminder`;--> statement-breakpoint
ALTER TABLE `__new_reminder` RENAME TO `reminder`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `reminder_send_at_idx` ON `reminder` (`send_at`);