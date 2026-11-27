// Part of the /leadership page (split out of src/routes/leadership.tsx).
import { Leader, statusMeta } from "./shared";
import { ChevronRight, Pencil, X } from "lucide-react";

// Compact ranked row used for everyone below the hero — carries the rank
// number so the ordering (priority within the leadership) is explicit.
export function LeaderRankRow({
  leader,
  rank,
  onClick,
  onViewMember,
  onEdit,
  onDelete,
}: {
  leader: Leader;
  rank: number;
  onClick: () => void;
  onViewMember: (id?: number) => void;
  onEdit?: (l: Leader) => void;
  onDelete?: (l: Leader) => void;
}) {
  const sm = statusMeta(leader.status);
  return (
    <div
      onClick={onClick}
      className="group rounded-xl border bg-card shadow-sm p-4 flex items-center gap-4 cursor-pointer hover:shadow-md hover:border-primary/30 transition-all"
    >
      <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
        {rank}
      </div>
      <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 select-none">
        {leader.initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm text-foreground truncate">{leader.name}</div>
        <div className="text-xs text-primary font-semibold mt-0.5 truncate">{leader.position}</div>
        <div className="flex gap-1.5 flex-wrap mt-1.5">
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            {leader.generation}
          </span>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
            {leader.lineage}
          </span>
        </div>
      </div>
      <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${sm.cls}`}>
          {sm.label}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onEdit && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(leader);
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
              onViewMember(leader.memberId);
            }}
            disabled={!leader.memberId}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            title="ເບິ່ງສາຍຕະກູນ"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(leader);
              }}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
              title="ລຶບ"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
