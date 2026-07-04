import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { AuthModule } from "./modules/auth/auth.module";
import { SalonsModule } from "./modules/salons/salons.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { FavoritesModule } from "./modules/favorites/favorites.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { OffersModule } from "./modules/offers/offers.module";
import { SupportModule } from "./modules/support/support.module";
import { OnboardingModule } from "./modules/onboarding/onboarding.module";
import { UploadsModule } from "./modules/uploads/uploads.module";
import { MerchantDashboardModule } from "./modules/merchant-dashboard/merchant-dashboard.module";
import { StaffModule } from "./modules/staff/staff.module";
import { PayoutsModule } from "./modules/payouts/payouts.module";
// Admin modules
import { AdminDashboardModule } from "./modules/admin-dashboard/admin-dashboard.module";
import { DisputesModule } from "./modules/disputes/disputes.module";
import { BroadcastsModule } from "./modules/broadcasts/broadcasts.module";
import { ApprovalsModule } from "./modules/approvals/approvals.module";
import { AdminSalonsModule } from "./modules/admin-salons/admin-salons.module";
import { AdminClientsModule } from "./modules/admin-clients/admin-clients.module";
import { AdminFinancialsModule } from "./modules/admin-financials/admin-financials.module";
import { GlobalExceptionFilter } from "./common/filters/http-exception.filter";

@Module({
  imports: [
    // Shared / Client-side
    AuthModule,
    SalonsModule,
    BookingsModule,
    FavoritesModule,
    ReviewsModule,
    OffersModule,
    SupportModule,
    // Parlour Panel
    OnboardingModule,
    UploadsModule,
    MerchantDashboardModule,
    StaffModule,
    PayoutsModule,
    // Admin Panel
    AdminDashboardModule,
    DisputesModule,
    BroadcastsModule,
    ApprovalsModule,
    AdminSalonsModule,
    AdminClientsModule,
    AdminFinancialsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
