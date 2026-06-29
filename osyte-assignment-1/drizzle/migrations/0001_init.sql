-- Migration: 0001_init
CREATE TABLE IF NOT EXISTS `client_accounts` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `tier` text NOT NULL,
  `created_at` text NOT NULL
);

CREATE TABLE IF NOT EXISTS `portfolios` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `client_account_id` text NOT NULL,
  `asset_class_focus` text NOT NULL,
  `target_allocation` real NOT NULL,
  `currency` text NOT NULL,
  `inception_date` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`client_account_id`) REFERENCES `client_accounts`(`id`)
);
