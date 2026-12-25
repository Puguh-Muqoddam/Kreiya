<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Kreiya Project Rules

1. **Brand, Orientasi & Bahasa**: Nama resmi platform adalah **Kreiya** — marketplace komersial (*for-profit*) komisi seni *human-made* Indonesia (jangan gunakan nama lama `TARAKA` maupun framing akademik PKM-K di kode, UI, atau dokumen aktif). Bahasa UI utama: **Bahasa Indonesia**. Tiga pilar identitas: *Progressive • Equality • Traditional*. Acuan keputusan arsitektur: [docs/adr-001-tahap-0.md](docs/adr-001-tahap-0.md).
2. **Larangan Aset AI (*Human-Made Integrity*)**: Dilarang membuat, menaruh, atau menghasilkan gambar via Generative AI (termasuk `image-generator` / Nano Banana) untuk karya seni, avatar kreator, atau portofolio. Gunakan monogram inisial, SVG *wireframe* proses, atau *placeholder* jujur sesuai [DESIGN.md](DESIGN.md) (generator gambar hanya boleh untuk diagram teknis internal).
3. **Sistem Desain Liquid Glass Hangat + Kesederhanaan UI & Aksesibilitas**:
   - Patuhi [DESIGN.md](DESIGN.md): **Tailwind CSS v4 + Radix Primitives kustom** dengan Dual Theme (*Lontar* Warm Frost & *Malam* Umber Glass + toggle) dan palet hangat bernada lembut (*warm muted tones*, aksen *Soga* & *Tarum*).
   - Terapkan estetika **Frosted Liquid Glass berlapis** (`backdrop-filter`, *glossy 1px specular rim*, pencahayaan *ambient* hangat lembut, tanpa elemen *flat*, tanpa bayangan kasar, tanpa *watermark* pengganggu di thumbnail kartu, override pemilik R-37 atas R-10) dengan wajib menyediakan *fallback* solid pada `prefers-reduced-transparency: reduce` & `prefers-contrast: more`.
   - Jaga struktur isi halaman sesimpel dan seringkas **Commis.id** (fokus pada pencarian, kreator aktif, dan kartu komisi bersih tanpa dinding jargon teknis), dengan kontras WCAG AA (`>= 4.5:1` teks, `>= 3:1` non-teks) dan `MOTION 1`.
   - Muat skill `antislop`, `antislop-ui`, dan `antislop-human` sebelum membangun atau mengubah UI.
4. **Arsitektur Modular Monolith & Keamanan Finansial**:
   - Gunakan struktur Route Groups (`src/app/(marketing)`, `(auth)`, `(marketplace)`, `(studio)`, `(curator)`, `api/webhooks/midtrans`) dan `src/proxy.ts` (konvensi Next.js 16).
   - Letakkan seluruh logika bisnis di `src/lib/services/` dan validasi semua input Server Action serta API route dengan **Zod** di `src/lib/validators/`.
   - Payment gateway standar adalah **Midtrans** dengan model monetisasi **Hybrid Margin-First** (5% kreator + 3% min. Rp3.000 pembeli + MDR pass-through).
   - Saldo kreator, kewajiban escrow, dan omzet pajak wajib dihitung dari `ledger_entries` (*append-only*), memisahkan akun *pass-through* (`ESCROW_HOLD`, `CREATOR_RELEASE`, `REFUND`, `PG_MDR_PASSTHROUGH`, `PAYOUT`) dari akun *platform revenue* (`CREATOR_PLATFORM_FEE`, `BUYER_SERVICE_FEE`, `PRO_SUBSCRIPTION`, `B2B_MARGIN`); jangan mutasi kolom saldo secara langsung.
   - Kunci slot komisi menggunakan `SELECT ... FOR UPDATE` dalam transaksi database.
   - Endpoint webhook Midtrans (`/api/webhooks/midtrans`) wajib memverifikasi *SHA-512 signature* dan bersifat idempoten.
   - Set header `X-Robots-Tag: noai, noimageai` untuk aset karya/portofolio, serta terapkan TTL 30 hari pada file bukti proses di bucket private R2 sesuai UU PDP No. 27 Tahun 2022.
5. **Verifikasi Wajib**: Jalankan `npm run typecheck` setiap selesai mengubah kode TypeScript, dan jalankan `npm run build` sebelum menutup setiap sprint.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
