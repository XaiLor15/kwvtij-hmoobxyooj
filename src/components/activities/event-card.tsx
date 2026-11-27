// Part of the /activities page (split out of src/routes/activities.tsx).
import { CategoryIcon } from "./category-icon";
import { CATEGORY_BAND, CAT_COLORS, EventStats, eventStatus, fmtKip } from "./shared";
import { type ClanEvent } from "@/lib/models";
import { Banknote, CalendarDays, Clock, MapPin, Trash2 } from "lucide-react";

// ── Event Card (grid) ───────────────────────────────────────────────────────
export function EventCard({
  ev,
  idx,
  stats,
  onOpen,
  onDelete,
}: {
  ev: ClanEvent;
  idx: number;
  stats: EventStats;
  onOpen: () => void;
  onDelete?: () => void;
}) {
  const st = eventStatus(ev);
  const bandClass = CATEGORY_BAND[ev.category] ?? "from-emerald-800 to-emerald-500";

  return (
    <div
      className="rounded-xl border border-border bg-card shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group"
      onClick={onOpen}
    >
      {/* Cover band */}
      <div
        className={`h-28 bg-gradient-to-br ${bandClass} flex items-center justify-center relative`}
      >
        <CategoryIcon category={ev.category} className="w-14 h-14 text-white/80" />

        <div className="absolute top-2.5 left-2.5">
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-bold flex items-center gap-1"
            style={{ background: st.bg, color: st.text }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: st.dot }}
            />
            {st.label}
          </span>
        </div>

        <span
          className="absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-bold"
          style={{
            background: (CAT_COLORS[ev.category] || {}).bg || "#f0f7f4",
            color: (CAT_COLORS[ev.category] || {}).text || "#2d6a4f",
          }}
        >
          {ev.category}
        </span>
      </div>

      <div className="p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground leading-snug line-clamp-2">{ev.title}</h3>

        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            {ev.date}
            <span className="mx-1 text-border">·</span>
            <Clock className="w-3.5 h-3.5 shrink-0" />
            {ev.time}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{ev.location}</span>
          </div>
        </div>

        {/* Meta row — live from stores */}
        <div className="flex gap-4">
          <div className="text-center">
            <div className="font-bold text-emerald-700 text-base">{stats?.attendees ?? 0}</div>
            <div className="text-[10px] text-muted-foreground">ຄົນ</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-sky-600 text-base">{stats?.donors ?? 0}</div>
            <div className="text-[10px] text-muted-foreground">ຜູ້ບໍລິຈາກ</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-amber-600 text-base">
              {fmtKip(stats?.collected ?? 0)}
            </div>
            <div className="text-[10px] text-muted-foreground">ກີບ</div>
          </div>
        </div>

        {/* Contribution per member */}
        <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs">
          <span className="text-emerald-700">ຈຳນວນເງິນຕໍ່ຄົນ</span>
          <span className="font-bold text-emerald-800">{fmtKip(ev.expectedPerMember)} ກີບ</span>
        </div>

        <div className="flex gap-2">
          <button
            className="flex-1 text-center py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            ເບິ່ງລາຍລະອຽດ
          </button>
          <button
            className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition"
            onClick={(e) => e.stopPropagation()}
          >
            <Banknote className="w-3.5 h-3.5" />
          </button>
          {onDelete && (
            <button
              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="ລຶບກິດຈະກຳ"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
