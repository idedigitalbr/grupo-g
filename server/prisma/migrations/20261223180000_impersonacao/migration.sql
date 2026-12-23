-- CreateTable
CREATE TABLE "impersonation" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "impersonation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "impersonation_tokenHash_key" ON "impersonation"("tokenHash");

-- CreateIndex
CREATE INDEX "impersonation_adminId_idx" ON "impersonation"("adminId");

-- CreateIndex
CREATE INDEX "impersonation_targetId_idx" ON "impersonation"("targetId");
