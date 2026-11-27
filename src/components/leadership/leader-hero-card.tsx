// Part of the /leadership page (split out of src/routes/leadership.tsx).
import { Leader } from "./shared";
import { Crown, Phone } from "lucide-react";

// Featured hero card for the #1-ranked leader (ປະທານຕະກູນ / top active leader).
export function LeaderHeroCard({
  leader,
  onClick,
  onViewMember,
}: {
  leader: Leader;
  onClick: () => void;
  onViewMember: (id?: number) => void;
}) {
  return (
    <div
      onClick={onClick}
      className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8 text-primary-foreground shadow-md cursor-pointer"
    >
      <Crown
        className="pointer-events-none absolute -right-6 -top-6 w-40 h-40 text-primary-foreground/10 rotate-12"
        strokeWidth={1.25}
      />
      <div className="relative flex flex-col gap-4 max-w-lg">
        <span className="inline-flex w-fit items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Crown className="w-3.5 h-3.5" /> ຫົວໜ້າຕະກູນປັດຈຸບັນ
        </span>
        <div>
          <div className="text-2xl sm:text-3xl font-bold leading-tight">{leader.name}</div>
          <div className="text-sm text-primary-foreground/80 mt-1.5 leading-relaxed">
            {leader.position}
          </div>
        </div>
        {leader.phone && leader.phone !== "-" && leader.phone !== "020-xxxx-xxxx" && (
          <div className="flex items-center gap-2 text-sm text-primary-foreground/90">
            <Phone className="w-4 h-4" /> {leader.phone}
          </div>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onViewMember(leader.memberId);
          }}
          disabled={!leader.memberId}
          className="mt-1 w-fit px-5 py-2.5 rounded-xl bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed backdrop-blur"
        >
          ເບິ່ງໂປຣໄຟລ໌
        </button>
      </div>
    </div>
  );
}
