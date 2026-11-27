import { useEffect, useState } from "react";
import { EventCard } from "@/components/activities/event-card";
import { EventDetailModal } from "@/components/activities/event-detail-modal";
import { EventRow } from "@/components/activities/event-row";
import { CATEGORIES, EVENT_CATEGORIES, EventStats } from "@/components/activities/shared";
import { SearchableMemberSelect } from "@/components/searchable-member-select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getEventStatus } from "@/lib/events-data";
import { addEvent, deleteEvent, useEvents } from "@/lib/events-store";
import { getMemberById } from "@/lib/members-data";
import { useAllParticipants } from "@/lib/participants-store";
import { usePermissions } from "@/lib/permissions";
import { useTransactions } from "@/lib/treasury-store";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  Hourglass,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/activities")({
  validateSearch: (search: Record<string, unknown>): { action?: string } => ({
    action: typeof search.action === "string" ? search.action : undefined,
  }),
  head: () => ({
    meta: [
      { title: "ກິດຈະກຳ — ລະບົບຄຸ້ມຄອງຕະກູນ" },
      { name: "description", content: "ກິດຈະກຳ — ລະບົບຄຸ້ມຄອງຂໍ້ມູນຕະກູນ" },
      { property: "og:title", content: "ກິດຈະກຳ — ລະບົບຄຸ້ມຄອງຕະກູນ" },
      { property: "og:description", content: "ກິດຈະກຳ — ລະບົບຄຸ້ມຄອງຂໍ້ມູນຕະກູນ" },
    ],
  }),
  component: ActivitiesPage,
});

// ── Shared data & reactive stores ───────────────────────────────────────────

