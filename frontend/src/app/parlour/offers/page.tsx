import { redirect } from "next/navigation";

// The Offers section is currently disabled and removed from navigation.
// Redirect any direct visits to the dashboard.
export default function OffersPage() {
  redirect("/parlour/dashboard");
}
