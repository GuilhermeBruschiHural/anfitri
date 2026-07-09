-- AlterEnum
ALTER TYPE "MessageChannel" ADD VALUE 'INTERNAL';

-- DropForeignKey
ALTER TABLE "conversations" DROP CONSTRAINT "conversations_whatsappAccountId_fkey";

-- AlterTable
ALTER TABLE "conversations" ALTER COLUMN "whatsappAccountId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_whatsappAccountId_fkey" FOREIGN KEY ("whatsappAccountId") REFERENCES "whatsapp_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
