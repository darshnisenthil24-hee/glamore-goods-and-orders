import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  Pending: "bg-warning text-warning-foreground",
  Confirmed: "bg-secondary text-secondary-foreground",
  Packed: "bg-accent text-accent-foreground",
  Shipped: "bg-muted text-foreground",
  Delivered: "bg-success text-success-foreground",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        STYLES[status] ?? "bg-muted text-foreground",
        className,
      )}
    >
      {status}
    </span>
  );
}
