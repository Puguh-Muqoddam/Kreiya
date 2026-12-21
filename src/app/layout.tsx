import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://kreiya.id";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Kreiya: Marketplace Komisi Seni Buatan Tangan Indonesia",
    template: "%s | Kreiya",
  },
  description:
    "Pesan ilustrasi, aset VTuber, dan karya seni 100% buatan tangan dari kreator terverifikasi Indonesia dengan escrow bertahap dan sertifikat lisensi resmi.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Kreiya",
    title: "Kreiya: Marketplace Komisi Seni Buatan Tangan Indonesia",
    description:
      "Pesan ilustrasi, aset VTuber, dan karya seni 100% buatan tangan dari kreator terverifikasi Indonesia dengan escrow bertahap dan sertifikat lisensi resmi.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const foucPreventionScript = `
try {
  var mode = localStorage.getItem("kreiya-theme");
  var valid = mode === "light" || mode === "dark" || mode === "system" ? mode : "system";
  document.documentElement.setAttribute("data-theme", valid);
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", valid === "system" ? "light dark" : valid);
  }
  if (localStorage.getItem("kreiya-reduced-transparency") === "true") {
    document.documentElement.setAttribute("data-reduced-transparency", "true");
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-theme="system"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: foucPreventionScript }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:border-2 focus:border-strong focus:bg-surface focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-ink"
        >
          Lewati ke konten utama
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
