CREATE TABLE `event_review` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`event_title` text NOT NULL,
	`stars` integer NOT NULL,
	`text` text,
	`author_name` text NOT NULL,
	`created_at` integer NOT NULL,
	`reported_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `event_review_subject_user_id_idx` ON `event_review` (`subject`,`user_id`);--> statement-breakpoint
CREATE INDEX `event_review_user_id_idx` ON `event_review` (`user_id`);--> statement-breakpoint
CREATE INDEX `event_review_reported_at_idx` ON `event_review` (`reported_at`) WHERE reported_at IS NOT NULL;--> statement-breakpoint
ALTER TABLE `event` ADD `more_images` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submission` ADD `pictures` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `event_submission` ADD `published_pictures` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `saved_event` ADD `review_subject` text;