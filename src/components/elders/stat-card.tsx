// Part of the /elders page (split out of src/routes/elders.tsx).
import { type LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  Icon,
  desc,
}: {
  label: string;
  value: string;
  Icon: LucideIcon;
  desc: string;
}) {
  return (
    <div className="rounded-xl border bg-card shadow-sm p-5 flex items-center gap-4 hover:-translate-y-1 transition-transform cursor-default">
      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-extrabold text-foreground leading-tight">{value}</div>
        <div className="text-xs text-muted-foreground mt-0.5 truncate">{label}</div>
        <div className="text-xs text-muted-foreground/60 mt-0.5">{desc}</div>
      </div>
    </div>
  );
}
