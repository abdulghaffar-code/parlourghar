import { Badge } from "@/components/ui/badge";

type Status = "ACTIVE" | "FLAGGED" | "SUSPENDED" | "OPEN" | "RESOLVED_PAID" | "RESOLVED_REFUNDED"
  | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "DRAFT" | "SENT" | "SCHEDULED" | "PUBLISHED";

const CONFIG: Record<Status, { label: string; variant: "success" | "warning" | "destructive" | "default" | "outline" | "magenta" | "blue" }> = {
  ACTIVE: { label: "Active", variant: "success" },
  FLAGGED: { label: "Flagged", variant: "warning" },
  SUSPENDED: { label: "Suspended", variant: "destructive" },
  OPEN: { label: "Open", variant: "warning" },
  RESOLVED_PAID: { label: "Resolved – Paid", variant: "success" },
  RESOLVED_REFUNDED: { label: "Resolved – Refunded", variant: "blue" },
  PENDING_REVIEW: { label: "Pending Review", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  DRAFT: { label: "Draft", variant: "outline" },
  SENT: { label: "Sent", variant: "success" },
  SCHEDULED: { label: "Scheduled", variant: "blue" },
  PUBLISHED: { label: "Published", variant: "success" },
};

export function StatusBadge({ status }: { status: Status }) {
  const cfg = CONFIG[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
