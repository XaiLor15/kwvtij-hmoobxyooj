import { useEffect, useState } from "react";
import { BackToHomeButton } from "@/components/enterprise/back-to-home-button";
import { EmptyState, MemberAvatar, StatusBadge } from "@/components/members/badges";
import { DetailSheet } from "@/components/members/detail-sheet";
import { MemberCard } from "@/components/members/member-card";
import { AddMemberModal, EditMemberModal } from "@/components/members/member-forms";
import { TreeNode } from "@/components/members/tree";
import { buildMemberStats, getTreeSearchSets } from "@/components/members/utils";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { downloadCsv } from "@/lib/csv";
import {
  addMember as storeAddMember,
  deleteMember as storeDeleteMember,
  updateMember as storeUpdateMember,
  useMembers,
} from "@/lib/members-data";
import { usePermissions } from "@/lib/permissions";
import type { Member, MemberInput } from "@/lib/models";
import { BRANCHES, matchesSearchTokens } from "@/lib/utils";
import { createFileRoute } from "@tanstack/react-router";
import {
  ChevronRight,
  Download,
  Filter,
  List,
  Network,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/members")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { member?: number; action?: string; edit?: number } => ({
    member: search.member != null ? Number(search.member) : undefined,
    action: typeof search.action === "string" ? search.action : undefined,
    edit: search.edit != null ? Number(search.edit) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "ສະມາຊິກ — ລະບົບຄຸ້ມຄອງຕະກູນ" },
      { name: "description", content: "ສະມາຊິກ — ລະບົບຄຸ້ມຄອງຂໍ້ມູນຕະກູນ" },
      { property: "og:title", content: "ສະມາຊິກ — ລະບົບຄຸ້ມຄອງຕະກູນ" },
      { property: "og:description", content: "ສະມາຊິກ — ລະບົບຄຸ້ມຄອງຂໍ້ມູນຕະກູນ" },
    ],
  }),
  component: MembersPage,
});

