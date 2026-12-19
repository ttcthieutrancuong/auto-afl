-- AlterTable
ALTER TABLE "shop_connection" ADD COLUMN     "providerUserId" TEXT,
ADD COLUMN     "providerUserType" INTEGER;

-- CreateTable
CREATE TABLE "oauth_authorization_state" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "stateHash" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "returnPath" TEXT NOT NULL DEFAULT '/dashboard',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_authorization_state_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "oauth_authorization_state_stateHash_key" ON "oauth_authorization_state"("stateHash");

-- CreateIndex
CREATE INDEX "oauth_authorization_state_organizationId_userId_expiresAt_idx" ON "oauth_authorization_state"("organizationId", "userId", "expiresAt");

-- CreateIndex
CREATE INDEX "oauth_authorization_state_expiresAt_idx" ON "oauth_authorization_state"("expiresAt");

-- AddForeignKey
ALTER TABLE "oauth_authorization_state" ADD CONSTRAINT "oauth_authorization_state_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oauth_authorization_state" ADD CONSTRAINT "oauth_authorization_state_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
