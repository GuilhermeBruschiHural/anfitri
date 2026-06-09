-- CreateEnum
CREATE TYPE "PropertyCategory" AS ENUM ('RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL', 'RURAL', 'SEASONAL');

-- CreateEnum
CREATE TYPE "StandardLevel" AS ENUM ('NOT_INFORMED', 'LOW', 'MEDIUM', 'HIGH', 'LUXURY');

-- CreateEnum
CREATE TYPE "PropertyCondition" AS ENUM ('NOT_INFORMED', 'NEW', 'USED', 'UNDER_CONSTRUCTION', 'OFF_PLAN');

-- AlterEnum
ALTER TYPE "PropertyStatus" ADD VALUE 'PROVISIONAL';

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "acceptsFinancing" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "altReference" TEXT,
ADD COLUMN     "appraisedRentCents" BIGINT,
ADD COLUMN     "appraisedSaleCents" BIGINT,
ADD COLUMN     "authorizedToSell" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "branch" TEXT,
ADD COLUMN     "category" "PropertyCategory",
ADD COLUMN     "ceilingHeight" TEXT,
ADD COLUMN     "closets" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "commercialCondition" TEXT,
ADD COLUMN     "commissions" JSONB,
ADD COLUMN     "commonAreaM2" DOUBLE PRECISION,
ADD COLUMN     "condition" "PropertyCondition",
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "flooring" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "floorsCount" INTEGER,
ADD COLUMN     "hasJacuzzi" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasLavabo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasOffice" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasSacada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "infrastructure" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "insuranceFireCents" BIGINT,
ADD COLUMN     "insuranceTenancyCents" BIGINT,
ADD COLUMN     "iptuPaymentMode" TEXT,
ADD COLUMN     "isExclusive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isRented" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isSemiFurnished" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "leisure" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "livingRooms" INTEGER,
ADD COLUMN     "locationStandard" "StandardLevel",
ADD COLUMN     "notifyOwner" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ownerContacts" JSONB,
ADD COLUMN     "ownerEmail" TEXT,
ADD COLUMN     "ownerMediaSource" TEXT,
ADD COLUMN     "ownerName" TEXT,
ADD COLUMN     "ownerPhone" TEXT,
ADD COLUMN     "ownerReportFreq" TEXT,
ADD COLUMN     "parkingCovered" INTEGER,
ADD COLUMN     "parkingUncovered" INTEGER,
ADD COLUMN     "portalTitle" TEXT,
ADD COLUMN     "portals" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "position" TEXT,
ADD COLUMN     "publishOnSite" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "publishValueMode" TEXT,
ADD COLUMN     "published" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reversibleBedroom" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "services" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "solarPosition" TEXT,
ADD COLUMN     "standard" "StandardLevel",
ADD COLUMN     "superFeatured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "usableAreaM2" DOUBLE PRECISION,
ADD COLUMN     "useTitleOnSite" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "usedFgtsLast3y" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "yearRenovated" INTEGER,
ADD COLUMN     "zoning" TEXT;
