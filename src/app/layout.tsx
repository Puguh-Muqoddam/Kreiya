import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kreiya: Marketplace Komisi Seni Human-Made & Lisensi HKI Indonesia",
  description:
    "Platform komisi karya seni digital dan tradisional buatan tangan manusia (100% Human-Made) dengan Proof of Process, Milestone Escrow Midtrans, dan kontrak lisensi UU Hak Cipta No. 28/2014.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const foucPreventionScript = `
try {
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = localStorage.getItem("color-scheme") ?? "light dark";
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: foucPreventionScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
