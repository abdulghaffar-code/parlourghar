-- Reviews now default to hidden (pending admin approval) instead of
-- immediately public. Existing rows are untouched — this only changes the
-- default applied to future inserts that don't specify a value; the actual
-- create() call in reviews.service.ts also sets it explicitly.
ALTER TABLE "reviews" ALTER COLUMN "hidden" SET DEFAULT true;
