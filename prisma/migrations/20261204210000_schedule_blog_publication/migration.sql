ALTER TYPE "BlogStatus" ADD VALUE 'SCHEDULED';

ALTER TABLE "Blog"
ADD COLUMN "scheduledAt" TIMESTAMP(3);

CREATE INDEX "Blog_status_scheduledAt_idx" ON "Blog"("status", "scheduledAt");
