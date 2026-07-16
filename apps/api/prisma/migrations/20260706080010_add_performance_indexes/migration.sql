-- CreateIndex
CREATE INDEX "audit_log_entries_createdAt_idx" ON "audit_log_entries"("createdAt");

-- CreateIndex
CREATE INDEX "audit_log_entries_actorId_idx" ON "audit_log_entries"("actorId");

-- CreateIndex
CREATE INDEX "bookings_salonId_idx" ON "bookings"("salonId");

-- CreateIndex
CREATE INDEX "bookings_clientId_idx" ON "bookings"("clientId");

-- CreateIndex
CREATE INDEX "bookings_status_idx" ON "bookings"("status");

-- CreateIndex
CREATE INDEX "bookings_createdAt_idx" ON "bookings"("createdAt");

-- CreateIndex
CREATE INDEX "bookings_slotTime_idx" ON "bookings"("slotTime");

-- CreateIndex
CREATE INDEX "broadcast_messages_sentByAdminId_idx" ON "broadcast_messages"("sentByAdminId");

-- CreateIndex
CREATE INDEX "dispute_messages_disputeId_idx" ON "dispute_messages"("disputeId");

-- CreateIndex
CREATE INDEX "disputes_salonId_idx" ON "disputes"("salonId");

-- CreateIndex
CREATE INDEX "disputes_clientId_idx" ON "disputes"("clientId");

-- CreateIndex
CREATE INDEX "disputes_status_idx" ON "disputes"("status");

-- CreateIndex
CREATE INDEX "disputes_createdAt_idx" ON "disputes"("createdAt");

-- CreateIndex
CREATE INDEX "favorites_salonId_idx" ON "favorites"("salonId");

-- CreateIndex
CREATE INDEX "offers_salonId_idx" ON "offers"("salonId");

-- CreateIndex
CREATE INDEX "platform_alerts_salonId_idx" ON "platform_alerts"("salonId");

-- CreateIndex
CREATE INDEX "reviews_salonId_idx" ON "reviews"("salonId");

-- CreateIndex
CREATE INDEX "reviews_clientId_idx" ON "reviews"("clientId");

-- CreateIndex
CREATE INDEX "salon_portfolio_images_salonId_idx" ON "salon_portfolio_images"("salonId");

-- CreateIndex
CREATE INDEX "salons_area_idx" ON "salons"("area");

-- CreateIndex
CREATE INDEX "salons_status_idx" ON "salons"("status");

-- CreateIndex
CREATE INDEX "salons_onboardingStatus_idx" ON "salons"("onboardingStatus");

-- CreateIndex
CREATE INDEX "services_salonId_idx" ON "services"("salonId");

-- CreateIndex
CREATE INDEX "staff_schedules_staffId_idx" ON "staff_schedules"("staffId");

-- CreateIndex
CREATE INDEX "staff_schedules_date_idx" ON "staff_schedules"("date");

-- CreateIndex
CREATE INDEX "stylists_salonId_idx" ON "stylists"("salonId");

-- CreateIndex
CREATE INDEX "support_tickets_clientId_idx" ON "support_tickets"("clientId");

-- CreateIndex
CREATE INDEX "support_tickets_status_idx" ON "support_tickets"("status");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");
