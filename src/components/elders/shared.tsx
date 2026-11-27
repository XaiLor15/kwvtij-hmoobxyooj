// Part of the /elders page (split out of src/routes/elders.tsx).
import { MEMBERS, useMembers } from "@/lib/members-data";
import {
  Award,
  Cake,
  Flame,
  HeartPulse,
  Image,
  Leaf,
  Lightbulb,
  Medal,
  Music,
  Scale,
  Sparkles,
  TreePine,
  UserPlus,
  Users,
} from "lucide-react";

export const ELDER_PALETTE = [
  { color: "#1b4332", accentColor: "#2d6a4f" },
  { color: "#40916c", accentColor: "#52b788" },
  { color: "#52b788", accentColor: "#74c69d" },
  { color: "#2d6a4f", accentColor: "#40916c" },
];

export function deriveInitials(name: string): string {
  const cleaned = name.replace(/^(ທ່ານ\s+ນາງ|ທ່ານ|ນາງ|ທ້າວ)\s+/g, "").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const pick = words
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return pick || name.slice(0, 2);
}

// ─── Derive elders from MEMBERS (gen 1–3 = ancestors / elders) ────────────────

export const GEN_LABEL: Record<number, string> = {
  1: "ລຸ້ນທີ 1 (Phaj 1)",
  2: "ລຸ້ນທີ 2 (Phaj 2)",
  3: "ລຸ້ນທີ 3 (Phaj 3)",
};

// Priority/seniority rank for the list view: earlier generation first, and
// within the same generation the elder born earliest (most senior) first.
// Lower = higher rank (more senior).
export function rankElder(e: { generation: string; birthYear: number }): number {
  const m = /(\d+)/.exec(e.generation);
  const gen = m ? parseInt(m[1], 10) : 99;
  return gen * 10000 + (e.birthYear || 9999);
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Elder {
  id: number;
  memberId?: number;
  name: string;
  age?: number;
  birthYear: number;
  deathYear?: number;
  generation: string;
  lineage: string;
  gender: "male" | "female";
  status: "living" | "deceased" | "advisor";
  role: string;
  village: string;
  province: string;
  phone?: string;
  bio: string;
  contributions: string[];
  honors: string[];
  initials: string;
  color: string;
  accentColor: string;
  children: number;
  grandchildren: number;
  // Columns from the elders table (see person-store.ts)
  position?: string;
  photo?: string | null;
  active?: boolean;
  displayOrder?: number;
  district?: string;
  address?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

// initialElders is computed reactively inside EldersPage via useMembers().

export function computeElderStats(eldersArr: Elder[]) {
  const total = eldersArr.length;
  const living = eldersArr.filter((e) => e.status === "living").length;
  const advisors = eldersArr.filter((e) => e.status === "advisor").length;
  const deceased = eldersArr.filter((e) => e.status === "deceased").length;
  const males = eldersArr.filter((e) => e.gender === "male").length;
  const females = eldersArr.filter((e) => e.gender === "female").length;
  const ages = eldersArr.filter((e) => typeof e.age === "number").map((e) => e.age as number);
  const oldest = ages.length ? Math.max(...ages) : 0;
  return [
    { label: "ຜູ້ອາວຸໂສທັງໝົດ", value: String(total), Icon: Users, desc: "ທຸກລຸ້ນ" },
    { label: "ອາຍຸສູງສຸດ", value: oldest ? String(oldest) : "—", Icon: Cake, desc: "ປີ" },
    { label: "ຜູ້ຊາຍ", value: String(males), Icon: TreePine, desc: "ເພດຊາຍ" },
    { label: "ຜູ້ຍິງ", value: String(females), Icon: Medal, desc: "ເພດຍິງ" },
    {
      label: "ຍັງມີຊີວິດ",
      value: String(living + advisors),
      Icon: HeartPulse,
      desc: `ທີ່ປຶກສາ ${advisors} ຄົນ`,
    },
    { label: "ລ່ວງລັບ", value: String(deceased), Icon: Flame, desc: "ອະນຸສອນ" },
  ];
}

export function computeCulturalRoles(eldersArr: Elder[]) {
  const total = eldersArr.length;
  const living = eldersArr.filter((e) => e.status !== "deceased").length;
  const advisors = eldersArr.filter((e) => e.status === "advisor").length;
  const male = eldersArr.filter((e) => e.gender === "male").length;
  const female = eldersArr.filter((e) => e.gender === "female").length;
  return [
    {
      Icon: Sparkles,
      title: "ຜູ້ໃຫ້ພອນ",
      desc: "ດຳເນີນພິທີໃຫ້ພອນໃນງານສຳຄັນຕ່າງໆ ຂອງຕະກູນ",
      count: Math.max(0, Math.round(living * 0.25)),
    },
    {
      Icon: Scale,
      title: "ຜູ້ໄກ່ເກ່ຍ",
      desc: "ແກ້ໄຂຂໍ້ຂັດແຍ່ງ ແລະ ສ້າງຄວາມສາມັກຄີໃນຕະກູນ",
      count: Math.max(0, advisors),
    },
    { Icon: Award, title: "ຜູ້ສືບທອດ", desc: "ຮັກສາ ແລະ ຖ່າຍທອດປະເພນີ ແລະ ຄ່ານິຍົມ", count: total },
    {
      Icon: Leaf,
      title: "ຜູ້ຮູ້ສະໝຸນໄພ",
      desc: "ມີຄວາມຮູ້ດ້ານຢາສະໝຸນໄພ ແລະ ການດູແລສຸຂະພາບ",
      count: female,
    },
    {
      Icon: Music,
      title: "ຜູ້ຮູ້ດົນຕີ",
      desc: "ຮັກສາ ແລະ ສອນດົນຕີ ແລະ ເພງຂອງຕະກູນ",
      count: Math.max(0, Math.round(male * 0.4)),
    },
    {
      Icon: Lightbulb,
      title: "ທີ່ປຶກສາ",
      desc: "ໃຫ້ຄຳປຶກສາ ແລະ ແນະນຳໃນການຕັດສິນໃຈສຳຄັນ",
      count: Math.max(advisors, Math.round(total * 0.5)),
    },
  ];
}

export const quickActions = [
  { Icon: UserPlus, label: "ເພີ່ມຜູ້ອາວຸໂສ" },

  { Icon: Image, label: "ອັບໂຫຼດຮູບອະດີດ" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────
