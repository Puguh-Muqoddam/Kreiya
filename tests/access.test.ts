import assert from "node:assert/strict";
import { before, test } from "node:test";
import { NotFound, S3Client } from "@aws-sdk/client-s3";
import type { PrismaClient } from "@prisma/client";
import { createOrder, setupTestDb } from "./helpers";

let prisma: PrismaClient;

before(async () => {
  prisma = await setupTestDb();
});

test("invoice hanya untuk pihak terkait dan tanpa email di browser", async () => {
  const { getOrderInvoiceSummary, toClientOrderInvoice } = await import("@/lib/services/ledger");
  const { getOrderViewerRole } = await import("@/lib/services/order-access");
  const f = await createOrder(prisma);
  const stranger = (await createOrder(prisma)).buyer;
  const invoice = await getOrderInvoiceSummary(f.order.invoiceNumber);
  assert.ok(invoice);
  assert.equal(getOrderViewerRole(f.buyer, invoice), "BUYER");
  assert.equal(getOrderViewerRole(f.creator, invoice), "ARTIST");
  assert.equal(getOrderViewerRole({ id: "x", role: "CURATOR" }, invoice), "CURATOR");
  assert.equal(getOrderViewerRole(stranger, invoice), null);
  assert.equal(getOrderViewerRole(null, invoice), null);
  assert.ok(!JSON.stringify(toClientOrderInvoice(invoice)).includes(f.buyer.email));
});

test("bukti proses harus dari order sendiri dan benar-benar ada di R2", async (t) => {
  Object.assign(process.env, { R2_ACCOUNT_ID: "acc", R2_ACCESS_KEY_ID: "id", R2_SECRET_ACCESS_KEY: "secret" });
  const { verifyUploadedProof } = await import("@/lib/services/proof");
  const { createPresignedProofUpload, buildProofKeyPrefix } = await import("@/lib/storage/r2");
  const f = await createOrder(prisma, "IN_PROGRESS");
  const prefix = buildProofKeyPrefix(f.order.invoiceNumber, f.creator.username);

  const upload = await createPresignedProofUpload({
    orderInvoice: f.order.invoiceNumber,
    ownerHandle: f.creator.username,
    originalFilename: "karya final.psd",
    byteLength: 20_000_000,
    simulate: false,
  });
  assert.ok(upload.objectKey.startsWith(prefix));
  const query = new URL(upload.uploadUrl!).searchParams;
  assert.match(query.get("X-Amz-SignedHeaders") ?? "", /content-length/);
  assert.ok(![...query.keys()].some((k) => /checksum/i.test(k)));

  const check = (objectKey: string, actorUserId = f.creator.id) =>
    verifyUploadedProof({ orderIdOrInvoice: f.order.id, actorUserId, objectKey });
  const foreign = await check("proof-of-process/lain/orang/1-a.psd");
  assert.equal(!foreign.ok && foreign.httpStatus, 400);
  const notOwner = await check(upload.objectKey, f.buyer.id);
  assert.equal(!notOwner.ok && notOwner.httpStatus, 403);

  let head: () => unknown = () => ({ ContentLength: 20_000_000 });
  t.mock.method(S3Client.prototype, "send", async () => head());
  assert.ok((await check(upload.objectKey)).ok);
  head = () => ({ ContentLength: 0 });
  assert.equal((await check(upload.objectKey)).ok, false);
  head = () => {
    throw new NotFound({ message: "tidak ada", $metadata: {} });
  };
  assert.equal((await check(upload.objectKey)).ok, false);
});

test("database live tidak pernah jatuh ke data contoh", async () => {
  const { getOrderInvoiceSummary } = await import("@/lib/services/ledger");
  const { getOrderWorkspace } = await import("@/lib/services/milestone");
  const { getPublicCreatorProfile } = await import("@/lib/services/service");
  const { getServiceForBrief } = await import("@/lib/services/order");
  const { getCuratorWorkbenchData } = await import("@/lib/services/curator");
  const { getInitialExploreServices } = await import("@/lib/services/explore");
  assert.equal(await getOrderInvoiceSummary("tidak-ada"), null);
  assert.equal(await getOrderWorkspace("tidak-ada"), null);
  assert.equal(await getPublicCreatorProfile("tidak-ada"), null);
  assert.equal(await getServiceForBrief("tidak-ada"), null);

  await prisma.$executeRawUnsafe("DROP SCHEMA public CASCADE");
  await assert.rejects(getOrderInvoiceSummary("x"));
  await assert.rejects(getOrderWorkspace("x"));
  await assert.rejects(getCuratorWorkbenchData());
  await assert.rejects(getInitialExploreServices());
});
