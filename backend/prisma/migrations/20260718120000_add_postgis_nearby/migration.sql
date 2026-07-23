-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- Add a geography(Point, 4326) column for fast radius (nearby) queries
ALTER TABLE "salons" ADD COLUMN IF NOT EXISTS "location" geography(Point, 4326);

-- Backfill from existing lat/lng.
-- NOTE: ST_MakePoint takes LONGITUDE first, then LATITUDE.
UPDATE "salons"
SET "location" = ST_SetSRID(ST_MakePoint("lng", "lat"), 4326)::geography
WHERE ("lat" <> 0 OR "lng" <> 0) AND "location" IS NULL;

-- GIST index for spatial lookups
CREATE INDEX IF NOT EXISTS "salons_location_gist" ON "salons" USING GIST ("location");

-- Keep "location" automatically in sync with lat/lng on any INSERT/UPDATE
-- (covers onboarding, admin edits, seeds — every write path, DB-level).
CREATE OR REPLACE FUNCTION sync_salon_location() RETURNS trigger AS $$
BEGIN
  IF NEW."lat" IS NOT NULL AND NEW."lng" IS NOT NULL AND (NEW."lat" <> 0 OR NEW."lng" <> 0) THEN
    NEW."location" = ST_SetSRID(ST_MakePoint(NEW."lng", NEW."lat"), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_salon_location ON "salons";
CREATE TRIGGER trg_sync_salon_location
  BEFORE INSERT OR UPDATE OF "lat", "lng" ON "salons"
  FOR EACH ROW
  EXECUTE FUNCTION sync_salon_location();
