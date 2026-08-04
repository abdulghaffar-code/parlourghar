import { cn } from "@/lib/utils";
import type { BookingStatus } from "@/types";

const STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-gray-100 text-gray-700",
  },
  CONFIRMED: {
    label: "Confirmed by Salon",
    className: "bg-green-100 text-green-700",
  },
  AWAITING_SLOT: {
    label: "Awaiting Salon Slot Confirmation",
    className: "bg-amber-100 text-amber-700",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-pink-100 text-pink-700",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-red-100 text-red-700",
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { label, className } = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "rounded-full px-3 py-0.5 text-xs font-semibold",
        className
      )}
    >
      {label}
    </span>
  );
}
