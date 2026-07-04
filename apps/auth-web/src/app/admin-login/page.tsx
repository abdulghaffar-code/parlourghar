import { AdminLoginForm } from "@/components/AdminLoginForm";

// Intentionally not linked from anywhere public — internal admin/super-admin
// login only. See SHARED_AUTH_PROMPT.md.
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_to?: string }>;
}) {
  const { redirect_to } = await searchParams;

  return <AdminLoginForm redirectTo={redirect_to} />;
}
