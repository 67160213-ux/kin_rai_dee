-- KIN RAI DEE BANGSAEN (กินไรดี บางแสน?)
-- Database Schema for MySQL 8.0+

CREATE DATABASE IF NOT EXISTS `kin_rai_dee_bangsaen` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `kin_rai_dee_bangsaen`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS `categories` (
  `category_id` INT AUTO_INCREMENT PRIMARY KEY,
  `category_name` VARCHAR(50) NOT NULL,
  `category_slug` VARCHAR(50) NOT NULL UNIQUE,
  `icon_name` VARCHAR(50) DEFAULT 'utensils',
  `description` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_category_slug` (`category_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Restaurants Table (Separating Google Place IDs and Admin Verified Data)
CREATE TABLE IF NOT EXISTS `restaurants` (
  `restaurant_id` INT AUTO_INCREMENT PRIMARY KEY,
  `place_id` VARCHAR(255) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `admin_category_id` INT NULL,
  `latitude` DECIMAL(10, 8) NOT NULL,
  `longitude` DECIMAL(11, 8) NOT NULL,
  `address` TEXT,
  `phone` VARCHAR(50),
  `rating` DECIMAL(2, 1) DEFAULT 4.0,
  `user_ratings_total` INT DEFAULT 0,
  `price_level` INT DEFAULT 1,
  `verified_price_min` INT NULL,
  `verified_price_max` INT NULL,
  `admin_notes` TEXT,
  `is_featured` BOOLEAN DEFAULT FALSE,
  `has_parking` BOOLEAN DEFAULT TRUE,
  `open_hours_text` VARCHAR(255),
  `photo_url` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`admin_category_id`) REFERENCES `categories`(`category_id`) ON DELETE SET NULL,
  INDEX `idx_restaurants_place_id` (`place_id`),
  INDEX `idx_restaurants_rating` (`rating`),
  INDEX `idx_restaurants_featured` (`is_featured`),
  INDEX `idx_restaurants_price` (`verified_price_min`, `verified_price_max`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Favorites Table
CREATE TABLE IF NOT EXISTS `favorites` (
  `favorite_id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `place_id` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE,
  UNIQUE KEY `idx_user_place` (`user_id`, `place_id`),
  INDEX `idx_favorites_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Random History Table
CREATE TABLE IF NOT EXISTS `random_history` (
  `history_id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `place_id` VARCHAR(255) NOT NULL,
  `selected_filters` TEXT,
  `random_mode` VARCHAR(30) DEFAULT 'fair',
  `random_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE SET NULL,
  INDEX `idx_history_user` (`user_id`),
  INDEX `idx_history_date` (`random_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. User Preferences Table
CREATE TABLE IF NOT EXISTS `user_preferences` (
  `preference_id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL UNIQUE,
  `preferred_categories` TEXT,
  `preferred_budget` VARCHAR(50) DEFAULT 'no_limit',
  `preferred_distance` INT DEFAULT 5,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

