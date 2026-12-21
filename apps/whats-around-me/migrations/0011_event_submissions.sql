CREATE TABLE `event_submission` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text NOT NULL,
	`details` text NOT NULL,
	`picture` text,
	`published_picture` text,
	`published_at` integer,
	`last_day` text NOT NULL,
	`rejection_reason` text,
	`locale` text NOT NULL,
	`submitted_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `event_submission_user_id_idx` ON `event_submission` (`user_id`);--> statement-breakpoint
CREATE INDEX `event_submission_status_idx` ON `event_submission` (`status`,`submitted_at`);--> statement-breakpoint
ALTER TABLE `event` ADD `organiser` text;