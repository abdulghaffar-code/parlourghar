import { redirect } from "next/navigation";

// /parlour itself has no page — the dashboard lives at /parlour/dashboard.
// Server-side redirect so visiting the bare route never hits a 404 and
// never flashes the dashboard shell while redirecting.
export default function ParlourIndex() {
  redirect("/parlour/dashboard");
}
