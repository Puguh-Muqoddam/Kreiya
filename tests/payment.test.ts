import assert from "node:assert/strict";
import { before, test } from "node:test";
import type { PrismaClient } from "@prisma/client";
import { createOrder, mockFetch, setupTestDb } from "./helpers";

let prisma: PrismaClient;
let checkout: typeof import("@/lib/services/checkout");
let ledger: typeof import("@/lib/services/ledger");

before(async () => {
  prisma = await setupTestDb();
  process.env.MIDTRANS_SERVER_KEY = "test-key";
  checkout = await import("@/lib/services/checkout");
  ledger = await import("@/lib/services/ledger");
});

type Ctx = Parameters<typeof mockFetch>[0];
function mockSnap(t: Ctx) {
  let n = 0;
  mockFetch(t, () => Response.json({ token: `t${++n}`, redirect_url: `https://snap.test/${n}` }));
}

const pay = (order: { id: string; buyerId: string }, paymentMethod: "QRIS" | "VIRTUAL_ACCOUNT") =>
  checkout.createOrderCheckout({
    buyerUserId: order.buyerId,
    orderIdOrInvoice: order.id,
    paymentMethod,
    appUrl: "http://localhost",
  });

const notify = (
  attempt: { midtransOrderId: string; grossAmount: unknown },
  status: "settlement" | "expire" = "settlement",
  gross = Number(attempt.grossAmount)
) =>
  ledger.processMidtransWebhookNotification({
    order_id: attempt.midtransOrderId,
    transaction_id: `tx-${attempt.midtransOrderId}`,
    status_code: "200",
    gross_amount: `${gross}.00`,
    transaction_status: status,
    signature_key: "a".repeat(128),
  });

const attemptFor = (orderId: string, paymentMethod: string) =>
  prisma.paymentAttempt.findFirstOrThrow({ where: { orderId, paymentMethod } });

test("sesi lama tetap sah setelah pembeli ganti metode", async (t) => {
  mockSnap(t);
  const { order } = await createOrder(prisma);
  assert.ok((await pay(order, "QRIS")).ok);
  assert.ok((await pay(order, "VIRTUAL_ACCOUNT")).ok);

  const qris = await attemptFor(order.id, "QRIS");
  const res = await notify(qris);
  assert.equal(res.ok && res.status, "FUNDED");

  const rows = await prisma.ledgerEntry.findMany({ where: { orderId: order.id } });
  assert.equal(rows.length, 3);
  assert.equal(rows.reduce((s, r) => s + Number(r.amount), 0), Number(qris.grossAmount));
  const funded = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
  assert.equal(Number(funded.paymentGatewayFee), Number(qris.paymentGatewayFee));
});

test("checkout ulang dengan metode sama memakai sesi yang sama", async (t) => {
  mockSnap(t);
  const { order } = await createOrder(prisma);
  assert.deepEqual(await pay(order, "QRIS"), await pay(order, "QRIS"));
  assert.equal(await prisma.paymentAttempt.count({ where: { orderId: order.id } }), 1);
});

test("webhook duplikat paralel hanya mencatat ledger sekali", async (t) => {
  mockSnap(t);
  const { order } = await createOrder(prisma);
  await pay(order, "QRIS");
  const attempt = await attemptFor(order.id, "QRIS");
  await Promise.all([notify(attempt), notify(attempt), notify(attempt)]);
  assert.equal(await prisma.ledgerEntry.count({ where: { orderId: order.id } }), 3);
});

test("bayar ganda dan nominal beda masuk antrean refund kurator", async (t) => {
  mockSnap(t);
  const { order } = await createOrder(prisma);
  await pay(order, "QRIS");
  await pay(order, "VIRTUAL_ACCOUNT");
  await notify(await attemptFor(order.id, "QRIS"));
  const second = await notify(await attemptFor(order.id, "VIRTUAL_ACCOUNT"));
  assert.equal(second.ok && second.needsManualRefund, true);
  await notify(await attemptFor(order.id, "VIRTUAL_ACCOUNT"));
  assert.equal(await prisma.report.count({ where: { orderId: order.id } }), 1);
  assert.equal(await prisma.ledgerEntry.count({ where: { orderId: order.id } }), 3);

  const other = await createOrder(prisma);
  await pay(other.order, "QRIS");
  const res = await notify(await attemptFor(other.order.id, "QRIS"), "settlement", 1_000);
  assert.equal(res.ok && res.needsManualRefund, true);
  assert.equal(await prisma.ledgerEntry.count({ where: { orderId: other.order.id } }), 0);
});

test("sesi kedaluwarsa membatalkan order hanya bila tidak ada sesi lain", async (t) => {
  mockSnap(t);
  const { order, service } = await createOrder(prisma);
  await pay(order, "QRIS");
  await pay(order, "VIRTUAL_ACCOUNT");
  const first = await notify(await attemptFor(order.id, "QRIS"), "expire");
  assert.equal(first.ok && first.status, "ACCEPTED");
  const last = await notify(await attemptFor(order.id, "VIRTUAL_ACCOUNT"), "expire");
  assert.equal(last.ok && last.status, "CANCELLED");
  const svc = await prisma.service.findUniqueOrThrow({ where: { id: service.id } });
  assert.equal(svc.activeSlots, 0);
});

test("checkout menolak bukan pembeli dan order yang tidak ada", async () => {
  const { order, creator } = await createOrder(prisma);
  const other = await pay({ id: order.id, buyerId: creator.id }, "QRIS");
  assert.equal(!other.ok && other.httpStatus, 403);
  const missing = await pay({ id: "tidak-ada", buyerId: creator.id }, "QRIS");
  assert.equal(!missing.ok && missing.httpStatus, 404);
});
