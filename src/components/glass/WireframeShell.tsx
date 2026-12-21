import React from "react";
import Link from "next/link";
import { GlassBar } from "@/components/glass/GlassBar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export interface WireframeShellProps {
  activeRoute:
    | "explore"
    | "showcase"
    | "pro"
    | "b2b"
    | "kreator"
    | "brief"
    | "orders"
    | "studio"
    | "curator";
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const PUBLIC_NAV_ITEMS: {
  id: WireframeShellProps["activeRoute"] | "home";
  label: string;
  href: string;
}[] = [
  { id: "home", label: "Beranda", href: "/" },
  { id: "explore", label: "Eksplorasi", href: "/explore" },
  { id: "showcase", label: "Showcase", href: "/showcase" },
  { id: "b2b", label: "B2B", href: "/b2b" },
  { id: "pro", label: "Kreator Pro", href: "/pro" },
  { id: "studio", label: "Studio", href: "/studio" },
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
      {/* Floating Liquid Glass Navigation Bar */}
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <GlassBar
          as="nav"
          aria-label="Navigasi utama Kreiya"
          rounded="sheet"
          className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-4">
            <Link
              href="/"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-2 text-ink no-underline hover:bg-subtle/50"
            >
              <span
                aria-hidden="true"
                className="kreiya-glossy-soga inline-flex h-7 w-7 items-center justify-center rounded-lg font-serif text-sm font-bold text-soga-ink"
              >
                K
              </span>
              <span className="font-serif text-lg font-bold tracking-tight">
                Kreiya
              </span>
            </Link>

            <div className="flex max-w-full items-center gap-1 overflow-x-auto">
              {(activeRoute === "curator"
                ? [
                    ...PUBLIC_NAV_ITEMS,
                    { id: "curator" as const, label: "Kurator", href: "/curator" },
                  ]
                : PUBLIC_NAV_ITEMS
              ).map((item) => {
                const isActive = item.id === activeRoute;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      "inline-flex min-h-11 shrink-0 items-center rounded-control px-2.5 text-xs font-semibold whitespace-nowrap no-underline transition-colors sm:px-3 sm:text-sm",
                      isActive
                        ? "bg-subtle text-ink"
                        : "text-ink-muted hover:bg-subtle/60 hover:text-ink",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/ketentuan"
              className="hidden min-h-11 items-center rounded-control px-3 text-xs font-semibold text-ink-muted no-underline hover:bg-subtle/60 hover:text-ink md:inline-flex"
            >
              Ketentuan
            </Link>
            <ThemeToggle />
          </div>
        </GlassBar>
      </header>

      <main
        id="konten-utama"
        className="mx-auto max-w-7xl px-3 pt-8 pb-16 sm:px-6"
      >
        <div className="mb-7 border-b border-hairline pb-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="m-0 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {title}
            </h1>
            {badge ? (
              <span className="font-mono text-xs text-ink-muted">{badge}</span>
            ) : null}
          </div>
          <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {subtitle}
          </p>
        </div>

        {children}
      </main>
    </div>
  );
}
