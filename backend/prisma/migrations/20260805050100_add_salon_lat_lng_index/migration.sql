-- CreateIndex: speeds up the findNearby bounding-box pre-filter
CREATE INDEX "salons_lat_lng_idx" ON "salons"("lat", "lng");
