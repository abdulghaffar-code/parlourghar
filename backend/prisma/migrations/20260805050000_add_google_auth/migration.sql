-- AlterTable: passwordHash is null for accounts created via Google Sign-In
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- AlterTable: store Google's stable per-account subject id for accounts
-- that signed up/linked via "Continue with Google"
ALTER TABLE "users" ADD COLUMN "googleId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");
