import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-brand-purple-100 text-brand-purple-700",
        confirmed: "bg-green-100 text-green-700",
        pending: "bg-amber-100 text-amber-700",
        completed: "bg-pink-100 text-pink-700",
        cancelled: "bg-red-100 text-red-600",
        outline: "border border-current bg-transparent",
        active: "bg-green-100 text-green-700",
        suspended: "bg-red-100 text-red-600",
        occupied: "bg-red-100 text-red-600",
        available: "bg-green-100 text-green-700",
        onbreak: "bg-amber-100 text-amber-700",
        success: "bg-emerald-100 text-emerald-700",
        warning: "bg-amber-100 text-amber-700",
        destructive: "bg-red-100 text-red-700",
        magenta: "bg-brand-magenta-100 text-brand-magenta-700",
        blue: "bg-blue-100 text-blue-700",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
