/*
  Warnings:

  - Added the required column `updatedAt` to the `Dnc` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Dnc" ADD COLUMN     "addedBy" TEXT,
ADD COLUMN     "reason" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;
