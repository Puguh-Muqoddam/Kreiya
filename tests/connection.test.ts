import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeConnectionString } from "@/lib/db/client";

const mode = (url: string) =>
  new URL(normalizeConnectionString(url)).searchParams.get("sslmode");

test("koneksi database jauh selalu terenkripsi", () => {
  const remote = "postgresql://u:p%40ss@db.example.com:6543/postgres";
  assert.equal(mode(`${remote}?pgbouncer=true`), "no-verify");
  assert.equal(mode(`${remote}?sslmode=require`), "no-verify");
  assert.equal(mode(`${remote}?sslmode=verify-full`), "verify-full");
  assert.equal(mode(`${remote}?sslmode=require&sslrootcert=ca.pem`), "require");
  assert.equal(mode("postgresql://u:p@localhost:5432/x"), null);
  assert.equal(new URL(normalizeConnectionString(remote)).password, "p%40ss");
  assert.equal(normalizeConnectionString(""), "");
});
