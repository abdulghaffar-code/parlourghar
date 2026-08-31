import { redirect } from "next/navigation";

/**
 * Registration is one page now (see ../basic-info) — this route only exists
 * so an old bookmark/link still lands somewhere useful instead of a 404.
 */
export default function WorkingHoursRedirectPage() {
  redirect("/parlour/onboarding/basic-info");
}
