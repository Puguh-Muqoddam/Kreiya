<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Kreiya Project Rules

1. **Brand & Bahasa**: Nama resmi platform adalah **Kreiya** (jangan gunakan nama lama `TARAKA` di kode, UI, maupun dokumen aktif). Bahasa UI utama: **Bahasa Indonesia**. Tiga pilar identitas: *Progressive • Equality • Traditional*.
2. **Larangan Aset AI (*Human-Made Integrity*)**: Dilarang membuat, menaruh, atau menghasilkan gambar via Generative AI (termasuk `image-generator` / Nano Banana) untuk karya seni, avatar kreator, atau portofolio. Gunakan monogram inisial, SVG *wireframe* proses, atau *placeholder* jujur sesuai [DESIGN.md](DESIGN.md) (generator gambar hanya boleh untuk diagram teknis internal).
3. **Sistem Desain & Aksesibilitas**: Patuhi token warna dan tipografi di [DESIGN.md](DESIGN.md) (tema *Lontar* & *Malam*, aksen *Soga* & *Tarum*, kontras WCAG AA, `MOTION 1`). Muat skill `antislop`, `antislop-ui`, dan `antislop-human` sebelum membangun atau mengubah UI.
4. **Arsitektur & Keamanan Transaksi**:
   - Letakkan logika bisnis di `src/lib/services/` (gunakan [implementation.md](implementation.md) dan [roadmapKreiya.md](roadmapKreiya.md) sebagai acuan).
   - Validasi seluruh input Server Action dan API route dengan **Zod**.
   - Saldo kreator dan status escrow wajib dihitung dari `ledger_entries` (*append-only*); jangan mutasi kolom saldo secara langsung.
   - Kunci slot komisi menggunakan `SELECT ... FOR UPDATE` dalam transaksi database.
   - Endpoint webhook pembayaran (Midtrans / Xendit) wajib memverifikasi *signature* dan bersifat idempoten.
   - Set header `X-Robots-Tag: noai, noimageai` untuk aset karya/portofolio, serta terapkan TTL 30 hari pada file bukti proses di bucket private R2 sesuai UU PDP No. 27 Tahun 2022.
5. **Verifikasi Wajib**: Jalankan `npm run typecheck` setiap selesai mengubah kode TypeScript, dan jalankan `npm run build` sebelum menutup setiap sprint.
