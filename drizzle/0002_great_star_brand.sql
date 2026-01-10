DROP INDEX `userId_idx` ON `panels`;--> statement-breakpoint
ALTER TABLE `panels` MODIFY COLUMN `userId` int;--> statement-breakpoint
ALTER TABLE `panels` ADD `contributorName` varchar(255);