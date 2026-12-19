import fs from "node:fs";
import path from "node:path";
import { evaluatePlatformReadiness } from "../src/lib/config/readiness";

function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const result: Record<string, string> = {};

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).trim();
    }
    result[key] = value;
  }

  return result;
}

const cwd = process.cwd();
const mergedEnv: Record<string, string | undefined> = {
  ...parseEnvFile(path.join(cwd, ".env")),
  ...parseEnvFile(path.join(cwd, ".env.local")),
  ...process.env,
};

const report = evaluatePlatformReadiness(mergedEnv);
const strictMode = process.argv.includes("--strict");

console.log("\n=== Pemeriksaan Kesiapan Environment Kreiya (Bulan 4) ===");
console.log(
  `Mode saat ini      : ${report.overallMode} (${report.requiredReadyCount}/${report.requiredTotalCount} subsistem wajib terkonfigurasi)`
);
console.log(`Mode Midtrans      : ${report.midtransEnvironment}`);
console.log("");

for (const sub of report.subsystems) {
  const icon = sub.configured ? "[OK] " : sub.requiredForLaunch ? "[--] " : "[OPT]";
  console.log(
    `${icon} ${sub.label} (${sub.presentCount}/${sub.totalCount}) -> ${sub.modeLabel}`
  );
  if (sub.missingKeys.length > 0) {
    console.log(`      Belum terisi: ${sub.missingKeys.join(", ")}`);
  }
}

console.log("");
if (report.overallMode === "live_ready") {
  console.log(
    "Seluruh kredensial wajib sudah terisi. Langkah berikutnya: jalankan `npm run db:migrate`, `npm run db:seed`, lalu terapkan `docs/supabase-rls-policies.sql`."
  );
} else {
  console.log(
    "Website tetap berjalan mulus dalam mode pratinjau/simulasi lokal. Ikuti panduan `docs/panduan-aktivasi-live-bulan-4.md` saat siap mengaktifkan akun live."
  );
}

if (strictMode && report.overallMode !== "live_ready") {
  console.error("\n[STRICT] Belum semua kredensial wajib Bulan 4 terisi.");
  process.exit(1);
}
