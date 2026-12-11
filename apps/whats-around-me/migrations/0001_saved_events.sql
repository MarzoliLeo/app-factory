CREATE TABLE `reminder` (
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`send_on` text NOT NULL,
	`locale` text NOT NULL,
	PRIMARY KEY(`user_id`, `event_id`),
	FOREIGN KEY (`user_id`,`event_id`) REFERENCES `saved_event`(`user_id`,`event_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reminder_send_on_idx` ON `reminder` (`send_on`);--> statement-breakpoint
CREATE TABLE `saved_event` (
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`day` text NOT NULL,
	`event` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	PRIMARY KEY(`user_id`, `event_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
