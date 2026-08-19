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
        <div className="mt-4 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 rounded-2xl bg-white p-3">
              <div className="h-16 w-16 shrink-0 animate-pulse rounded-xl bg-brand-purple-100/60" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-1/3 animate-pulse rounded-full bg-brand-purple-100/60" />
                <div className="h-3 w-1/4 animate-pulse rounded-full bg-brand-purple-100/40" />
              </div>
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
      {/* One member per row, full width — stacked vertically so every
          member gets the whole row instead of competing for column space. */}
      <div className="mt-4 space-y-3">
        {staff.map((member) => {
          // The parlour dashboard's staff form lets an owner assign several
          // services to one member, joined into this single "title" string
          // with ", " (see StaffFormDialog's submit()) — split it back out
          // and show every one as its own tag instead of one line that
          // truncated after the first couple, silently hiding the rest.
          const roles = member.title
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean);
          return (
            <div
              key={member.id}
              className="flex items-start gap-4 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-purple-50">
                {member.avatarUrl ? (
                  <Image
                    src={member.avatarUrl}
                    alt={member.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg font-bold text-brand-purple-400">
                    {getInitials(member.name)}
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 py-0.5">
                <p className="truncate text-sm font-bold text-gray-900">{member.name}</p>
                {roles.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {roles.map((role) => (
                      <span
                        key={role}
                        className="rounded-full bg-brand-purple-50 px-2.5 py-0.5 text-xs font-medium text-brand-purple-700"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
