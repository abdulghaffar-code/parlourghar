"use client";

import { useLogout } from "@/hooks/useAuth";

export function LogoutButton() {
  const logout = useLogout();

  return (
    <button
      onClick={logout}
      className="rounded-xl bg-brand-purple-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-700"
    >
      Log Out
    </button>
  );
}
