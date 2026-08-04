-- Remove CNIC fields from salons — CNIC collection was removed from parlour
-- registration, so the approval flow no longer needs these columns.
ALTER TABLE "salons" DROP COLUMN "cnicNumber",
DROP COLUMN "cnicFrontUrl",
DROP COLUMN "cnicBackUrl";
