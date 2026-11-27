// Part of the /elders page (split out of src/routes/elders.tsx).
import { Elder } from "./shared";
import { StatusBadge } from "./status-badge";
import { Baby, Flame, Pencil, Trash2, UsersRound } from "lucide-react";

// Ranked list row — used in priority/seniority order (most senior first).
// `rank === 1` (the clan's most senior living or founding ancestor) gets a
// gold highlight to mark them out, mirroring the reference design.
export function ElderRankRow({
  elder,
  rank,
  onClick,
  onViewMember,
  onEdit,
  onDelete,
}: {
  elder: Elder;
  rank: number;
  onClick: () => void;
  onViewMember: (id?: number) => void;
  onEdit?: (e: Elder) => void;
  onDelete?: (e: Elder) => void;
}) {
  const isDeceased = elder.status === "deceased";
  const isTopRank = rank === 1;
  return (
    <div
      onClick={onClick}
      className={[
        "rounded-xl border bg-card shadow-sm p-4 cursor-pointer transition-all duration-200 hover:shadow-md",
        isTopRank ? "border-2 border-amber-400" : "border-border",
        isDeceased ? "opacity-85" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0 mt-0.5">
          {rank}
        </div>
        <div className="relative shrink-0">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-lg font-bold text-primary">
            {elder.initials}
          </div>
          {isDeceased && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-100 border border-border flex items-center justify-center">
              <Flame className="w-3 h-3 text-slate-500" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div
                className={`font-bold text-sm leading-snug ${isDeceased ? "text-muted-foreground" : "text-foreground"}`}
              >
                {elder.name}
              </div>
              <div className="text-sm text-primary font-semibold mt-0.5">{elder.role}</div>
            </div>
            <StatusBadge status={elder.status} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {isDeceased
              ? elder.birthYear
                ? `ເກີດ ${elder.birthYear}`
                : "ລ່ວງລັບແລ້ວ"
              : elder.age
                ? `ອາຍຸ ${elder.age} ປີ`
                : "ອາຍຸ —"}{" "}
            · {elder.generation}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 gap-3">
        <div className="flex gap-4">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Baby className="w-3.5 h-3.5" /> {elder.children} ລູກ
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <UsersRound className="w-3.5 h-3.5" /> {elder.grandchildren} ຫຼານ
          </div>
        </div>
        <div className="flex gap-1.5">
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(elder);
              }}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="ແກ້ໄຂ"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewMember(elder.memberId);
            }}
            disabled={!elder.memberId}
            className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground text-xs font-semibold hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ສາຍຕະກູນ
          </button>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(elder);
              }}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
              title="ລຶບ"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
