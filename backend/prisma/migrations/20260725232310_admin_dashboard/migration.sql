-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "disputeReason" TEXT,
ADD COLUMN     "resolutionNote" TEXT,
ADD COLUMN     "resolvedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "agentVerified" BOOLEAN NOT NULL DEFAULT false;
