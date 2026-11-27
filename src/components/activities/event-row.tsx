// Part of the /activities page (split out of src/routes/activities.tsx).
import { CategoryIcon } from "./category-icon";
import { CATEGORY_BAND, EventStats, eventStatus, fmtKip } from "./shared";
import { type ClanEvent } from "@/lib/models";
import { CalendarDays, ChevronRight, MapPin, Trash2, Users } from "lucide-react";

// ── Event Row (list) ────────────────────────────────────────────────────────
export function EventRow({
  ev,
  stats,
  onOpen,
  onDelete,
}: {
  ev: ClanEvent;
  stats: EventStats;
  onOpen: () => void;
  onDelete?: () => void;
}) {
  const st = eventStatus(ev);
  const bandClass = CATEGORY_BAND[ev.category] ?? "from-emerald-800 to-emerald-500";

  return (
    <div
      className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card shadow-sm hover:shadow-md cursor-pointer transition-shadow"
      onClick={onOpen}
    >
      <div
        className={`w-14 h-14 rounded-xl bg-gradient-to-br ${bandClass} flex items-center justify-center shrink-0`}
      >
        <CategoryIcon category={ev.category} className="w-7 h-7 text-white/80" />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex gap-2 flex-wrap">
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ background: st.bg, color: st.text }}
          >
            {st.label}
          </span>
          <span className="rounded-full px-2.5 py-0.5 text-xs bg-muted text-emerald-600">
            {ev.category}
          </span>
        </div>
        <h3 className="text-sm font-bold text-foreground truncate">{ev.title}</h3>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarDays className="w-3 h-3" />
            {ev.date}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {ev.location}
          </span>
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {stats?.attendees ?? 0} ຄົນ
          </span>
        </div>
      </div>

      <div className="text-right shrink-0 hidden sm:block">
        <div className="font-bold text-emerald-700 text-sm">{fmtKip(ev.expectedPerMember)} ກີບ</div>
        <div className="text-xs text-muted-foreground">ຕໍ່ຄົນ</div>
      </div>

      {onDelete ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-500 hover:bg-rose-50 transition shrink-0"
          title="ລຶບກິດຈະກຳ"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ) : (
        <span className="w-7 shrink-0" />
      )}
      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
    </div>
  );
}
