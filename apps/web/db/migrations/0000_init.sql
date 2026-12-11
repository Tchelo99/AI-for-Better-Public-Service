CREATE TABLE `briefs` (
	`id` text PRIMARY KEY NOT NULL,
	`professional_id` text NOT NULL,
	`kind` text NOT NULL,
	`client_first_name` text NOT NULL,
	`wilaya` text NOT NULL,
	`summary` text NOT NULL,
	`received_at` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`decline_reason` text,
	`content` text NOT NULL,
	FOREIGN KEY (`professional_id`) REFERENCES `professionals`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `briefs_professional_status_idx` ON `briefs` (`professional_id`,`status`);--> statement-breakpoint
CREATE TABLE `cases` (
	`id` text PRIMARY KEY NOT NULL,
	`brief_id` text NOT NULL,
	`professional_id` text NOT NULL,
	`accepted_at` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	FOREIGN KEY (`brief_id`) REFERENCES `briefs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`professional_id`) REFERENCES `professionals`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cases_brief_id_unique` ON `cases` (`brief_id`);--> statement-breakpoint
CREATE TABLE `consents` (
	`brief_id` text PRIMARY KEY NOT NULL,
	`given_at` text NOT NULL,
	`scope` text NOT NULL,
	FOREIGN KEY (`brief_id`) REFERENCES `briefs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`case_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`body_markdown` text NOT NULL,
	`citations` text NOT NULL,
	`model` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`case_id`) REFERENCES `cases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `professionals` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`profession` text NOT NULL,
	`specialties` text NOT NULL,
	`wilaya` text NOT NULL,
	`verified` integer DEFAULT false NOT NULL,
	`fictional` integer DEFAULT true NOT NULL
);
