import { RegisterForm } from "@/components/auth/RegisterForm";
import type { CustomerOrSalonRole } from "@/components/auth/RoleTabs";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_to?: string; role?: string }>;
}) {
  const { redirect_to, role } = await searchParams;
  const initialRole: CustomerOrSalonRole = role === "SALON_OWNER" ? "SALON_OWNER" : "CLIENT";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-6">
      <RegisterForm redirectTo={redirect_to} initialRole={initialRole} />
    </main>
  );
}
