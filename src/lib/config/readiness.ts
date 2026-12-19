export interface SubsystemReadiness {
  id:
    | "app"
    | "supabase"
    | "cloudflareR2"
    | "midtransSnap"
    | "midtransIris"
    | "emailAndCron";
  label: string;
  requiredForLaunch: boolean;
  configured: boolean;
  presentCount: number;
  totalCount: number;
  missingKeys: string[];
  modeLabel: string;
}

export interface PlatformReadinessReport {
  overallMode: "live_ready" | "partial_live" | "local_preview";
  requiredReadyCount: number;
  requiredTotalCount: number;
  midtransEnvironment: "production" | "sandbox";
  subsystems: SubsystemReadiness[];
}

function isPresent(env: Record<string, string | undefined>, key: string): boolean {
  const val = env[key]?.trim();
  return Boolean(val && val.length > 0);
}

function checkKeys(
  env: Record<string, string | undefined>,
  keys: string[]
): { presentCount: number; totalCount: number; missingKeys: string[] } {
  const missingKeys = keys.filter((key) => !isPresent(env, key));
  return {
    presentCount: keys.length - missingKeys.length,
    totalCount: keys.length,
    missingKeys,
  };
}

/**
 * Mengevaluasi kesiapan kredensial layanan Kreiya secara aman tanpa pernah
 * mengembalikan nilai rahasia (hanya nama key yang belum terisi dan status boolean).
 */
export function evaluatePlatformReadiness(
  env: Record<string, string | undefined> = process.env
): PlatformReadinessReport {
  const appCheck = checkKeys(env, ["NEXT_PUBLIC_APP_URL"]);
  const supabaseCheck = checkKeys(env, [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "DATABASE_URL",
    "DIRECT_URL",
  ]);
  const r2Check = checkKeys(env, [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_PUBLIC_BUCKET",
    "R2_PRIVATE_BUCKET",
    "NEXT_PUBLIC_R2_PUBLIC_URL",
  ]);
  const midtransSnapCheck = checkKeys(env, [
    "MIDTRANS_SERVER_KEY",
    "NEXT_PUBLIC_MIDTRANS_CLIENT_KEY",
  ]);
  const midtransIrisCheck = checkKeys(env, [
    "MIDTRANS_IRIS_CREATOR_API_KEY",
    "MIDTRANS_IRIS_MERCHANT_KEY",
  ]);
  const emailAndCronCheck = checkKeys(env, [
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "CRON_SECRET",
  ]);

  const midtransEnvironment =
    env.MIDTRANS_IS_PRODUCTION?.trim().toLowerCase() === "true"
      ? "production"
      : "sandbox";

  const subsystems: SubsystemReadiness[] = [
    {
      id: "app",
      label: "Domain & URL Aplikasi",
      requiredForLaunch: true,
      configured: appCheck.missingKeys.length === 0,
      ...appCheck,
      modeLabel:
        appCheck.missingKeys.length === 0
          ? "Terkonfigurasi"
          : "Fallback localhost",
    },
    {
      id: "supabase",
      label: "Supabase (PostgreSQL, Auth & Realtime)",
      requiredForLaunch: true,
      configured: supabaseCheck.missingKeys.length === 0,
      ...supabaseCheck,
      modeLabel:
        supabaseCheck.missingKeys.length === 0
          ? "Siap live DB & Auth"
          : "Mode simulasi lokal",
    },
    {
      id: "cloudflareR2",
      label: "Cloudflare R2 (Portofolio + Proof TTL 30 Hari)",
      requiredForLaunch: true,
      configured: r2Check.missingKeys.length === 0,
      ...r2Check,
      modeLabel:
        r2Check.missingKeys.length === 0
          ? "Dual-bucket R2 aktif"
          : "Fallback pemrosesan lokal",
    },
    {
      id: "midtransSnap",
      label: "Midtrans Snap (Checkout & Webhook SHA-512)",
      requiredForLaunch: true,
      configured: midtransSnapCheck.missingKeys.length === 0,
      ...midtransSnapCheck,
      modeLabel:
        midtransSnapCheck.missingKeys.length === 0
          ? midtransEnvironment === "production"
            ? "Midtrans Produksi"
            : "Midtrans Sandbox"
          : "Simulator invoice lokal",
    },
    {
      id: "midtransIris",
      label: "Midtrans Iris (Payout Otomatis Kreator)",
      requiredForLaunch: false,
      configured: midtransIrisCheck.missingKeys.length === 0,
      ...midtransIrisCheck,
      modeLabel:
        midtransIrisCheck.missingKeys.length === 0
          ? "Payout otomatis Iris aktif"
          : "Fallback transfer manual admin",
    },
    {
      id: "emailAndCron",
      label: "Resend Email & Cron Auto-Approve 7 Hari",
      requiredForLaunch: true,
      configured: emailAndCronCheck.missingKeys.length === 0,
      ...emailAndCronCheck,
      modeLabel:
        emailAndCronCheck.missingKeys.length === 0
          ? "Email & Cron aktif"
          : "Log notifikasi lokal",
    },
  ];

  const requiredSubsystems = subsystems.filter((s) => s.requiredForLaunch);
  const requiredReadyCount = requiredSubsystems.filter(
    (s) => s.configured
  ).length;
  const requiredTotalCount = requiredSubsystems.length;

  const overallMode: PlatformReadinessReport["overallMode"] =
    requiredReadyCount === requiredTotalCount
      ? "live_ready"
      : requiredReadyCount > 0 &&
          subsystems.some((s) => s.id !== "app" && s.configured)
        ? "partial_live"
        : "local_preview";

  return {
    overallMode,
    requiredReadyCount,
    requiredTotalCount,
    midtransEnvironment,
    subsystems,
  };
}
