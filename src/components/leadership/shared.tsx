// Part of the /leadership page (split out of src/routes/leadership.tsx).
import {
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ScrollText,
  Users,
  type LucideIcon,
} from "lucide-react";

export const PALETTE = ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#95d5b2", "#b7e4c7"];

export function deriveInitials(name: string): string {
  const cleaned = name.replace(/^(ທ່ານ|ນາງ|ທ້າວ)\s+/g, "").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const pick = words
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return pick || name.slice(0, 2);
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Leader {
  id: number;
  memberId?: number;
  name: string;
  position: string;
  department: string;
  generation: string;
  lineage: string;
  status: "active" | "former" | "advisor";
  startYear: number;
  endYear?: number;
  phone: string;
  email: string;
  bio: string;
  achievements: string[];
  image: string;
  initials: string;
  color: string;
  // Columns from the leadership table (see person-store.ts)
  branch?: string;
  active?: boolean;
  displayOrder?: number;
  photo?: string | null;
}

export interface OrgNode {
  id: number;
  name: string;
  position: string;
  initials: string;
  color: string;
  children?: OrgNode[];
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

// Position hierarchy — order here defines seniority/rank across the clan
// leadership (index 0 = highest authority). Reused both to build mock
// leaders and to rank the list view by importance.
export const POSITIONS = [
  "ປະທານຕະກູນ",
  "ຮອງປະທານ",
  "ເລຂານຸການ",
  "ຄະນະກຳມະການການເງິນ",
  "ຫົວໜ້າພາກສ່ວນກິດຈະກຳ",
  "ຫົວໜ້າພາກສ່ວນວັດທະນາທຳ",
  "ຄະນະປະຊາສຳພັນ",
  "ຫົວໜ້າຄອບຄົວ",
];

export const POSITION_RANK: Record<string, number> = POSITIONS.reduce(
  (acc, pos, idx) => ({ ...acc, [pos]: idx }),
  {} as Record<string, number>,
);

// Priority/seniority rank for the list view: active leaders first (ordered
// by position hierarchy), then advisors, then former leaders. Lower = higher rank.
export function rankLeader(l: Leader): number {
  const statusOrder = l.status === "active" ? 0 : l.status === "advisor" ? 1 : 2;
  const posRank = POSITION_RANK[l.position] ?? 50;
  return statusOrder * 1000 + posRank;
}

export const LEADER_SECTION_META: Record<Leader["status"], { label: string; Icon: LucideIcon }> = {
  active: { label: "ຄະນະບໍລິຫານ", Icon: Users },
  advisor: { label: "ທີ່ປຶກສາອາວຸໂສ", Icon: Award },
  former: { label: "ອະດີດຜູ້ນຳ", Icon: ScrollText },
};

export function computeLeadershipStats(leaders: Leader[]) {
  const total = leaders.length;
  const active = leaders.filter((l) => l.status === "active").length;
  const advisors = leaders.filter((l) => l.status === "advisor").length;
  const former = leaders.filter((l) => l.status === "former").length;
  const departments = new Set(leaders.map((l) => l.department).filter(Boolean)).size;
  const positions = new Set(leaders.map((l) => l.position).filter(Boolean)).size;
  return [
    { label: "ຄະນະນຳທັງໝົດ", value: String(total), trend: "", Icon: Users },
    { label: "ກຳລັງດຳລົງຕຳແໜ່ງ", value: String(active), trend: "", Icon: CheckCircle2 },
    { label: "ອາວຸໂສທີ່ປຶກສາ", value: String(advisors), trend: "", Icon: Award },
    { label: "ຈຳນວນພາກສ່ວນ", value: String(departments), trend: "", Icon: Building2 },
    { label: "ຜູ້ນຳຮຸ່ນກ່ອນ", value: String(former), trend: "", Icon: ScrollText },
    { label: "ຈຳນວນຕຳແໜ່ງ", value: String(positions), trend: "", Icon: Calendar },
  ];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function statusMeta(status: Leader["status"]) {
  if (status === "active")
    return { label: "ກຳລັງດຳລົງຕຳແໜ່ງ", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  if (status === "advisor")
    return { label: "ທີ່ປຶກສາ", cls: "bg-amber-50 text-amber-700 border-amber-200" };
  return { label: "ອະດີດ", cls: "bg-slate-100 text-slate-500 border-slate-200" };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

export type NewLeader = Partial<Leader> & Record<string, unknown>;