// ── Main Page ─────────────────────────────────────────────────────────────────
function MembersPage() {
  const [viewMode, setViewMode] = useState("table"); // tree | table (card view removed)
  const [search, setSearch] = useState("");
  const [filterGen, setFilterGen] = useState("all");
  const [filterGender, setFilterGender] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selected, setSelected] = useState<Member | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const members = useMembers();
  const [showAdd, setShowAdd] = useState(false);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const STATS = buildMemberStats(members);
  const perms = usePermissions();
  const canAdd = perms.canCreate("members");
  const canEditMember = perms.canEdit("members");
  const canDeleteMember = perms.canDelete("members");

  const addMember = (m: MemberInput) => storeAddMember(m);

  const { member: memberParam, action: actionParam, edit: editParam } = Route.useSearch();
  const [editing, setEditing] = useState<Member | null>(null);
  useEffect(() => {
    if (memberParam != null) {
      const m = members.find((x) => x.id === Number(memberParam));
      if (m) setSelected(m);
    }
  }, [memberParam, members]);
  useEffect(() => {
    if (actionParam === "add" && canAdd) setShowAdd(true);
  }, [actionParam, canAdd]);
  useEffect(() => {
    if (editParam != null && canEditMember) {
      const m = members.find((x) => x.id === Number(editParam));
      if (m) setEditing(m);
    }
  }, [editParam, members, canEditMember]);

  const updateMember = (id: number, patch: MemberInput) => storeUpdateMember(id, patch);

  const openEdit = (m: Member) => {
    setSelected(null);
    setEditing(m);
  };

  // Exports the members currently shown (after search/filters). Contact
  // details are included only for signed-in members, who are the only ones
  // the database sends them to.
  const exportMembers = () => {
    const rows = filtered.map((m) => ({
      ລະຫັດ: m.id,
      ຊື່: m.name,
      ຊື່ຫຼິ້ນ: m.nickname,
      ເພດ: m.gender === "F" ? "ຍິງ" : "ຊາຍ",
      ອາຍຸ: m.age || "",
      ລຸ້ນ: m.gen,
      ກຸ່ມ: m.branch,
      ບົດບາດ: m.role,
      ບ້ານ: m.village,
      ເມືອງ: m.district,
      ແຂວງ: m.province,
      ສະຖານະ: m.status === "deceased" ? "ເສຍຊີວິດ" : "ມີຊີວິດ",
      ...(perms.isAuthenticated ? { ເບີໂທ: m.phone, ວັນເກີດ: m.birthdate ?? "" } : {}),
    }));
    if (!downloadCsv("members.csv", rows)) toast.error("ບໍ່ມີຂໍ້ມູນໃຫ້ export");
  };

  // Search filter

  const filtered = members.filter((m) => {
    if (
      search.trim() &&
      !matchesSearchTokens(
        search,
        m.name,
        m.nickname,
        m.role,
        m.position,
        m.village,
        m.province,
        m.phone,
        m.branch,
        `m${String(m.id).padStart(4, "0")}`,
        String(m.id),
      )
    ) {
      return false;
    }
    const matchGen = filterGen === "all" || String(m.gen) === filterGen;
    const matchGender = filterGender === "all" || m.gender === filterGender;
    const matchStatus = filterStatus === "all" || m.status === filterStatus;
    return matchGen && matchGender && matchStatus;
  });

  // Quick-pick suggestions for the search box (top 8 matches)
  const suggestions = search.trim()
    ? members
        .filter((m) =>
          matchesSearchTokens(
            search,
            m.name,
            m.nickname,
            m.village,
            `m${String(m.id).padStart(4, "0")}`,
            String(m.id),
          ),
        )
        .slice(0, 8)
    : [];

  // Tree-view search sets: matches + ancestor paths
  const { matchedIds, visibleIds } = getTreeSearchSets(search, members);
  const treeSearching = search.trim().length > 0;

  const viewModes = [
    { id: "tree", Icon: Network, label: "ສາຍຕະກູນ" },
    { id: "table", Icon: List, label: "ຕາຕະລາງ" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
      {/* Back button */}
      <BackToHomeButton />

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            ສະມາຊິກຕະກູນ
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            ຄົ້ນຫາ, ຈັດການ ແລະ ເບິ່ງສາຍຕະກູນຂອງສະມາຊິກ
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {canAdd && (
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-sm hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" /> ເພີ່ມສະມາຊິກ
            </button>
          )}
          <button
            onClick={exportMembers}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm font-semibold hover:bg-muted transition-colors"
          >
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {/* Stats Grid — leadership-style icon-left cards, mobile-first 2 cols */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border bg-card shadow-sm p-3.5 sm:p-4 flex items-center gap-3 min-w-0"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <s.Icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xl sm:text-2xl font-bold text-foreground leading-none tabular-nums">
                {s.value}
              </div>
              <div className="text-[11px] sm:text-xs text-muted-foreground mt-1 truncate">
                {s.label}
              </div>
              {s.hint ? (
                <div className="text-[10px] sm:text-[11px] text-muted-foreground/70 mt-0.5 truncate">
                  {s.hint}
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {/* Search + Filters + View Toggle */}
      <div className="flex flex-wrap gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-0 basis-[160px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="ຄົ້ນຫາຊື່, ຊື່ຫຼິ້ນ, ບ້ານ, ລະຫັດ (m0001)..."
            className="pl-9 pr-8 text-sm h-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="ລ້າງການຄົ້ນຫາ"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-50 top-full mt-1 left-0 right-0 sm:right-auto sm:min-w-[320px] rounded-lg border bg-popover shadow-lg overflow-hidden">
              {suggestions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSelected(m);
                    setShowSuggestions(false);
                    setSearch(m.name);
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent transition-colors"
                >
                  <MemberAvatar member={m} className="h-8 w-8 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{m.name}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      M{String(m.id).padStart(4, "0")}
                      {m.village ? ` · ບ້ານ${m.village}` : ""}
                      {m.nickname ? ` · ${m.nickname}` : ""}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filter toggle */}
        <Button
          variant={showFilters ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="gap-1.5 text-xs h-9 shrink-0"
        >
          <Filter className="h-3.5 w-3.5" /> ກັ່ນຕອງ
        </Button>

        {/* View mode */}
        <div className="flex rounded-lg border border-border overflow-hidden shrink-0">
          {viewModes.map(({ id, Icon: Ic, label }) => (
            <button
              key={id}
              onClick={() => setViewMode(id)}
              className={`flex items-center gap-1.5 px-3 h-9 text-xs transition-colors ${
                viewMode === id
                  ? "bg-muted text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <Ic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <Card className="rounded-xl border bg-card shadow-sm">
          <CardContent className="p-4 flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1.5 min-w-[120px]">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                ລຸ້ນ
              </label>
              <Select value={filterGen} onValueChange={setFilterGen}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    ["all", "ທັງໝົດ"],
                    ["1", "ລຸ້ນທີ 1 (Phaj 1)"],
                    ["2", "ລຸ້ນທີ 2 (Phaj 2)"],
                    ["3", "ລຸ້ນທີ 3 (Phaj 3)"],
                    ["4", "ລຸ້ນທີ 4 (Phaj 4)"],
                    ["5", "ລຸ້ນທີ 5 (Phaj 5)"],
                    ["6", "ລຸ້ນທີ 6 (Phaj 6)"],
                  ].map(([v, l]) => (
                    <SelectItem key={v} value={v} className="text-xs">
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5 min-w-[120px]">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                ເພດ
              </label>
              <Select value={filterGender} onValueChange={setFilterGender}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    ["all", "ທັງໝົດ"],
                    ["M", "ຊາຍ"],
                    ["F", "ຍິງ"],
                  ].map(([v, l]) => (
                    <SelectItem key={v} value={v} className="text-xs">
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5 min-w-[120px]">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                ສະຖານະ
              </label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[
                    ["all", "ທັງໝົດ"],
                    ["alive", "ມີຊີວິດ"],
                    ["deceased", "ເສຍຊີວິດ"],
                  ].map(([v, l]) => (
                    <SelectItem key={v} value={v} className="text-xs">
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilterGen("all");
                setFilterGender("all");
                setFilterStatus("all");
                setSearch("");
              }}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs h-8 gap-1.5"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Result count */}
      <p className="text-xs text-muted-foreground">
        {viewMode === "tree" && treeSearching ? (
          <>
            ພົບ <span className="text-primary font-semibold">{matchedIds.size}</span> ຄົນ ໃນສາຍຕະກູນ
          </>
        ) : (
          <>
            ສະແດງ <span className="text-primary font-semibold">{filtered.length}</span> /{" "}
            {members.length} ສະມາຊິກ
          </>
        )}
      </p>

      {/* ── TREE VIEW ── */}
      {viewMode === "tree" && (
        <Card className="rounded-xl border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center gap-2 pb-3 pt-4 px-5 border-b border-border space-y-0">
            <Network className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold text-foreground">ສາຍຕະກູນ</span>
            {treeSearching && (
              <Badge variant="secondary" className="ml-2 text-[10px]">
                ພົບ {matchedIds.size} ຄົນ
              </Badge>
            )}
            <div className="ml-auto flex gap-2">
              {BRANCHES.map((b) => {
                const roots = members.filter((m) => !m.parent && m.branch === b);
                const hasVisible = roots.some((r) => visibleIds.has(r.id));
                if (treeSearching && !hasVisible) return null;
                return (
                  <Badge
                    key={b}
                    variant="outline"
                    className="text-[10px] text-emerald-600 border-emerald-200"
                  >
                    {b.split(" (")[0]}
                  </Badge>
                );
              })}
            </div>
          </CardHeader>
          <CardContent className="p-4 overflow-x-auto">
            <div className="flex flex-col gap-5 min-w-[320px]">
              {BRANCHES.map((branch) => {
                const roots = members.filter((m) => !m.parent && m.branch === branch);
                const visibleRoots = roots.filter((r) => visibleIds.has(r.id));
                if (visibleRoots.length === 0) return null;
                return (
                  <div key={branch}>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                      {branch}
                    </p>
                    <div className="flex flex-col gap-2">
                      {visibleRoots.map((root) => (
                        <TreeNode
                          key={root.id}
                          member={root}
                          allMembers={members}
                          depth={0}
                          onSelect={setSelected}
                          visibleIds={visibleIds}
                          matchedIds={matchedIds}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── GRID VIEW ── */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              onSelect={setSelected}
              onEdit={canEditMember ? openEdit : undefined}
            />
          ))}
          {filtered.length === 0 && (
            <EmptyState onAdd={canAdd ? () => setShowAdd(true) : undefined} />
          )}
        </div>
      )}

      {/* ── TABLE VIEW ── */}
      {viewMode === "table" && (
        <Card className="rounded-2xl border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-gradient-to-r from-emerald-50 to-teal-50/50">
                <tr className="border-b border-border">
                  {["ສະມາຊິກ", "ເພດ", "ອາຍຸ", "Phaj", "ຕຳແໜ່ງ", "ທີ່ຢູ່", "ສະຖານະ", ""].map((h) => (
                    <th
                      key={h}
                      className="text-left text-[11px] font-bold text-emerald-700 uppercase tracking-wide px-4 py-3.5 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((m) => {
                  const addr =
                    m.address ||
                    [m.village, m.province].filter((p) => p && p !== "-").join(", ") ||
                    "-";
                  return (
                    <tr
                      key={m.id}
                      onClick={() => setSelected(m)}
                      className="cursor-pointer hover:bg-emerald-50/50 transition-colors group"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <MemberAvatar
                            member={m}
                            className="h-9 w-9 shrink-0 ring-2 ring-transparent group-hover:ring-emerald-200 transition"
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate ${m.status === "deceased" ? "text-muted-foreground" : "text-foreground"}`}
                            >
                              {m.name}
                            </p>
                            {m.nickname && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                @{m.nickname}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {m.gender === "M" ? "♂ ຊາຍ" : "♀ ຍິງ"}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">
                        {m.age || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] text-emerald-600 border-emerald-200 bg-emerald-50/50"
                        >
                          Phaj {m.gen}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground/80 whitespace-nowrap max-w-[180px] truncate">
                        {m.role}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px] truncate">
                        {addr}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canEditMember && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEdit(m);
                              }}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-emerald-100 hover:text-emerald-700 transition"
                              aria-label="ແກ້ໄຂ"
                              title="ແກ້ໄຂ"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMember && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingMember(m);
                              }}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-rose-100 hover:text-rose-700 transition"
                              aria-label="ລຶບ"
                              title="ລຶບ"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-10">
                <EmptyState onAdd={canAdd ? () => setShowAdd(true) : undefined} />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Detail Sheet */}
      <DetailSheet
        member={selected}
        allMembers={members}
        onClose={() => setSelected(null)}
        onSelect={setSelected}
        onEdit={canEditMember ? openEdit : undefined}
      />

      {/* Add Member Modal */}
      <AddMemberModal
        open={showAdd}
        onOpenChange={setShowAdd}
        allMembers={members}
        onAdd={addMember}
      />

      {/* Edit Member Modal */}
      <EditMemberModal
        open={!!editing}
        onOpenChange={(v: boolean) => {
          if (!v) setEditing(null);
        }}
        member={editing}
        allMembers={members}
        onSave={async (patch: MemberInput) => {
          if (!editing) return;
          const saved = await updateMember(editing.id, patch);
          if (!saved) return; // the store already showed the error
          toast.success("ບັນທຶກການແກ້ໄຂສຳເລັດ");
          setEditing(null);
        }}
      />

      {/* Delete Member Confirmation */}
      <AlertDialog
        open={!!deletingMember}
        onOpenChange={(o) => {
          if (!o) setDeletingMember(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ຢືນຢັນການລຶບສະມາຊິກ</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingMember
                ? `ທ່ານກຳລັງລຶບ "${deletingMember.name}". ການກະທຳນີ້ບໍ່ສາມາດກັບຄືນໄດ້ ແລະ ຈະຕັດການເຊື່ອມຕໍ່ກັບລູກ-ພໍ່-ຄູ່ສົມລົດ.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ຍົກເລີກ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                const target = deletingMember;
                setDeletingMember(null);
                if (!target) return;
                const removed = await storeDeleteMember(target.id);
                if (removed) toast.success("ລຶບສະມາຊິກແລ້ວ");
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
