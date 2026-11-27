// Family tree (lineage by father) and lineage breadcrumb.
import type { Member } from "@/lib/models";
import { useState } from "react";
import { MemberAvatar } from "./badges";
import { shortName } from "./utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Star } from "lucide-react";

export const LineagePath = ({
  member,
  allMembers,
  onSelect,
}: {
  member: Member;
  allMembers: readonly Member[];
  onSelect?: (m: Member) => void;
}) => {
  const buildPath = (m: Member, acc: Member[] = []): Member[] => {
    acc.unshift(m);
    if (m.parent) {
      const parent = allMembers.find((x) => x.id === m.parent);
      if (parent) return buildPath(parent, acc);
    }
    return acc;
  };
  const path = buildPath(member);
  return (
    <div className="flex items-center flex-wrap gap-1.5">
      {path.map((m, i) => {
        const isCurrent = m.id === member.id;
        return (
          <span key={m.id} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => !isCurrent && onSelect?.(m)}
              disabled={isCurrent}
              className={
                isCurrent
                  ? "inline-flex items-center gap-1 rounded-full border-2 border-emerald-500 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                  : "inline-flex items-center rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-emerald-50 hover:text-emerald-700"
              }
            >
              {shortName(m.name)}
              {isCurrent && <Star className="h-3 w-3 fill-emerald-500 text-emerald-500" />}
            </button>
            {i < path.length - 1 && (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
            )}
          </span>
        );
      })}
    </div>
  );
};

// ── Tree Node ─────────────────────────────────────────────────────────────────
export const TreeNode = ({
  member,
  allMembers,
  depth = 0,
  onSelect,
  isLast = false,
  visibleIds,
  matchedIds,
}: {
  member: Member;
  allMembers: readonly Member[];
  depth?: number;
  onSelect: (m: Member) => void;
  isLast?: boolean;
  visibleIds?: Set<number>;
  matchedIds?: Set<number>;
}): React.ReactElement | null => {
  const searching = visibleIds && visibleIds.size !== allMembers.length;
  const isMatch = matchedIds ? matchedIds.has(member.id) : false;
  const [expanded, setExpanded] = useState(depth < 2 || searching);

  if (searching && visibleIds && !visibleIds.has(member.id)) return null;

  const children = allMembers.filter((m) => m.parent === member.id);
  const visibleChildren =
    searching && visibleIds ? children.filter((c) => visibleIds.has(c.id)) : children;
  const hasChildren = visibleChildren.length > 0;

  return (
    <div className="relative flex flex-col items-start">
      {depth > 0 && (
        <>
          <div
            aria-hidden="true"
            className={`absolute -left-7 top-0 w-0.5 bg-primary/35 ${isLast ? "h-8" : "bottom-0"}`}
          />
          <div aria-hidden="true" className="absolute -left-7 top-8 h-0.5 w-7 bg-primary/50" />
          <div
            aria-hidden="true"
            className="absolute -left-[1px] top-[29px] h-1.5 w-1.5 rounded-full bg-primary ring-2 ring-card"
          />
        </>
      )}

      <div className="relative flex items-center">
        <div
          onClick={() => onSelect(member)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(member);
            }
          }}
          className={`group flex min-h-16 min-w-[200px] max-w-[260px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 shadow-xs transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isMatch
              ? "border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-200"
              : "border-primary/20 bg-card"
          }`}
        >
          <MemberAvatar member={member} className="h-9 w-9 shrink-0" />
          <div className="min-w-0 flex-1">
            <p
              className={`text-xs font-semibold leading-tight truncate ${member.status === "deceased" ? "text-muted-foreground" : isMatch ? "text-emerald-800" : "text-foreground"}`}
            >
              {member.name}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <Badge
                variant="outline"
                className={`text-[9px] px-1.5 py-0 h-4 ${isMatch ? "text-emerald-700 border-emerald-300 bg-emerald-100/50" : "text-emerald-600 border-emerald-200"}`}
              >
                Phaj {member.gen}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {member.gender === "M" ? "♂" : "♀"}
              </span>
            </div>
          </div>
          {hasChildren && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              className="ml-auto h-7 w-7 shrink-0"
              aria-label={expanded ? `ຫຍໍ້ລູກຂອງ ${member.name}` : `ສະແດງລູກຂອງ ${member.name}`}
              aria-expanded={expanded}
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </Button>
          )}
        </div>
        {hasChildren && expanded && (
          <div aria-hidden="true" className="absolute left-6 top-full h-3 w-0.5 bg-primary/35" />
        )}
      </div>

      {hasChildren && expanded && (
        <div className="relative ml-6 mt-3 flex flex-col gap-3 pl-7">
          {visibleChildren.map((child, index) => (
            <TreeNode
              key={child.id}
              member={child}
              allMembers={allMembers}
              depth={depth + 1}
              onSelect={onSelect}
              isLast={index === visibleChildren.length - 1}
              visibleIds={visibleIds}
              matchedIds={matchedIds}
            />
          ))}
        </div>
      )}
    </div>
  );
};
