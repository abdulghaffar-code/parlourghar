"use client";
import Image from "next/image";
import { Users } from "lucide-react";
import { getInitials } from "@/lib/utils";
import type { PublicStaff } from "@/types";

interface StaffSectionProps {
  staff: PublicStaff[] | undefined;
  isLoading?: boolean;
}

/**
 * "Meet the Team" — salon owners can add staff (name + role) from their
 * dashboard, but there was previously no public endpoint or UI for it at
 * all, so none of it ever reached a visitor. Renders nothing once loaded
 * with zero staff, rather than an empty section header.
 */
export function StaffSection({ staff, isLoading }: StaffSectionProps) {
  if (isLoading) {
    return (
      <section>
        <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
          <Users className="h-5 w-5 text-brand-purple-600" />
          Meet the Team
        </h2>
        <div className="mt-4 flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="w-32 shrink-0 space-y-2 sm:w-36">
              <div className="aspect-square animate-pulse rounded-2xl bg-brand-purple-100/60" />
              <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-brand-purple-100/60" />
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-brand-purple-100/40" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!staff || staff.length === 0) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
        <Users className="h-5 w-5 text-brand-purple-600" />
        Meet the Team
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {staff.map((member) => (
          <div
            key={member.id}
            className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md"
          >
            <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-xl bg-brand-purple-50">
              {member.avatarUrl ? (
                <Image
                  src={member.avatarUrl}
                  alt={member.name}
                  fill
                  sizes="(max-width: 640px) 45vw, 180px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-brand-purple-400">
                  {getInitials(member.name)}
                </div>
              )}
            </div>
            <p className="mt-2.5 truncate text-sm font-bold text-gray-900">{member.name}</p>
            <p className="truncate text-xs font-medium text-brand-purple-600">{member.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
