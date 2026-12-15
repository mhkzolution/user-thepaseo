-- AlterTable
ALTER TABLE `Coupon`
    ADD COLUMN `totalQuota` INTEGER NULL,
    ADD COLUMN `limitPerUser` INTEGER NULL,
    ADD COLUMN `useDailyQuota` BOOLEAN NOT NULL DEFAULT false;

UPDATE `Coupon`
SET `totalQuota` = `quantity`,
    `limitPerUser` = `maxPerUser`;

-- CreateTable
CREATE TABLE `CouponDailyQuota` (
    `id` VARCHAR(191) NOT NULL,
    `couponId` VARCHAR(191) NOT NULL,
    `quotaDate` DATE NOT NULL,
    `quota` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `CouponDailyQuota_couponId_idx`(`couponId`),
    UNIQUE INDEX `CouponDailyQuota_couponId_quotaDate_key`(`couponId`, `quotaDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CouponDailyQuota`
    ADD CONSTRAINT `CouponDailyQuota_couponId_fkey`
    FOREIGN KEY (`couponId`) REFERENCES `Coupon`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
