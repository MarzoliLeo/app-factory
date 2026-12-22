PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_licence_proof` (
	`file_key` text PRIMARY KEY NOT NULL,
	`licence_id` text NOT NULL,
	`page` text NOT NULL,
	`saved_at` integer NOT NULL,
	`url` text NOT NULL,
	`words` text NOT NULL,
	`sha256` text NOT NULL,
	FOREIGN KEY (`licence_id`) REFERENCES `source_licence`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_licence_proof`("file_key", "licence_id", "page", "saved_at", "url", "words", "sha256") SELECT "file_key", "licence_id", "page", "saved_at", "url", "words", "sha256" FROM `licence_proof`;--> statement-breakpoint
DROP TABLE `licence_proof`;--> statement-breakpoint
ALTER TABLE `__new_licence_proof` RENAME TO `licence_proof`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `licence_proof_licence_id_idx` ON `licence_proof` (`licence_id`,`saved_at`);--> statement-breakpoint
ALTER TABLE `event` DROP COLUMN `updated_at`;--> statement-breakpoint
ALTER TABLE `saved_event` DROP COLUMN `created_at`;--> statement-breakpoint
ALTER TABLE `source_licence` DROP COLUMN `checked_on`;