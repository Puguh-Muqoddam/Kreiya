export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
      }}
    >
      <section
        style={{
          maxWidth: "36rem",
          width: "100%",
          padding: "2rem",
          borderRadius: "1rem",
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-strong)",
        }}
      >
        <h1
          style={{
            margin: "0 0 0.75rem",
            fontFamily: "var(--font-serif)",
            fontSize: "2rem",
            lineHeight: 1.2,
          }}
        >
          Kreiya
        </h1>
        <p style={{ margin: "0 0 1rem", color: "var(--text-secondary)" }}>
          Marketplace komisi seni buatan tangan manusia (100% Human-Made) dengan
          milestone escrow Midtrans dan kontrak lisensi UU Hak Cipta No. 28
          Tahun 2014.
        </p>
        <p
          style={{
            margin: 0,
            fontFamily: "var(--font-mono)",
            fontSize: "0.875rem",
            color: "var(--core-tarum)",
          }}
        >
          Status: Tahap 0 selesai. Siap masuk Minggu 1 (Setup Tailwind v4,
          Liquid Glass tokens, dan sistem desain).
        </p>
      </section>
    </main>
  );
}
