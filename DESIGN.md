# DESIGN.md: Kreiya Brand & Interface Direction

## 1. Brand Identity & Positioning

- **Brand Name**: **Kreiya**
- **Three Pillars**: **Progressive • Equality • Traditional**
  1. **Progressive**: Pro-human technology that verifies creative process metadata (`.PSD`, `.CLIP`, `.SAI`, `.PROCREATE` layers and timelapse) and automates legal licensing without allowing generative AI to replace human expression.
  2. **Equality**: Equal bargaining power between Indonesian independent/traditional artists and buyers (individuals, VTubers, UMKM, corporations) through milestone-based escrow (5% flat platform fee) and transparent copyright terms under UU Hak Cipta No. 28 Tahun 2014.
  3. **Traditional**: Rooted in Nusantara craftsmanship (*kriya* and manual brushwork), honoring the tangible process of human hands from rough sketch to final render.
- **Design Read**:
  > Reading this as: Human-made art commission marketplace and legal licensing studio for Indonesian illustrators, traditional artists, VTubers, and B2B UMKM clients, in an editorial print-studio and Nusantara craft ledger style, dial ENERGY 2 / RHYTHM 3 / MOTION 1.

## 2. Three Liveliness Dials

- **ENERGY: 2 (Balanced)**
  - Grounded like an art print house and legal notary ledger: structured, warm, tactile, and authoritative without chaotic gimmicks.
- **RHYTHM: 3 (Varied)**
  - Sections intentionally change composition according to content needs:
    1. **Hero**: Asymmetric two-column split (Left: manifest & action controls; Right: live interactive Proof-of-Process layer & milestone inspector).
    2. **Commission Slot Directory**: Filterable catalog with a `<search>` landmark, category/status filters, and variable-hierarchy slot rows/cards (including empty, loading, and error states).
    3. **Interactive Smart License & Escrow Calculator**: Split ledger layout (Left: step-by-step configuration controls using radio fieldsets; Right: live legal contract certificate preview with SHA-256 hash simulation and 5% fee breakdown).
    4. **Proof-of-Process & Escrow Milestone Workspace**: Horizontal-to-vertical timeline stepper with interactive layer inspection and watermark toggle.
    5. **Nusantara B2B & Cultural Hub**: Editorial specification table comparing B2C & B2B commissioning workflows based on Proposal PKM-K Lampiran 9 data.
- **MOTION: 1 (Hover & State Transitions Only)**
  - Zero endless loops, zero floating blobs, zero scroll-jacking. Motion is strictly functional (150ms-200ms state transitions on interactive controls and layer slider inspection) and disabled under `prefers-reduced-motion: reduce`.

## 3. Color System (WCAG AA Verified via `contrast-check.py`)

Supports both Light Mode (Lontar Studio Paper) and Dark Mode (Malam Drawing Board) via native CSS `color-scheme: light dark` and `<meta name="color-scheme">`.

| Token | Light Mode (Lontar Paper) | Dark Mode (Malam Studio) | Verified Contrast Ratio | One-Line Purpose (R-31) |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF6F0` | `#121316` | Base surface | Evokes warm cotton sketch paper in light mode and low-glare digital canvas in dark mode. |
| `--bg-surface` | `#F2ECE1` | `#1B1D22` | Elevated surface | Separates interactive cards, dialogs, and ledger panels from the main canvas without drop-shadow clutter. |
| `--bg-subtle` | `#E6DEC8` | `#252830` | Secondary well | Frames metadata blocks, code hashes, and inactive milestone tracks. |
| `--text-primary` | `#181614` | `#F4EFE6` | 16.76:1 (L) / 16.22:1 (D) | High-contrast studio ink for primary headlines, figures, and contract clauses. |
| `--text-secondary` | `#4A433B` | `#C4B9A8` | 9.04:1 (L) / 9.60:1 (D) | Readable supporting prose, labels, and regulatory citations. |
| `--border-strong` | `#665D52` | `#8E94A0` | 5.49:1+ on all surfaces | Meets 3:1+ WCAG 1.4.11 non-text contrast for all inputs, buttons, and ledger borders. |
| `--accent-soga` | `#9E2A2B` | `#E87A61` | 6.92:1 (L) / 6.54:1 (D) | Traditional Nusantara Soga terracotta pigment used exclusively at primary focal points. |
| `--core-tarum` | `#1B3B4B` | `#7CC6FE` | 11.00:1 (L) / 10.05:1 (D) | Deep Tarum indigo used for legal HKI contract stamps and Proof-of-Process verification seals. |
| `--state-verified` | `#1E5631` | `#7FE09B` | 7.35:1 (L) / 10.47:1 (D) | Indicates verified human-made status, locked escrow funds, and valid form fields. |
| `--state-error` | `#B02A2A` | `#FF8A8A` | 6.08:1 (L) / 8.19:1 (D) | Communicates form validation errors alongside explicit icon and text instructions. |

## 4. Typography & Identity Motif

- **Display & Editorial Headings (`--font-serif`)**: `Fraunces` / `Georgia` serif. Chosen because its calligraphic stroke modulation reflects human brushwork, printmaking, and legal notary documents (R-06, R-31).
- **UI & Structured Controls (`--font-sans`)**: `Plus Jakarta Sans` / system-ui sans-serif. Chosen for clear Indonesian legibility across dense form labels, price tables, and slot counters (R-06, R-31).
- **Cryptographic & File Metadata (`--font-mono`)**: `JetBrains Mono` / monospace. Used strictly for genuine technical data: `SHA-256` artwork hashes, `.PSD`/`.CLIP` layer byte counts, and invoice IDs, never for decorative headings (R-06, R-31).
- **Identity Motif**: **Notary Stamp & Double-Rule Ledger Frame** (`2px solid` outer border paired with a `1px dashed` inner verification seal and corner registration marks), inspired by traditional Indonesian craft certificates and print studio registration marks.

## 5. Honest Placeholders & Real Proposal Data (R-17, R-18, R-23, R-38)

- **Logo**: Rendered as typographic wordmark `KREIYA` with the registration mark `[LOGO]` badge to respect R-23.
- **Avatars & Artworks**: No AI-generated faces or fake stock photos. Creator slots use explicit initial monograms and interactive SVG layer-breakdown wireframes (`Layer 1: Sketsa Kasar`, `Layer 2: Lineart Ink`, `Layer 3: Warna Dasar & Soga Shading`) labeled `[CONTOH SIMULASI KATALOG - DATA PROTOTIPE]`.
- **Real Proposal Numbers**: All pricing, fee percentages (`5%` komisi platform), macroeconomic citations (`7,8%` kontribusi PDB Ekraf Kemenparekraf 2024; `>300` kelompok etnis), and target Closed Beta KPIs (`50` seniman terverifikasi, `50` transaksi sukses, `3` UMKM + `1` korporasi) come directly from `docs/proposal_kreiya_pkm-k.pdf`.
