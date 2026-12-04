CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "shortDescription" TEXT NOT NULL,
    "detailedDescription" TEXT NOT NULL,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "image" TEXT NOT NULL,
    "siteURL" TEXT,
    "comingSoon" BOOLEAN NOT NULL DEFAULT false,
    "challenge" TEXT,
    "solution" TEXT,
    "results" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Project_status_createdAt_idx" ON "Project"("status", "createdAt" DESC);
CREATE INDEX "Project_isFeatured_status_idx" ON "Project"("isFeatured", "status");
CREATE INDEX "Project_category_idx" ON "Project"("category");
