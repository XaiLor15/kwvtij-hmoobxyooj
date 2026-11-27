// Pure helpers: no database, no React.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canCreate, canDelete, canEdit } from "@/lib/access";
import { toCsv } from "@/lib/csv";
import { changedFields } from "@/lib/diff";
import { getEventStatus } from "@/lib/events-data";
import {
  activityParticipantStats,
  memberDonationForEvent,
  paymentStatus,
} from "@/lib/fund-finance";
import { newId } from "@/lib/ids";
import { buildNotifications, daysUntilBirthday } from "@/lib/notifications";
import { readSource } from "@/lib/public-read";
import { ageFromBirthdate } from "@/lib/utils";

describe("permissions (must match RLS)", () => {
  it("visitors and pending users cannot write", () => {
    for (const role of ["guest", "pending"] as const) {
      assert.equal(canCreate(role, "members"), false);
      assert.equal(canEdit(role, "news"), false);
    }
  });
  it("members write clan content but not finance; cannot delete members", () => {
    assert.equal(canCreate("member", "members"), true);
    assert.equal(canDelete("member", "members"), false);
    assert.equal(canCreate("member", "finance"), false);
    assert.equal(canEdit("member", "fund"), false);
  });
  it("admins can do everything", () => {
    assert.equal(canDelete("admin", "members"), true);
    assert.equal(canCreate("admin", "finance"), true);
  });
});

describe("readSource", () => {
  it("never selects private columns for visitors or pending users", () => {
    assert.deepEqual(readSource("members", "member"), {
      from: "members",
      columns: "*",
      full: true,
    });
    assert.equal(readSource("members", "guest").columns.includes("phone"), false);
    assert.equal(readSource("members", "pending").from, "members_public");
  });
});

describe("changedFields", () => {
  it("treats null / undefined / empty string as equal", () => {
    const before = { id: 1, name: "A", phone: "-", birthdate: undefined, parent: 3 };
    const after = { ...before, name: "B", birthdate: "" };
    assert.deepEqual(changedFields(before, after, ["id"]), { name: "B" });
  });
  it("detects cleared values and array changes", () => {
    assert.deepEqual(changedFields({ parent: 3 }, { parent: undefined }), { parent: undefined });
    assert.deepEqual(changedFields({ tags: ["a"] }, { tags: ["b"] }), { tags: ["b"] });
  });
});

describe("newId", () => {
  it("is unique and well formed", () => {
    const ids = new Set(Array.from({ length: 50_000 }, () => newId("TXN")));
    assert.equal(ids.size, 50_000);
    assert.match([...ids][0], /^TXN-\d{8}-[0-9A-Z]{10}$/);
  });
});

describe("toCsv", () => {
  it("quotes cells and neutralises spreadsheet formulas", () => {
    const csv = toCsv([{ a: '=HYPERLINK("x")', b: 'say "hi"', c: -5 }]);
    assert.equal(csv, '"a","b","c"\r\n"\'=HYPERLINK(""x"")","say ""hi""","-5"');
  });
});

describe("fund rules", () => {
  const member = { id: 1, name: "A" };
  const ev = { id: 9, date: "2026-11-01", expectedPerMember: 100_000 };
  const tx = [
    {
      id: "a",
      eventId: 9,
      memberId: 1,
      direction: "income" as const,
      amount: 40_000,
      date: "2026-10-01",
      contributor: "",
    },
    {
      id: "b",
      eventId: 9,
      memberId: 1,
      direction: "income" as const,
      amount: 30_000,
      date: "2026-10-05",
      contributor: "",
    },
    {
      id: "c",
      eventId: 9,
      memberId: 1,
      direction: "expense" as const,
      amount: 99_999,
      date: "2026-10-06",
      contributor: "",
    },
  ];
  it("sums installments", () => {
    const d = memberDonationForEvent(tx, member, 9);
    assert.equal(d?.amount, 70_000);
    assert.equal(d?.count, 2);
  });
  it("partial / paid / pending / overdue / none", () => {
    const today = Date.parse("2026-11-09T12:00:00Z");
    assert.equal(paymentStatus({ event: ev, donation: { amount: 70_000 }, today }), "partial");
    assert.equal(paymentStatus({ event: ev, donation: { amount: 100_000 }, today }), "paid");
    assert.equal(paymentStatus({ event: ev, donation: null, today }), "overdue");
    assert.equal(
      paymentStatus({ event: ev, donation: null, today: Date.parse("2026-11-01T12:00:00Z") }),
      "pending",
    );
    assert.equal(paymentStatus({ event: ev, donation: null, joinedAt: "2026-11-05" }), "none");
  });
  it("activity stats", () => {
    const s = activityParticipantStats({
      event: ev,
      activeFundMembers: [{ memberId: 1, joinedAt: "" }],
      membersById: new Map([[1, member]]),
      transactions: tx,
    });
    assert.equal(s.collected, 70_000);
    assert.equal(s.partial, 1);
  });
});

describe("dates", () => {
  const today = new Date(2026, 10, 9);
  it("age counts a birthday only once it has passed", () => {
    assert.equal(ageFromBirthdate("1950-11-10", today), 75);
    assert.equal(ageFromBirthdate("1950-11-09", today), 76);
    assert.equal(ageFromBirthdate("", today), null);
  });
  it("event status uses the end time", () => {
    const ev = { date: "2026-11-09", time: "08:00 – 16:00" };
    assert.equal(getEventStatus(ev, new Date(2026, 10, 9, 15, 59)), "upcoming");
    assert.equal(getEventStatus(ev, new Date(2026, 10, 9, 16, 1)), "past");
  });
  it("notifications: birthdays, events, finance only for members", () => {
    assert.equal(daysUntilBirthday("2000-02-29", new Date(2027, 1, 27)), 1);
    const notes = buildNotifications(
      {
        members: [
          { id: 1, name: "Soon", birthdate: "1990-11-12" },
          { id: 2, name: "Dead", birthdate: "1990-11-10", status: "deceased" },
        ],
        events: [{ id: 5, title: "Party", date: "2026-11-11" }],
        transactions: [{ id: "t", date: "2026-11-08", direction: "income", amount: 1 }],
        canSeeFinance: false,
      },
      today,
    );
    assert.deepEqual(
      notes.map((n) => n.key),
      ["bd-1", "ev-5"],
    );
  });
});
