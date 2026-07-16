"use client";
import { cn } from "@/lib/utils";

export type CustomerOrSalonRole = "CLIENT" | "SALON_OWNER";

interface RoleTabsProps {
  value: CustomerOrSalonRole;
  onChange: (role: CustomerOrSalonRole) => void;
  mode?: "login" | "register";
}

export function RoleTabs({ value, onChange, mode = "login" }: RoleTabsProps) {
  const verb = mode === "register" ? "Register as" : "Login as";

  return (
    <div className="grid grid-cols-2">
      <button
        type="button"
        onClick={() => onChange("CLIENT")}
        className={cn(
          "py-4 text-sm font-semibold transition-colors",
          value === "CLIENT"
            ? "border-b-2 border-brand-purple-500 bg-white text-brand-purple-600"
            : "bg-gray-50 text-gray-500 hover:bg-gray-100"
        )}
      >
        {verb} Customer
      </button>
      <button
        type="button"
        onClick={() => onChange("SALON_OWNER")}
        className={cn(
          "py-4 text-sm font-semibold transition-colors",
          value === "SALON_OWNER"
            ? "border-b-2 border-brand-purple-500 bg-white text-brand-purple-600"
            : "bg-gray-50 text-gray-500 hover:bg-gray-100"
        )}
      >
        {verb} Salon Owner
      </button>
    </div>
  );
}
