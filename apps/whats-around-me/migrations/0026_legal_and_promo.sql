CREATE TABLE `legal_acceptance` (
	`user_id` text NOT NULL,
	`accepted_at` integer NOT NULL,
	`version` text NOT NULL,
	`locale` text NOT NULL,
	PRIMARY KEY(`user_id`, `accepted_at`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `promo_redemption` (
	`user_id` text PRIMARY KEY NOT NULL,
	`redeemed_at` integer NOT NULL,
	`until` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
