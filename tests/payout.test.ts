import assert from "node:assert/strict";
import { before, test } from "node:test";
import type { PrismaClient } from "@prisma/client";
import { createOrder, mockFetch, setupTestDb } from "./helpers";

let prisma: PrismaClient;
let payout: typeof import("@/lib/services/payout");
let ledger: typeof import("@/lib/services/ledger");

before(async () => {
  prisma = await setupTestDb();
  process.env.MIDTRANS_IRIS_CREATOR_API_KEY = "test-iris";
  payout = await import("@/lib/services/payout");
  ledger = await import("@/lib/services/ledger");
});

async function creatorWithBalance(amount = 500_000) {
  const { creator } = await createOrder(prisma);
  await prisma.ledgerEntry.create({
    data: {
      userId: creator.id,
      accountType: "CREATOR_RELEASE",
      direction: "CREDIT",
      amount,
      idempotencyKey: `seed:${creator.id}`,
    },
  });
  return creator.id;
}

const send = (
  creatorUserId: string,
  ref: string,
  amountIdr = 200_000,
  payoutChannel: "MIDTRANS_IRIS" | "MANUAL_ADMIN_TRANSFER" = "MIDTRANS_IRIS"
) =>
  payout.recordCreatorPayout({
    curatorUserId: "kurator",
    input: {
      action: "RECORD_PAYOUT",
      creatorUserId,
      amountIdr,
      payoutChannel,
      bankReference: ref,
      beneficiaryBank: "bca",
      beneficiaryAccount: "1234567890",
      beneficiaryName: "Kreator",
      note: "",
    },
  });

const balance = async (id: string) => (await ledger.getCreatorLedgerBalance(id)).availableBalance;
const accepted = (ref: string) => Response.json({ payouts: [{ reference_no: ref, status: "queued" }] });
const webhook = (reference_no: string, status: "completed" | "failed", amount = 200_000) =>
  payout.processIrisPayoutNotification({ reference_no, status, amount });

test("saldo sudah ditahan saat Iris dipanggil, di luar transaksi", async (t) => {
  const id = await creatorWithBalance();
  let during = -1;
  mockFetch(t, async () => {
    during = await balance(id);
    return accepted("iris-1");
  });
  assert.ok((await send(id, "REF-1")).ok);
  assert.equal(during, 300_000);
  assert.ok((await webhook("iris-1", "completed")).ok);
  const row = await prisma.creatorPayout.findUniqueOrThrow({ where: { referenceNo: "iris-1" } });
  assert.equal(row.status, "COMPLETED");
  assert.equal(await balance(id), 300_000);
});

test("penolakan pasti mengembalikan saldo", async (t) => {
  const id = await creatorWithBalance();
  mockFetch(t, () => Response.json({ error_message: "Rekening salah" }, { status: 400 }));
  assert.equal((await send(id, "REF-2")).ok, false);
  assert.equal(await balance(id), 500_000);
});

test("gangguan jaringan menahan saldo dan percobaan ulang memakai kunci yang sama", async (t) => {
  const id = await creatorWithBalance();
  const keys: Array<string | null> = [];
  mockFetch(t, (_url, init) => {
    keys.push(new Headers(init?.headers).get("X-Idempotency-Key"));
    if (keys.length === 1) throw new Error("timeout");
    return accepted("iris-3");
  });
  assert.equal((await send(id, "REF-3")).ok, false);
  assert.equal(await balance(id), 300_000);
  assert.equal((await send(id, "REF-3", 250_000)).ok, false);
  assert.ok((await send(id, "REF-3")).ok);
  assert.equal(keys.length, 2);
  assert.equal(keys[0], keys[1]);
  assert.equal(await balance(id), 300_000);
});

test("webhook gagal membalik saldo tepat sekali", async (t) => {
  const id = await creatorWithBalance();
  mockFetch(t, () => accepted("iris-4"));
  await send(id, "REF-4");
  const mismatch = await webhook("iris-4", "failed", 1);
  assert.equal(mismatch.ok, false);
  await Promise.all([webhook("iris-4", "failed"), webhook("iris-4", "failed")]);
  assert.equal(await balance(id), 500_000);
  assert.equal((await webhook("tidak-ada", "failed")).ok, false);
});

test("payout manual: saldo cukup, duplikat, dan penarikan paralel", async () => {
  const id = await creatorWithBalance();
  const manual = (ref: string, amt: number) => send(id, ref, amt, "MANUAL_ADMIN_TRANSFER");
  const results = await Promise.all([manual("M-01", 300_000), manual("M-02", 300_000)]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(await balance(id), 200_000);
  const used = results[0].ok ? "M-01" : "M-02";
  assert.ok((await manual(used, 300_000)).ok);
  assert.equal((await manual(used, 100_000)).ok, false);
  assert.equal(await balance(id), 200_000);
});