// ── Main Component ──────────────────────────────────────────────────────────
function ActivitiesPage() {
  const { action: actionParam } = Route.useSearch();
  const navigate = useNavigate();
  const events = useEvents();
  const allTxns = useTransactions();
  const allParticipants = useAllParticipants();
  const [filter, setFilter] = useState("ທັງໝົດ");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // ── Live per-event stats from stores (single pass) ────────────────────
  const statsByEvent = (() => {
    const map = new Map();
    for (const t of allTxns) {
      const id = t.eventId;
      if (id == null) continue;
      let s = map.get(id);
      if (!s) {
        s = { income: 0, expense: 0, donorKeys: new Set<string>() };
        map.set(id, s);
      }
      if (t.direction === "expense") s.expense += Math.abs(t.amount || 0);
      else {
        s.income += Math.abs(t.amount || 0);
        const key = t.memberId != null ? `m:${t.memberId}` : `n:${(t.contributor || "").trim()}`;
        if (key !== "n:") s.donorKeys.add(key);
      }
    }
    const getStats = (eventId: number): EventStats => {
      const s = map.get(eventId) ?? { income: 0, expense: 0, donorKeys: new Set<string>() };
      const participants = allParticipants?.[eventId] ?? [];
      const uniqueAttendees = new Set(participants).size;
      return {
        attendees: uniqueAttendees,
        donors: s.donorKeys.size,
        collected: s.income,
        spent: s.expense,
      };
    };
    return getStats;
  })();
  const perms = usePermissions();
  const canAddEvent = perms.canCreate("activities");
  const canDeleteEvent = perms.canDelete("activities");
  useEffect(() => {
    if (actionParam === "add" && canAddEvent) setShowAdd(true);
  }, [actionParam, canAddEvent]);
  const [calView, setCalView] = useState("grid");
  const emptyEventForm = {
    title: "",
    organizerId: "" as number | "",
    organizer: "",
    category: "ງານຕະກູນ",
    date: "",
    timeStart: "",
    timeEnd: "",
    location: "",
    expectedPerMember: "",
    description: "",
  };
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const setEventField = (k: keyof typeof emptyEventForm, v: string) =>
    setEventForm((p) => ({ ...p, [k]: v }));

  async function handleCreateEvent() {
    if (!eventForm.title.trim()) {
      toast.error("ກະລຸນາປ້ອນຊື່ກິດຈະກຳ");
      return;
    }
    if (!eventForm.organizer.trim()) {
      toast.error("ກະລຸນາເລືອກຜູ້ຈັດງານ");
      return;
    }
    if (!eventForm.date) {
      toast.error("ກະລຸນາເລືອກວັນທີຈັດງານ");
      return;
    }
    if (!eventForm.timeStart || !eventForm.timeEnd) {
      toast.error("ກະລຸນາປ້ອນເວລາຈັດງານ");
      return;
    }
    if (!eventForm.location.trim()) {
      toast.error("ກະລຸນາປ້ອນສະຖານທີ່");
      return;
    }
    if (!Number(eventForm.expectedPerMember)) {
      toast.error("ກະລຸນາປ້ອນຈຳນວນເງິນຕໍ່ຄົນ");
      return;
    }
    const created = await addEvent({
      title: eventForm.title.trim(),
      organizer: eventForm.organizer.trim(),
      category: eventForm.category,
      date: eventForm.date,
      time: `${eventForm.timeStart} – ${eventForm.timeEnd}`,
      location: eventForm.location.trim(),
      expectedPerMember: Number(eventForm.expectedPerMember) || 0,
      description: eventForm.description.trim(),
    });
    if (!created) return; // the store already showed the error
    toast.success("ສ້າງກິດຈະກຳໃໝ່ສຳເລັດ");
    setEventForm(emptyEventForm);
    setShowAdd(false);
  }

  const q = search.trim().toLowerCase().replace(/\s+/g, " ");
  const filtered = events.filter((e) => {
    const status = getEventStatus(e);
    const matchFilter =
      filter === "ທັງໝົດ"
        ? true
        : filter === "ກຳລັງຈະຈັດ"
          ? status === "upcoming"
          : filter === "ຜ່ານມາ"
            ? status === "past"
            : e.category === filter;
    if (!q) return matchFilter;
    const hay = [e.title, e.location, e.organizer, e.category, status, e.description]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchFilter && hay.includes(q);
  });

  const totalAttendees = events.reduce((s, e) => s + statsByEvent(e.id).attendees, 0);
  const upcoming = events.filter((e) => getEventStatus(e) === "upcoming").length;
  const past = events.filter((e) => getEventStatus(e) === "past").length;

  const summaryCards = [
    { Icon: CalendarDays, label: "ກິດຈະກຳທັງໝົດ", value: events.length, sub: "ກິດຈະກຳ" },
    { Icon: Hourglass, label: "ກຳລັງດຳເນີນ", value: upcoming, sub: "ກິດຈະກຳ" },
    { Icon: Banknote, label: "ສິ້ນສຸດແລ້ວ", value: past, sub: "ກິດຈະກຳ" },
    { Icon: Users, label: "ຜູ້ເຂົ້າຮ່ວມລວມ", value: totalAttendees, sub: "ທ່ານ" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
      {/* ── Page header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            ກິດຈະກຳຕະກູນ
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ຈັດການງານ, ການຮ່ວມງານ, ຮູບພາບ ແລະ ຂໍ້ມູນການໃຊ້ຈ່າຍ
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAddEvent && (
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition"
            >
              <Plus className="h-4 w-4" /> ສ້າງກິດຈະກຳ
            </button>
          )}
        </div>
      </div>

      {/* ── Summary stats ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summaryCards.map(({ Icon, label, value, sub }) => (
          <div
            key={label}
            className="rounded-xl border bg-card p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <Icon className="h-4 w-4 text-primary mb-2" />
            <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{label}</p>
            <p className="text-[11px] text-primary mt-0.5 font-semibold">{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            placeholder="ຄົ້ນຫາກິດຈະກຳ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`px-3 py-1.5 rounded-full text-xs transition font-medium border ${
                filter === c
                  ? "bg-primary text-primary-foreground border-transparent font-bold"
                  : "bg-background text-foreground border-border hover:border-primary/40"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="flex border border-border rounded-lg overflow-hidden shrink-0">
          <button
            onClick={() => setCalView("grid")}
            className={`p-2 transition ${calView === "grid" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCalView("list")}
            className={`p-2 transition ${calView === "list" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="space-y-6">
        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <CalendarDays className="w-16 h-16 mx-auto text-muted-foreground/40 mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">ຍັງບໍ່ມີກິດຈະກຳ</h2>
            <p className="text-muted-foreground mb-6 text-sm">
              ລອງປ່ຽນຕົວກັ່ນຕອງ ຫຼື ສ້າງກິດຈະກຳໃໝ່
            </p>
            {canAddEvent && (
              <button
                onClick={() => setShowAdd(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-800 text-white font-bold hover:bg-emerald-700 transition"
              >
                <Plus className="w-4 h-4" /> ສ້າງກິດຈະກຳທຳອິດ
              </button>
            )}
          </div>
        ) : calView === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((ev, idx) => (
              <EventCard
                key={ev.id}
                ev={ev}
                idx={idx}
                stats={statsByEvent(ev.id)}
                onOpen={() => setSelectedId(ev.id)}
                onDelete={canDeleteEvent ? () => setDeleteId(ev.id) : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((ev) => (
              <EventRow
                key={ev.id}
                ev={ev}
                stats={statsByEvent(ev.id)}
                onOpen={() => setSelectedId(ev.id)}
                onDelete={canDeleteEvent ? () => setDeleteId(ev.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── EVENT DETAIL MODAL ── */}
      {selectedId != null && (
        <EventDetailModal
          eventId={selectedId}
          onClose={() => setSelectedId(null)}
          onOpenFinance={(evId: number | null, action?: "income" | "expense") => {
            setSelectedId(null);
            navigate({
              to: "/finance",
              search: evId != null ? { event: evId, ...(action ? { action } : {}) } : {},
            });
          }}
          onRequestDelete={
            canDeleteEvent
              ? () => {
                  setDeleteId(selectedId);
                  setSelectedId(null);
                }
              : undefined
          }
        />
      )}

      {/* ── ADD EVENT MODAL ── */}
      {showAdd && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="bg-background rounded-2xl w-full max-w-md max-h-[90vh] overflow-auto shadow-2xl animate-in slide-in-from-bottom-4 duration-250"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 bg-gradient-to-r from-emerald-800 to-emerald-400 rounded-t-2xl" />
            <div className="p-6 space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-emerald-600" /> ສ້າງກິດຈະກຳໃໝ່
                </h3>
                <button
                  onClick={() => setShowAdd(false)}
                  className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/70 transition"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ຊື່ກິດຈະກຳ *
                  </label>
                  <input
                    type="text"
                    placeholder="ຕົວຢ່າງ: ງານປະຊຸມຄອບຄົວປະຈຳປີ"
                    value={eventForm.title}
                    onChange={(e) => setEventField("title", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ຜູ້ຈັດງານ *
                  </label>
                  <SearchableMemberSelect
                    value={eventForm.organizerId}
                    onChange={(id) =>
                      setEventForm((p) => ({
                        ...p,
                        organizerId: id ?? "",
                        organizer: getMemberById(id)?.name ?? "",
                      }))
                    }
                    placeholder="ເລືອກຜູ້ຈັດງານ..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ປະເພດກິດຈະກຳ
                  </label>
                  <select
                    value={eventForm.category}
                    onChange={(e) => setEventField("category", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition text-foreground"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ວັນທີຈັດງານ *
                  </label>
                  <input
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventField("date", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ເວລາຈັດງານ *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <input
                        type="time"
                        value={eventForm.timeStart}
                        onChange={(e) => setEventField("timeStart", e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                      />
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        ເວລາເລີ່ມ
                      </span>
                    </div>
                    <div>
                      <input
                        type="time"
                        value={eventForm.timeEnd}
                        onChange={(e) => setEventField("timeEnd", e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                      />
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        ເວລາສິ້ນສຸດ
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ສະຖານທີ່ *
                  </label>
                  <input
                    type="text"
                    placeholder="ບ້ານ, ຮ້ານອາຫານ, ຫ້ອງປະຊຸມ ຫຼື ສະຖານທີ່ອື່ນ"
                    value={eventForm.location}
                    onChange={(e) => setEventField("location", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">
                    ຈຳນວນເງິນຕໍ່ຄົນ (ກີບ) *
                  </label>
                  <input
                    type="number"
                    placeholder="ຕົວຢ່າງ: 50000"
                    value={eventForm.expectedPerMember}
                    onChange={(e) => setEventField("expectedPerMember", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-600 mb-1">ລາຍລະອຽດ</label>
                  <textarea
                    rows={3}
                    placeholder="ລາຍລະອຽດ ຫຼື ໝາຍເຫດຂອງກິດຈະກຳ"
                    value={eventForm.description}
                    onChange={(e) => setEventField("description", e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 transition resize-vertical"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleCreateEvent}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-800 text-white font-bold text-sm hover:bg-emerald-700 transition"
                >
                  <CheckCircle2 className="w-4 h-4" /> ບັນທຶກ
                </button>
                <button
                  onClick={() => setShowAdd(false)}
                  className="px-5 py-3 rounded-xl bg-muted text-foreground text-sm hover:bg-muted/70 transition"
                >
                  ຍົກເລີກ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE EVENT CONFIRMATION ── */}
      <AlertDialog
        open={deleteId != null}
        onOpenChange={(o) => {
          if (!o) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ຢືນຢັນການລຶບກິດຈະກຳ</AlertDialogTitle>
            <AlertDialogDescription>
              ການລຶບກິດຈະກຳຈະບໍ່ສາມາດກັບຄືນໄດ້. ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງ (ບໍລິຈາກ, ຮູບພາບ, ຜູ້ເຂົ້າຮ່ວມ)
              ຍັງຄົງຢູ່ໃນຄັງເງິນແຕ່ຈະບໍ່ເຊື່ອມຕໍ່ກັບກິດຈະກຳນີ້ອີກ.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ຍົກເລີກ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteId != null) {
                  const id = deleteId;
                  void deleteEvent(id).then((ok) => {
                    if (ok) toast.success("ລຶບກິດຈະກຳແລ້ວ");
                  });
                }
                setDeleteId(null);
              }}
            >
              ລຶບ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
