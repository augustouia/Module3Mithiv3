-- WMS Views for mithi_v2.sql schema
-- Run this in Navicat or via import script after mithi_v2.sql is imported
-- Maps existing tables to the app's expected WMS schema

USE mithi_v2;

-- ============================================
-- 1. STAFF VIEW (from users with employee/admin role)
-- ============================================
DROP VIEW IF EXISTS `staff`;
CREATE VIEW `staff` AS
SELECT
    `id` AS `id`,
    `email` AS `email`,
    CONCAT(`first_name`, ' ', `last_name`) AS `name`,
    CASE
        WHEN `role` IN ('admin', 'employee') THEN 'INVENTORY_STAFF'
        ELSE 'WAREHOUSE_PERSONNEL'
    END AS `role`,
    'Office · 8AM–5PM' AS `shift`,
    1 AS `warehouseId`,
    `password_hash` AS `passwordHash`
FROM `users`
WHERE `role` IN ('admin', 'employee', 'marketing')  -- include marketing as staff
  AND `status` = 'active';

-- ============================================
-- 2. SESSIONS TABLE (create if not exists)
-- ============================================
CREATE TABLE IF NOT EXISTS `sessions` (
    `token` VARCHAR(128) PRIMARY KEY,
    `staffId` VARCHAR(64) NOT NULL,
    `expiresAt` BIGINT NOT NULL,
    FOREIGN KEY (`staffId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 3. PRODUCTS VIEW (join products + wms_products + inventory)
-- ============================================
DROP VIEW IF EXISTS `products`;
CREATE VIEW `products` AS
SELECT
    p.`id` AS `id`,
    COALESCE(wp.`sku`, CONCAT('MTH-', LPAD(p.`id`, 6, '0'))) AS `sku`,
    p.`name` AS `name`,
    COALESCE(p.`brand`, 'Mithi') AS `brand`,
    s.`name` AS `store`,
    c.`name` AS `category`,
    COALESCE(wp.`unit_of_measure`, 'PCS') AS `uom`,
    CONCAT('/products/', LOWER(REPLACE(p.`name`, ' ', '-')), '.png') AS `image`,
    COALESCE(wp.`reorder_point`, 10) AS `reorderPoint`,
    COALESCE(wp.`reorder_quantity`, 20) AS `reorderQuantity`,
    COALESCE(wp.`standard_cost`, p.`base_price`) AS `averageCost`,
    COALESCE(wp.`abc_classification`, 'B') AS `abc`,
    1 AS `warehouseId`,  -- default to main warehouse
    COALESCE(b.`code`, 'A1') AS `binCode`,
    NULL AS `lotNumber`,
    NULL AS `expiryDate`,
    COALESCE(i.`quantity`, 0) AS `physical`,
    COALESCE(i.`reserved`, 0) AS `reserved`,
    0 AS `damaged`
FROM `products` p
LEFT JOIN `wms_products` wp ON p.`id` = wp.`product_id`
LEFT JOIN `inventory` i ON p.`id` = i.`product_id` AND i.`variant_id` IS NULL
LEFT JOIN `stores` s ON p.`store_id` = s.`id`
LEFT JOIN `categories` c ON p.`category_id` = c.`id`
LEFT JOIN `storage_bins` b ON b.`warehouse_id` = 1 AND b.`is_active` = 1
WHERE p.`status` = 'active'
GROUP BY p.`id`;

-- ============================================
-- 4. MOVEMENTS VIEW (from inventory_movements)
-- ============================================
DROP VIEW IF EXISTS `movements`;
CREATE VIEW `movements` AS
SELECT
    `id` AS `id`,
    `movement_reference` AS `reference`,
    `movement_type` AS `type`,
    `reference_type` AS `referenceType`,
    `reference_number` AS `referenceNumber`,
    `product_id` AS `productId`,
    `warehouse_id` AS `warehouseId`,
    (SELECT `code` FROM `storage_bins` WHERE `id` = im.`from_bin_id`) AS `fromBin`,
    (SELECT `code` FROM `storage_bins` WHERE `id` = im.`to_bin_id`) AS `toBin`,
    `quantity_before` AS `quantityBefore`,
    `quantity_delta` AS `quantityDelta`,
    `quantity_after` AS `quantityAfter`,
    (SELECT CONCAT(`first_name`, ' ', `last_name`) FROM `users` WHERE `id` = im.`performed_by_user_id`) AS `performedBy`,
    `performed_by_role` AS `role`,
    `created_at` AS `createdAt`,
    `notes` AS `notes`
FROM `inventory_movements` im;

-- ============================================
-- 5. RESERVATIONS VIEW (from stock_reservations)
-- ============================================
DROP VIEW IF EXISTS `reservations`;
CREATE VIEW `reservations` AS
SELECT
    `id` AS `id`,
    `reservation_reference` AS `reference`,
    `reference_type` AS `referenceType`,
    `product_id` AS `productId`,
    `warehouse_id` AS `warehouseId`,
    `requested_quantity` AS `requested`,
    `reserved_quantity` AS `reserved`,
    `status` AS `status`,
    `created_at` AS `createdAt`,
    `expires_at` AS `expiresAt`
FROM `stock_reservations`;

-- ============================================
-- 6. ALERTS VIEW (from low_stock_alerts)
-- ============================================
DROP VIEW IF EXISTS `alerts`;
CREATE VIEW `alerts` AS
SELECT
    `id` AS `id`,
    `alert_reference` AS `reference`,
    `product_id` AS `productId`,
    `warehouse_id` AS `warehouseId`,
    `reorder_point` AS `reorderPoint`,
    `available_quantity` AS `available`,
    `status` AS `status`,
    `priority` AS `priority`,
    `created_at` AS `createdAt`
FROM `low_stock_alerts`;

-- ============================================
-- 7. WAREHOUSES VIEW (already matches, but ensure)
-- ============================================
DROP VIEW IF EXISTS `warehouses_view`;
CREATE VIEW `warehouses_view` AS
SELECT
    `id` AS `id`,
    `code` AS `code`,
    `name` AS `name`,
    `city` AS `city`,
    `state_province` AS `province`,
    `capacity_pallets` AS `capacityPallets`,
    `capacity_cubic_meters` AS `capacityM3`,
    `contact_name` AS `contactName`,
    `is_active` AS `isActive`
FROM `warehouses`
WHERE `is_active` = 1;

-- ============================================
-- 8. BINS VIEW (from storage_bins)
-- ============================================
DROP VIEW IF EXISTS `bins`;
CREATE VIEW `bins` AS
SELECT
    `id` AS `id`,
    `warehouse_id` AS `warehouseId`,
    `zone` AS `zone`,
    `aisle` AS `aisle`,
    `rack` AS `rack`,
    `bin` AS `bin`,
    `code` AS `code`,
    CONCAT(`zone`, SUBSTRING(`code`, 2)) AS `label`,
    `bin_type` AS `type`,
    0 AS `occupancy`,
    140 AS `volumeM3`,
    0 AS `itemCount`,
    COALESCE(`max_weight_kg`, 800) AS `maxWeightKg`
FROM `storage_bins`
WHERE `is_active` = 1;

-- ============================================
-- Verify views work
-- ============================================
SELECT 'staff' AS view_name, COUNT(*) AS rows FROM `staff`
UNION ALL SELECT 'products', COUNT(*) FROM `products`
UNION ALL SELECT 'movements', COUNT(*) FROM `movements`
UNION ALL SELECT 'reservations', COUNT(*) FROM `reservations`
UNION ALL SELECT 'alerts', COUNT(*) FROM `alerts`
UNION ALL SELECT 'warehouses', COUNT(*) FROM `warehouses_view`
UNION ALL SELECT 'bins', COUNT(*) FROM `bins`;