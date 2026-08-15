-- Data cleanup BEFORE the unique index is created, so pre-existing dirty
-- data (blank "" phones from the old optional-phone era, or genuine
-- duplicates) never fails this migration.

-- 1) Blank strings aren't the same as "no phone" for uniqueness purposes —
--    normalize them to NULL (multiple NULLs are allowed under a unique index).
UPDATE "users" SET "phone" = NULL WHERE "phone" = '';

-- 2) For any remaining duplicate non-null phone values, keep it only on the
--    oldest (first-registered) account and clear it on the rest, so the
--    index below can be created cleanly. Affected accounts simply have no
--    phone on file afterward — an owner can re-add theirs from settings.
UPDATE "users" u
SET "phone" = NULL
WHERE "phone" IS NOT NULL
  AND u."id" NOT IN (
    SELECT DISTINCT ON ("phone") "id"
    FROM "users"
    WHERE "phone" IS NOT NULL
    ORDER BY "phone", "createdAt" ASC
  );

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
