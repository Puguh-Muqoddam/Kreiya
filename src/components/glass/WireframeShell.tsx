import React from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface WireframeShellProps {
  activeRoute: "explore" | "kreator" | "brief" | "orders" | "studio" | "curator";
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: WireframeShellProps["activeRoute"] | "home";
  label: string;
  href: string;
}[] = [
  { id: "home", label: "Beranda", href: "/" },
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "kreator", label: "Profil Kreator", href: "/kreator/arasati" },
  { id: "brief", label: "Form Brief", href: "/brief/k-01" },
  { id: "orders", label: "Workspace Order", href: "/orders/KRY-2026-001" },
  { id: "studio", label: "Studio", href: "/studio" },
  { id: "curator", label: "Kurator", href: "/curator" },
];

export function WireframeShell({
  activeRoute,
  badge,
  title,
  subtitle,
  children,
}: WireframeShellProps) {
  return (
    <div className="relative min-h-dvh overflow-x-clip text-ink">
      {/* Ambient Orbs for Liquid Glass Refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="kreiya-ambient-orb absolute -top-28 -left-24 h-[24rem] w-[24rem] rounded-full opacity-30 blur-[110px]"
          style={{ background: "var(--accent-soga)" }}
        />
        <div
          className="kreiya-ambient-orb absolute top-1/3 -right-24 h-[22rem] w-[22rem] rounded-full opacity-25 blur-[115px]"
          style={{ background: "var(--core-tarum)", animationDelay: "-7s" }}
        />
      </div>

      {/* Floating Liquid Glass Navigation Bar */}
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi wireframe 6 halaman inti"
          rounded="pill"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5"
        >
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-glass-bar px-2 text-ink no-underline hover:bg-subtle/50"
            >
              <span
                aria-hidden="true"
                className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-full font-serif text-sm font-bold text-soga-ink"
              >
                K
              </span>
              <span className="font-serif text-lg font-bold tracking-tight">
                Kreiya
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeRoute;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      "inline-flex min-h-10 items-center rounded-glass-bar px-3 text-xs font-semibold no-underline transition-colors sm:text-sm",
                      isActive
                        ? "kreiya-glossy-soga text-soga-ink"
                        : "text-ink hover:bg-subtle/70",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <ThemeToggle className="rounded-glass-bar" />
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto max-w-7xl px-3 pt-7 pb-16 sm:px-6"
      >
        <div className="mb-6">
          <span className="kreiya-glass-control mb-2 inline-flex items-center gap-1.5 rounded-glass-bar px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-tarum">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-soga"
            />
            {badge}
          </span>
          <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 mb-0 max-w-2xl text-sm text-ink-muted">
            {subtitle}
          </p>
        </div>

        {children}
      </main>
    </div>
  );
}
