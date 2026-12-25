import assert from "node:assert/strict";
import { before, test } from "node:test";
import type { PrismaClient } from "@prisma/client";
import { createOrder, setupTestDb } from "./helpers";

let prisma: PrismaClient;
let dispute: typeof import("@/lib/services/dispute");
let milestone: typeof import("@/lib/services/milestone");
let curator: typeof import("@/lib/services/curator");
let cron: typeof import("@/lib/services/cron");

before(async () => {
  prisma = await setupTestDb();
  dispute = await import("@/lib/services/dispute");
  milestone = await import("@/lib/services/milestone");
  curator = await import("@/lib/services/curator");
  cron = await import("@/lib/services/cron");
});

const details = "Kreator tidak membalas pesan selama dua minggu.";
type Fixture = Awaited<ReturnType<typeof createOrder>>;

const open = (f: Fixture, actorUserId = f.buyer.id, openDispute = true) =>
  dispute.reportOrderIssue({
    actorUserId,
    input: { orderId: f.order.invoiceNumber, reason: "GHOSTING_OR_DELAY", details, openDispute },
  });

const review = (f: Fixture, decision: "APPROVE" | "REQUEST_REVISION", seq = 1) =>
  milestone.reviewMilestoneDeliverable({
    actorUserId: f.buyer.id,
    input: {
      orderId: f.order.id,
      milestoneId: f.order.milestones[seq - 1].id,
      sequenceOrder: seq,
      decision,
      revisionNote: "Tolong perbaiki",
    },
  });

async function submitted(seq = 1) {
  const f = await createOrder(prisma, "IN_PROGRESS");
  await prisma.milestone.update({
    where: { id: f.order.milestones[seq - 1].id },
    data: { status: "SUBMITTED" },
  });
  return f;
}

test("pembeli dan kreator bisa membuka mediasi; orang lain tidak", async () => {
  const a = await submitted();
  const res = await open(a);
  assert.equal(res.ok && res.orderStatus, "DISPUTED");
  const queue = await curator.getCuratorWorkbenchData();
  assert.ok(queue.disputeQueue.some((d) => d.orderId === a.order.id && d.disputeSummary.includes(details)));
  assert.ok(queue.reportQueue.some((r) => r.orderId === a.order.id));

  const b = await submitted();
  assert.equal((await open(b, b.creator.id)).ok, true);
  const c = await submitted();
  const denied = await open(c, a.buyer.id);
  assert.equal(!denied.ok && denied.httpStatus, 403);
});

test("mediasi ditolak sebelum dana masuk; laporan biasa tidak mengubah status", async () => {
  const f = await createOrder(prisma, "ACCEPTED");
  const res = await open(f);
  assert.equal(!res.ok && res.httpStatus, 409);
  const report = await open(f, f.buyer.id, false);
  assert.equal(report.ok && report.orderStatus, "ACCEPTED");
  const dup = await open(f, f.buyer.id, false);
  assert.equal(!dup.ok && dup.httpStatus, 409);
});

test("milestone order sengketa atau batal tidak bisa mencairkan dana", async () => {
  const f = await submitted();
  await open(f);
  for (const decision of ["APPROVE", "REQUEST_REVISION"] as const) {
    const res = await review(f, decision);
    assert.equal(!res.ok && res.httpStatus, 409);
  }

  const resolved = await curator.executeCuratorActionLive({
    curatorUserId: f.buyer.id,
    input: {
      action: "RESOLVE_DISPUTE",
      orderId: f.order.id,
      decision: "RESOLVE_CANCEL",
      resolutionNote: "Refund penuh",
    },
  });
  assert.ok(resolved.ok);
  const after = await review(f, "APPROVE");
  assert.equal(!after.ok && after.httpStatus, 409);

  const rows = await prisma.ledgerEntry.findMany({ where: { orderId: f.order.id } });
  assert.deepEqual(rows.map((r) => [r.accountType, Number(r.amount)]), [["REFUND", 700_000]]);
});

test("persetujuan normal tetap jalan dan aman diulang", async () => {
  const f = await submitted();
  assert.ok((await review(f, "APPROVE")).ok);
  const again = await review(f, "APPROVE");
  assert.equal(again.ok && again.idempotent, true);
  assert.equal(await prisma.ledgerEntry.count({ where: { orderId: f.order.id } }), 2);
});

test("auto-approve 7 hari berhenti saat sengketa", async () => {
  const disputed = await submitted();
  await open(disputed);
  const normal = await submitted();
  const later = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000);
  const res = await cron.runDailyOrderMaintenanceCron(later);
  assert.ok(res.autoApprovedMilestones.includes(`${normal.order.invoiceNumber}:M1`));
  assert.ok(!res.autoApprovedMilestones.includes(`${disputed.order.invoiceNumber}:M1`));
});
