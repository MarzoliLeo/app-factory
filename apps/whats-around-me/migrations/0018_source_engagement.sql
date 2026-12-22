CREATE TABLE `source_engagement` (
	`source` text NOT NULL,
	`day` text NOT NULL,
	`opened` integer NOT NULL,
	`saved` integer NOT NULL,
	`website` integer NOT NULL,
	`directions` integer NOT NULL,
	PRIMARY KEY(`source`, `day`)
);
