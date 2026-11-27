// Part of the /leadership page (split out of src/routes/leadership.tsx).
import { type LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  trend,
  Icon,
}: {
  label: string;
  value: string;
  trend: string;
  Icon: LucideIcon;
}) {
  const isPositive = trend && trend.startsWith("+");
  return (
    <div className="rounded-xl border bg-card shadow-sm p-4 flex items-center gap-3 min-w-0">
      <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-2xl font-bold text-foreground leading-none">{value}</div>
        <div className="text-xs text-muted-foreground mt-1 truncate">{label}</div>
      </div>
      {trend ? (
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${isPositive ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}
        >
          {trend}
        </span>
      ) : null}
    </div>
  );
}
