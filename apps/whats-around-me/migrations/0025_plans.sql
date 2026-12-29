CREATE TABLE `featured_event` (
	`submission_id` text NOT NULL,
	`user_id` text NOT NULL,
	`featured_at` integer NOT NULL,
	`until` integer NOT NULL,
	PRIMARY KEY(`submission_id`, `featured_at`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `featured_event_until_idx` ON `featured_event` (`until`);--> statement-breakpoint
CREATE INDEX `featured_event_user_id_idx` ON `featured_event` (`user_id`);--> statement-breakpoint
CREATE TABLE `searched_place` (
	`user_id` text NOT NULL,
	`searched_at` integer NOT NULL,
	`name` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	PRIMARY KEY(`user_id`, `searched_at`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `subscription` (
	`user_id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`status` text,
	`period_ends_at` integer,
	`ends_at` integer,
	`trial_used` integer DEFAULT false NOT NULL,
	`trial_notice_at` integer,
	`locale` text NOT NULL,
	`time_zone` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscription_customer_id_unique` ON `subscription` (`customer_id`);--> statement-breakpoint
CREATE INDEX `subscription_period_ends_at_idx` ON `subscription` (`period_ends_at`);--> statement-breakpoint
ALTER TABLE `event_submission` ADD `created_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submission` ADD `opened` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submission` ADD `saved` integer DEFAULT 0 NOT NULL;