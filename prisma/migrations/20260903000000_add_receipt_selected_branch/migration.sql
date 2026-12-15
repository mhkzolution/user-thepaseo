-- AlterTable
ALTER TABLE `Receipt` ADD COLUMN `selectedBranchId` VARCHAR(191) NULL;

-- AddForeignKey
ALTER TABLE `Receipt` ADD CONSTRAINT `Receipt_selectedBranchId_fkey` FOREIGN KEY (`selectedBranchId`) REFERENCES `Branch`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
