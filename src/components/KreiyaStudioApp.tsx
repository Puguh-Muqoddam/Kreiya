"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  COMMISSION_SLOTS,
  CategoryId,
  CommissionSlot,
  LICENSE_TIERS,
  LicenseTierId,
  PROPOSAL_UNIT_ECONOMICS,
  formatRupiah,
} from "@/data/kreiya-data";

type CatalogViewState = "READY" | "LOADING" | "EMPTY_SIM" | "ERROR_SIM";

/**
 * Generates an inline SVG Data URI for the Hero Proof-of-Process technical diagram.
 * Keeps the hero image as a real <img fetchpriority="high"> in the HTML with intrinsic dimensions (R-40).
 */
function buildHeroLayerSvgDataUri(activeLayerIndex: number, watermarked: boolean): string {
  const layerLabel =
    activeLayerIndex === 0
      ? "LAPISAN 1: SKETSA KONSTRUKSI (.CLIP - 1.420 GORESAN)"
      : activeLayerIndex === 1
      ? "LAPISAN 2: PENINTAAN MANUAL PEN-G (3.890 GORESAN)"
      : "LAPISAN 3: WARNA SOGA &amp; TEKSTUR LONTAR (2.640 GORESAN)";

  const sketchPaths = `
    <g stroke="#1B3B4B" stroke-width="2" stroke-dasharray="6 4" fill="none" opacity="${
      activeLayerIndex === 0 ? "1" : "0.35"
    }">
      <circle cx="320" cy="175" r="78" />
      <line x1="320" y1="80" x2="320" y2="340" />
      <line x1="220" y1="175" x2="420" y2="175" />
      <path d="M210 330 C235 265, 405 265, 430 330" />
      <rect x="170" y="95" width="300" height="245" rx="4" />
    </g>
  `;

  const inkPaths =
    activeLayerIndex >= 1
      ? `
    <g stroke="#181614" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M262 165 C262 122, 378 122, 378 165 C378 212, 348 242, 320 246 C292 242, 262 212, 262 165 Z" />
      <path d="M242 152 C255 102, 385 102, 398 152" stroke-width="4.5" />
      <path d="M286 172 Q300 164 310 172" />
      <path d="M330 172 Q340 164 354 172" />
      <path d="M306 210 Q320 218 334 210" />
      <path d="M218 332 C240 272, 280 262, 320 262 C360 262, 400 272, 422 332" stroke-width="4" />
      <path d="M265 278 L320 326 L375 278" stroke-width="3" />
    </g>
  `
      : "";

  const colorFills =
    activeLayerIndex >= 2
      ? `
    <g opacity="0.88">
      <path d="M218 332 C240 272, 280 262, 320 262 C360 262, 400 272, 422 332 Z" fill="#9E2A2B" />
      <path d="M265 278 L320 326 L375 278 Z" fill="#1B3B4B" />
      <circle cx="320" cy="175" r="56" fill="#E6DEC8" opacity="0.65" />
      <circle cx="245" cy="145" r="14" fill="#9E2A2B" />
      <circle cx="395" cy="145" r="14" fill="#9E2A2B" />
    </g>
  `
      : "";

  const watermarkOverlay = watermarked
    ? `
    <g opacity="0.28">
      <line x1="60" y1="360" x2="580" y2="60" stroke="#9E2A2B" stroke-width="2" stroke-dasharray="8 6" />
      <rect x="135" y="185" width="370" height="44" fill="#FAF6F0" stroke="#9E2A2B" stroke-width="2" rx="3" />
      <text x="320" y="213" text-anchor="middle" font-family="monospace" font-size="14" font-weight="bold" fill="#9E2A2B">
        PRATINJAU MILESTONE ESCROW KREIYA
      </text>
    </g>
  `
    : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" width="640" height="420">
    <rect width="640" height="420" fill="#FAF6F0" stroke="#665D52" stroke-width="4" />
    <rect x="14" y="14" width="612" height="392" fill="#F2ECE1" stroke="#665D52" stroke-width="1.5" stroke-dasharray="6 4" />
    <rect x="30" y="28" width="580" height="38" fill="#1B3B4B" rx="3" />
    <text x="46" y="52" font-family="monospace" font-size="13" font-weight="bold" fill="#FFFFFF">${layerLabel}</text>
    ${colorFills}
    ${sketchPaths}
    ${inkPaths}
    ${watermarkOverlay}
    <rect x="30" y="346" width="580" height="44" fill="#FAF6F0" stroke="#665D52" stroke-width="1.5" rx="3" />
    <text x="46" y="366" font-family="monospace" font-size="11" font-weight="bold" fill="#181614">
      STATUS VERIFIKASI: 100% HUMAN-MADE (UU HAK CIPTA NO. 28/2014)
    </text>
    <text x="46" y="382" font-family="monospace" font-size="11" fill="#4A433B">
      SHA-256: 8f4b2e9c1d7a6053f9a8c4e1b2d3f09876543210abcdef1234567890fedcba01
    </text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Generates deterministic simulated SHA-256 hex digest for the Smart License Certificate preview.
 */
function computeDeterministicHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${part1}${part2}9e2a2b1b3b4b7fe09b2026c5a1d8f3e4b2c1a09876543210fedcba98`.slice(0, 64);
}

export default function KreiyaStudioApp() {
  // Navigation & Theme state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [renderedScheme, setRenderedScheme] = useState<"light" | "dark">("light");
  const [hasMounted, setHasMounted] = useState(false);

  // Hero Proof-of-Process interactive controls
  const [heroLayerIndex, setHeroLayerIndex] = useState<number>(2);
  const [heroWatermark, setHeroWatermark] = useState<boolean>(true);

  // Catalog filter & UI states (R-27: Empty, Loading, Error, Ready)
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | CategoryId>("ALL");
  const [onlyOpenSlots, setOnlyOpenSlots] = useState(false);
  const [catalogViewState, setCatalogViewState] = useState<CatalogViewState>("READY");

  // Proof-of-Process & Escrow Milestone Workspace state
  const [inspectedSlotId, setInspectedSlotId] = useState<string>(COMMISSION_SLOTS[0].id);
  const [activeMilestoneStep, setActiveMilestoneStep] = useState<1 | 2 | 3>(1);
  const [workspaceWatermark, setWorkspaceWatermark] = useState<boolean>(true);

  // Smart License Calculator state
  const [calcServiceCategory, setCalcServiceCategory] = useState<CategoryId>("half-body");
  const [calcLicenseTierId, setCalcLicenseTierId] = useState<LicenseTierId>("COMMERCIAL_STD");
  const [calcClientName, setCalcClientName] = useState<string>("UMKM Kopi Klasik Nusantara");
  const [calcPaymentChannel, setCalcPaymentChannel] = useState<"QRIS" | "VA_BANK" | "EWALLET">("QRIS");

  // Native <dialog> refs (dialog & light-dismiss-a-dialog guides)
  const orderDialogRef = useRef<HTMLDialogElement | null>(null);
  const verifyDialogRef = useRef<HTMLDialogElement | null>(null);
  const announcerRef = useRef<HTMLDivElement | null>(null);

  // Order Modal Form state
  const [bookingSlot, setBookingSlot] = useState<CommissionSlot>(COMMISSION_SLOTS[0]);
  const [bookingLicenseId, setBookingLicenseId] = useState<LicenseTierId>("PERSONAL");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [projectBrief, setProjectBrief] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"QRIS" | "VA_BANK" | "EWALLET">("QRIS");
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [submittedOrderReceipt, setSubmittedOrderReceipt] = useState<{
    invoiceNumber: string;
    slotTitle: string;
    studioName: string;
    licenseName: string;
    totalRp: number;
    kreiyaFeeRp: number;
    artistNetRp: number;
    paymentChannel: string;
    sha256Preview: string;
  } | null>(null);

  // Artist Verification Modal Form state
  const [artistHandle, setArtistHandle] = useState("");
  const [artistEmail, setArtistEmail] = useState("");
  const [artistSpecialty, setArtistSpecialty] = useState("Ilustrasi Karakter & Wastra Nusantara");
  const [artistSourceFormat, setArtistSourceFormat] = useState<".PSD" | ".CLIP" | ".PROCREATE" | ".SAI">(".CLIP");
  const [artistLayerCount, setArtistLayerCount] = useState("24");
  const [isSubmittingVerify, setIsSubmittingVerify] = useState(false);
  const [submittedVerifyReceipt, setSubmittedVerifyReceipt] = useState<{
    queueId: string;
    handle: string;
    sourceFormat: string;
    retentionNotice: string;
  } | null>(null);

  // Initialize theme sync (dark-mode & dark-mode-toggle guides)
  useEffect(() => {
    setHasMounted(true);

    const resolveCurrentScheme = (): "light" | "dark" => {
      try {
        const stored = localStorage.getItem("color-scheme");
        if (stored === "light" || stored === "dark") return stored;
      } catch {}
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    };

    setRenderedScheme(resolveCurrentScheme());

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      setRenderedScheme(resolveCurrentScheme());
    };
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "color-scheme" || e.key === null) {
        const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;
        if (meta) {
          meta.content = e.newValue ?? "light dark";
        }
        setRenderedScheme(resolveCurrentScheme());
      }
    };

    mql.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      mql.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Setup light-dismiss fallback & returnValue reset for native <dialog closedby="any">
  useEffect(() => {
    const dialogs = [orderDialogRef.current, verifyDialogRef.current].filter(
      (d): d is HTMLDialogElement => d !== null
    );

    const cleanups: Array<() => void> = [];

    for (const dialog of dialogs) {
      const handleClose = () => {
        dialog.returnValue = "";
      };
      dialog.addEventListener("close", handleClose);
      cleanups.push(() => dialog.removeEventListener("close", handleClose));

      // Fallback for browsers without native closedby="any" support (light-dismiss-a-dialog guide)
      if (!("closedBy" in HTMLDialogElement.prototype)) {
        const handleClick = (event: MouseEvent) => {
          if (event.target !== dialog) return;
          const rect = dialog.getBoundingClientRect();
          const isDialogContent =
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width;
          if (isDialogContent) return;
          dialog.close();
        };
        dialog.addEventListener("click", handleClick);
        cleanups.push(() => dialog.removeEventListener("click", handleClick));
      }
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  // Synchronize aria-invalid and dynamic aria-describedby with :user-invalid (validate-input-after-interaction guide)
  useEffect(() => {
    const dirtyState = new WeakMap<Element, { hasInteracted: boolean; hasBlurred: boolean }>();
    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();
    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    let announcedField: Element | null = null;

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const announceError = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const errorEl = document.getElementById(errorId);
      if (!errorEl || !announcerRef.current) return;
      const labelText = el.labels?.[0]?.textContent?.trim() || "";
      const message = errorEl.textContent?.replace(/\s+/g, " ").trim() || "";
      if (announceTimer) clearTimeout(announceTimer);
      announcerRef.current.textContent = "";
      announcedField = el;
      announceTimer = setTimeout(() => {
        if (announcerRef.current) {
          announcerRef.current.textContent = labelText ? `${labelText}: ${message}` : message;
        }
      }, 500);
    };

    const syncFieldState = (target: EventTarget | null, announce = false) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("input, select, textarea")) return;
      const input = target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

      const supportsUserInvalid =
        typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("selector(:user-invalid)");

      let isInvalid = false;
      if (supportsUserInvalid) {
        isInvalid = input.matches(":user-invalid");
      } else {
        const state = dirtyState.get(input);
        if (state?.hasInteracted && state?.hasBlurred) {
          isInvalid = !input.validity.valid;
          input.classList.toggle("user-invalid-fallback", isInvalid);
          input.classList.toggle("user-valid-fallback", !isInvalid);
        }
      }

      if (isInvalid) {
        if (announce && !announced.has(input)) {
          announceError(input);
          announced.add(input);
        }
        input.setAttribute("aria-invalid", "true");
        linkError(input, true);
        flagged.add(input);
      } else if (flagged.has(input) || input.getAttribute("aria-invalid") !== "true") {
        input.setAttribute("aria-invalid", "false");
        linkError(input, false);
        flagged.delete(input);
        announced.delete(input);
        if (announcedField === input && announcerRef.current) {
          if (announceTimer) clearTimeout(announceTimer);
          announcerRef.current.textContent = "";
        }
      }
    };

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.hasAttribute("aria-invalid")) {
        el.setAttribute("aria-invalid", "false");
      }
    });

    const onBlur = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.matches("input, select, textarea")) {
        const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(e.target, state);
        syncFieldState(e.target, true);
      }
    };

    const onInput = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.matches("input, select, textarea")) {
        const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(e.target, state);
        syncFieldState(e.target, false);
      }
    };

    const onInvalid = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.matches("input, select, textarea")) {
        dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
        announced.add(e.target);
        syncFieldState(e.target, false);
      }
    };

    document.addEventListener("blur", onBlur, true);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onBlur, true);
    document.addEventListener("invalid", onInvalid, true);

    return () => {
      document.removeEventListener("blur", onBlur, true);
      document.removeEventListener("input", onInput);
      document.removeEventListener("change", onBlur, true);
      document.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  // Close mobile menu on Escape key (R-32)
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  // Two-state theme toggle handler (dark-mode-toggle guide)
  const handleToggleColorScheme = () => {
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const systemScheme: "light" | "dark" = systemPrefersDark ? "dark" : "light";
    const targetScheme: "light" | "dark" = renderedScheme === "dark" ? "light" : "dark";
    const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;

    try {
      if (targetScheme === systemScheme) {
        // User is undoing override back to system preference
        localStorage.removeItem("color-scheme");
        if (meta) meta.content = "light dark";
      } else {
        localStorage.setItem("color-scheme", targetScheme);
        if (meta) meta.content = targetScheme;
      }
    } catch {
      if (meta) meta.content = targetScheme;
    }

    setRenderedScheme(targetScheme);
  };

  // Filtered slots
  const filteredSlots = useMemo(() => {
    if (catalogViewState === "EMPTY_SIM") return [];
    return COMMISSION_SLOTS.filter((slot) => {
      if (selectedCategory !== "ALL" && slot.category !== selectedCategory) return false;
      if (onlyOpenSlots && slot.status !== "OPEN") return false;
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const matchTitle = slot.title.toLowerCase().includes(q);
        const matchSpec = slot.specialty.toLowerCase().includes(q);
        const matchRegion = slot.region.toLowerCase().includes(q);
        const matchCode = slot.code.toLowerCase().includes(q);
        return matchTitle || matchSpec || matchRegion || matchCode;
      }
      return true;
    });
  }, [searchQuery, selectedCategory, onlyOpenSlots, catalogViewState]);

  const inspectedSlot = useMemo(
    () => COMMISSION_SLOTS.find((s) => s.id === inspectedSlotId) || COMMISSION_SLOTS[0],
    [inspectedSlotId]
  );

  // Smart License Calculator computations
  const selectedUnitSpec = useMemo(
    () => PROPOSAL_UNIT_ECONOMICS.find((u) => u.category === calcServiceCategory) || PROPOSAL_UNIT_ECONOMICS[1],
    [calcServiceCategory]
  );

  const selectedLicenseSpec = useMemo(
    () => LICENSE_TIERS.find((l) => l.id === calcLicenseTierId) || LICENSE_TIERS[1],
    [calcLicenseTierId]
  );

  const calcSubtotalRp = selectedUnitSpec.priceRp + selectedLicenseSpec.additionalFeeRp;
  const calcKreiyaFeeRp = Math.round(calcSubtotalRp * 0.05);
  const calcArtistNetRp = calcSubtotalRp - calcKreiyaFeeRp;
  const calcContractHash = useMemo(
    () =>
      computeDeterministicHash(
        `${calcClientName}|${selectedUnitSpec.item}|${selectedLicenseSpec.id}|${calcSubtotalRp}`
      ),
    [calcClientName, selectedUnitSpec.item, selectedLicenseSpec.id, calcSubtotalRp]
  );

  // Booking Modal price computation
  const bookingLicenseSpec = useMemo(
    () => LICENSE_TIERS.find((l) => l.id === bookingLicenseId) || LICENSE_TIERS[0],
    [bookingLicenseId]
  );
  const bookingTotalRp = bookingSlot.basePriceRp + bookingLicenseSpec.additionalFeeRp;
  const bookingKreiyaFeeRp = Math.round(bookingTotalRp * 0.05);
  const bookingArtistNetRp = bookingTotalRp - bookingKreiyaFeeRp;

  const openOrderModalForSlot = (slot: CommissionSlot, presetLicense?: LicenseTierId) => {
    setBookingSlot(slot);
    if (presetLicense) {
      setBookingLicenseId(presetLicense);
    }
    setSubmittedOrderReceipt(null);
    setIsSubmittingOrder(false);
    orderDialogRef.current?.showModal();
  };

  const openVerifyModal = () => {
    setSubmittedVerifyReceipt(null);
    setIsSubmittingVerify(false);
    verifyDialogRef.current?.showModal();
  };

  const handleDownloadLicenseDraft = () => {
    const content = [
      "====================================================================",
      "DRAF SERTIFIKAT LISENSI HAK KEKAYAAN INTELEKTUAL (HKI) KREIYA",
      "Berdasarkan UU Hak Cipta No. 28 Tahun 2014 & UU PDP No. 27 Tahun 2022",
      "====================================================================",
      `Entitas Pemegang Lisensi : ${calcClientName.trim() || "[Nama Klien Belum Diisi]"}`,
      `Kategori Layanan Komisi  : ${selectedUnitSpec.item}`,
      `Tingkat Lisensi          : ${selectedLicenseSpec.name}`,
      `Dasar Hukum              : ${selectedLicenseSpec.legalBasis}`,
      "--------------------------------------------------------------------",
      "RINCIAN DANA ESCROW (KOMISI FLAT 5%):",
      `- Harga Dasar Karya      : ${formatRupiah(selectedUnitSpec.priceRp)}`,
      `- Biaya Lisensi HKI      : ${formatRupiah(selectedLicenseSpec.additionalFeeRp)}`,
      `- Total Dana di Escrow   : ${formatRupiah(calcSubtotalRp)}`,
      `- Komisi Platform (5%)   : ${formatRupiah(calcKreiyaFeeRp)}`,
      `- Hak Bersih Seniman(95%): ${formatRupiah(calcArtistNetRp)}`,
      `Kanal Pembayaran Escrow  : ${calcPaymentChannel}`,
      "--------------------------------------------------------------------",
      "CAKUPAN HAK EKONOMI YANG DIBERIKAN:",
      ...selectedLicenseSpec.rightsGranted.map((r, i) => `${i + 1}. ${r}`),
      "",
      "BATASAN & PROTEKSI ANTI-AI:",
      ...selectedLicenseSpec.restrictions.map((r, i) => `${i + 1}. ${r}`),
      "",
      `KETENTUAN ROYALTI: ${selectedLicenseSpec.royaltyTerms}`,
      `HASH VERIFIKASI SHA-256: ${calcContractHash}`,
      "====================================================================",
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Kontrak-Lisensi-Kreiya-${selectedLicenseSpec.id.toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleOrderSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(":invalid") as HTMLElement | null;
      firstInvalid?.focus();
      return;
    }

    setIsSubmittingOrder(true);
    const hash = computeDeterministicHash(`${buyerName}|${buyerEmail}|${bookingSlot.id}|${bookingLicenseId}`);
    const invoiceNum = `INV/KRY/2026/${bookingSlot.code.slice(-2)}/${hash.slice(0, 6).toUpperCase()}`;

    setTimeout(() => {
      setSubmittedOrderReceipt({
        invoiceNumber: invoiceNum,
        slotTitle: bookingSlot.title,
        studioName: bookingSlot.studioPlaceholder,
        licenseName: bookingLicenseSpec.name,
        totalRp: bookingTotalRp,
        kreiyaFeeRp: bookingKreiyaFeeRp,
        artistNetRp: bookingArtistNetRp,
        paymentChannel: paymentMethod,
        sha256Preview: hash,
      });
      setIsSubmittingOrder(false);
    }, 250);
  };

  const handleVerifySubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(":invalid") as HTMLElement | null;
      firstInvalid?.focus();
      return;
    }

    setIsSubmittingVerify(true);
    const hash = computeDeterministicHash(`${artistHandle}|${artistEmail}|${artistSourceFormat}`);

    setTimeout(() => {
      setSubmittedVerifyReceipt({
        queueId: `KRY-BADGE-${hash.slice(0, 8).toUpperCase()}`,
        handle: artistHandle,
        sourceFormat: `${artistSourceFormat} (${artistLayerCount} layer terdeklarasi)`,
        retentionNotice:
          "Sesuai UU PDP No. 27 Tahun 2022, file mentah ber-layer Anda dienkripsi di brankas privat dan dijadwalkan terhapus otomatis 14 hari setelah kurator menerbitkan Human-Made Badge.",
      });
      setIsSubmittingVerify(false);
    }, 250);
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("ALL");
    setOnlyOpenSlots(false);
    setCatalogViewState("READY");
  };

  const triggerSimulatedLoading = () => {
    setCatalogViewState("LOADING");
    setTimeout(() => {
      setCatalogViewState("READY");
    }, 900);
  };

  return (
    <>
      <a href="#konten-utama" className="skip-link">
        Lewati ke konten utama
      </a>

      {/* Polite live region for form error & state announcements (validate-input-after-interaction guide) */}
      <div ref={announcerRef} aria-live="polite" className="visually-hidden" />

      {/* ================= HEADER & NAVIGATION (R-24, R-39) ================= */}
      <header className="site-header">
        <div className="container header-bar">
          <a href="#beranda" className="brand-link">
            <span className="brand-mark-placeholder" aria-label="Placeholder Logo Kreiya">
              [LOGO]
            </span>
            <span className="brand-wordmark">KREIYA</span>
          </a>

          <nav aria-label="Navigasi utama Kreiya" className="desktop-nav">
            <a href="#katalog-slot" className="nav-link">
              Katalog Slot
            </a>
            <a href="#inspeksi-proses" className="nav-link">
              Inspeksi Proof of Process
            </a>
            <a href="#kalkulator-lisensi" className="nav-link">
              Kalkulator Lisensi HKI
            </a>
            <a href="#matriks-b2b" className="nav-link">
              Data Ekonomi & B2B
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn"
              onClick={handleToggleColorScheme}
              aria-label={
                hasMounted && renderedScheme === "dark"
                  ? "Beralih ke tema terang (Kertas Lontar)"
                  : "Beralih ke tema gelap (Kanvas Malam)"
              }
            >
              <span>{hasMounted && renderedScheme === "dark" ? "Tema: Malam" : "Tema: Lontar"}</span>
            </button>

            <button
              type="button"
              className="btn btn-tarum header-badge-cta"
              onClick={openVerifyModal}
            >
              Daftar Human-Made Badge
            </button>

            <button
              type="button"
              className="btn mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="panel-navigasi-mobile"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? "Tutup Menu" : "Menu"}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="panel-navigasi-mobile"
            aria-label="Navigasi seluler Kreiya"
            className="mobile-menu-panel"
          >
            <ul className="mobile-nav-list">
              <li>
                <a
                  href="#katalog-slot"
                  className="nav-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Katalog Slot Komisi
                </a>
              </li>
              <li>
                <a
                  href="#inspeksi-proses"
                  className="nav-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Inspeksi Proof of Process & Milestone
                </a>
              </li>
              <li>
                <a
                  href="#kalkulator-lisensi"
                  className="nav-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Kalkulator Lisensi HKI (UU No. 28/2014)
                </a>
              </li>
              <li>
                <a
                  href="#matriks-b2b"
                  className="nav-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Data Unit Economics & B2B
                </a>
              </li>
              <li>
                <button
                  type="button"
                  className="btn btn-tarum"
                  style={{ width: "100%" }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openVerifyModal();
                  }}
                >
                  Daftar Human-Made Badge
                </button>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <main id="konten-utama">
        {/* ================= SECTION 1: HERO (RHYTHM 3: Asymmetric Split) ================= */}
        <section id="beranda" className="section-hero">
          <div className="container hero-grid">
            <div>
              <h1 className="hero-title">
                Komisi karya seni buatan tangan manusia, dilindungi kontrak lisensi HKI dan rekening escrow bertahap.
              </h1>
              <p className="section-lead">
                Industri kreatif menyumbang 7,8% terhadap PDB nasional (Kemenparekraf, 2024) dengan warisan visual dari
                lebih dari 300 kelompok etnis. Kreiya mempertemukan ilustrator digital dan perupa tradisional Indonesia
                dengan pembeli secara setara: setiap karya diverifikasi lewat inspeksi layer mentah (
                <code className="mono-code">.PSD</code>, <code className="mono-code">.CLIP</code>,{" "}
                <code className="mono-code">.PROCREATE</code>), dana dijamin di rekening bersama dengan komisi flat 5%,
                dan hak pakai tercatat sah sesuai UU Hak Cipta No. 28 Tahun 2014.
              </p>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                  marginBlockEnd: "2rem",
                }}
              >
                <a href="#katalog-slot" className="btn btn-primary">
                  Pilih Slot Komisi & Ajukan Brief
                </a>
                <a href="#kalkulator-lisensi" className="btn">
                  Hitung Biaya Lisensi & Escrow
                </a>
              </div>

              {/* Verified Source Facts from Proposal PKM-K (R-17, C-5) */}
              <div className="ledger-frame" style={{ padding: "1rem 1.25rem" }}>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: "var(--text-secondary)",
                    marginBlockEnd: "0.65rem",
                  }}
                >
                  PARAMETER EKOSISTEM (SUMBER: DOKUMEN PROPOSAL PKM-K KREIYA)
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                    gap: "1rem",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--accent-soga)" }}>
                      5% Flat
                    </div>
                    <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                      Komisi platform per transaksi; 95% diteruskan langsung ke dompet seniman.
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--core-tarum)" }}>
                      3 Tahap Escrow
                    </div>
                    <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                      Sketsa kasar ber-watermark, lineart, hingga serah terima final dan bukti proses.
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "1.25rem", color: "var(--state-verified)" }}>
                      Target Beta: 50 Kreator
                    </div>
                    <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                      Target uji coba tertutup (Closed Beta) bersama 50 seniman prioritas dan 3 mitra UMKM.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Proof-of-Process Layer Preview */}
            <div className="ledger-frame">
              <div className="ledger-seal-inner">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBlockEnd: "0.75rem",
                  }}
                >
                  <span className="status-stamp status-stamp-verified">
                    SIMULASI PROOF OF PROCESS [DATA PROTOTIPE]
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                    Format: .CLIP (3 Lapisan Utama)
                  </span>
                </div>

                {/* R-40: Hero image in HTML with intrinsic width/height and fetchPriority="high", never lazy */}
                <img
                  src={buildHeroLayerSvgDataUri(heroLayerIndex, heroWatermark)}
                  alt="Diagram inspeksi tiga lapisan karya seni Kreiya: Sketsa konstruksi, penintaan manual, dan pewarnaan soga beserta perlindungan watermark escrow"
                  width={640}
                  height={420}
                  fetchPriority="high"
                  style={{
                    width: "100%",
                    height: "auto",
                    aspectRatio: "640 / 420",
                    display: "block",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border-strong)",
                    marginBlockEnd: "1rem",
                  }}
                />

                <div
                  role="group"
                  aria-label="Pilih lapisan file kerja untuk diinspeksi"
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                    gap: "0.5rem",
                    marginBlockEnd: "0.75rem",
                  }}
                >
                  <button
                    type="button"
                    className={heroLayerIndex === 0 ? "btn btn-primary" : "btn"}
                    aria-pressed={heroLayerIndex === 0}
                    onClick={() => setHeroLayerIndex(0)}
                  >
                    1. Sketsa Kasar
                  </button>
                  <button
                    type="button"
                    className={heroLayerIndex === 1 ? "btn btn-primary" : "btn"}
                    aria-pressed={heroLayerIndex === 1}
                    onClick={() => setHeroLayerIndex(1)}
                  >
                    2. Lineart Pena
                  </button>
                  <button
                    type="button"
                    className={heroLayerIndex === 2 ? "btn btn-primary" : "btn"}
                    aria-pressed={heroLayerIndex === 2}
                    onClick={() => setHeroLayerIndex(2)}
                  >
                    3. Render Soga
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    paddingBlockStart: "0.5rem",
                    borderBlockStart: "1px solid var(--border-strong)",
                  }}
                >
                  <label
                    htmlFor="toggle-hero-watermark"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontWeight: 600,
                      fontSize: "0.9rem",
                      minHeight: "44px",
                    }}
                  >
                    <input
                      id="toggle-hero-watermark"
                      type="checkbox"
                      checked={heroWatermark}
                      onChange={(e) => setHeroWatermark(e.target.checked)}
                      style={{ width: "1.2rem", height: "1.2rem" }}
                    />
                    <span>Tampilkan pelindung watermark pratinjau escrow</span>
                  </label>
                  <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    Melindungi karya sebelum pelunasan tahap akhir.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 2: COMMISSION SLOT DIRECTORY (#katalog-slot) ================= */}
        <section id="katalog-slot" className="section-catalog">
          <div className="container">
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: "1rem",
                marginBlockEnd: "1.5rem",
              }}
            >
              <div>
                <h2 className="section-title">Katalog Slot Komisi Terverifikasi</h2>
                <p className="section-lead" style={{ marginBlockEnd: 0 }}>
                  Seluruh tarif dasar dan komisi 5% di bawah ini mengacu langsung pada perhitungan Lampiran 9 Proposal
                  PKM-K Kreiya. Identitas studio menggunakan penanda jujur{" "}
                  <code className="mono-code">[SIMULASI PROTOTIPE]</code> untuk pengujian alur transaksi.
                </p>
              </div>

              {/* R-27 UI State Inspector Switcher */}
              <div
                role="group"
                aria-label="Simulasi kondisi tampilan data katalog (R-27)"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                  backgroundColor: "var(--bg-surface)",
                  padding: "0.5rem",
                  border: "2px solid var(--border-strong)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                <button
                  type="button"
                  className={catalogViewState === "READY" ? "btn btn-tarum" : "btn"}
                  onClick={() => setCatalogViewState("READY")}
                >
                  Data Aktif ({COMMISSION_SLOTS.length})
                </button>
                <button
                  type="button"
                  className={catalogViewState === "LOADING" ? "btn btn-tarum" : "btn"}
                  onClick={triggerSimulatedLoading}
                >
                  Uji Status Memuat
                </button>
                <button
                  type="button"
                  className={catalogViewState === "EMPTY_SIM" ? "btn btn-tarum" : "btn"}
                  onClick={() => setCatalogViewState("EMPTY_SIM")}
                >
                  Uji Status Kosong
                </button>
                <button
                  type="button"
                  className={catalogViewState === "ERROR_SIM" ? "btn btn-tarum" : "btn"}
                  onClick={() => setCatalogViewState("ERROR_SIM")}
                >
                  Uji Status Gangguan
                </button>
              </div>
            </div>

            {/* Semantic <search> Landmark (forms guide Section 1) */}
            <search aria-label="Filter katalog komisi dan layanan" style={{ marginBlockEnd: "2rem" }}>
              <form
                action="#katalog-slot"
                method="GET"
                onSubmit={(e) => {
                  e.preventDefault();
                  setCatalogViewState("READY");
                }}
                className="ledger-frame"
                style={{ padding: "clamp(1rem, 2.5vw, 1.5rem)" }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "1.25rem",
                    alignItems: "start",
                  }}
                >
                  <div className="form-field" style={{ marginBlockEnd: 0 }}>
                    <label htmlFor="cari-komisi" className="field-label">
                      Cari spesialisasi, daerah, atau kode slot
                    </label>
                    <span id="cari-komisi-hint" className="field-hint">
                      Contoh: Batik Soga, VTuber, Surabaya, atau KRY-SLT-01
                    </span>
                    <input
                      type="search"
                      id="cari-komisi"
                      name="q"
                      className="form-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-describedby="cari-komisi-hint"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="search"
                      placeholder="Ketik kata kunci pencarian..."
                    />
                  </div>

                  {/* Radio button group for 5 mutually exclusive options (forms guide Selection Control Matrix) */}
                  <fieldset className="fieldset-box" style={{ marginBlockEnd: 0 }}>
                    <legend className="fieldset-legend">Filter Kategori & Harga Acuan</legend>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.75rem",
                      }}
                    >
                      {[
                        { value: "ALL", label: "Semua Kategori" },
                        { value: "bust-up", label: "Potret / Bust-up (Rp150rb)" },
                        { value: "half-body", label: "Half-body (Rp350rb)" },
                        { value: "full-body", label: "Full-body + BG (Rp600rb)" },
                        { value: "emote-pack", label: "Emote Pack (Rp400rb)" },
                      ].map((opt) => (
                        <label
                          key={opt.value}
                          htmlFor={`kat-${opt.value}`}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.45rem",
                            minHeight: "44px",
                            padding: "0.35rem 0.65rem",
                            border: "2px solid var(--border-strong)",
                            borderRadius: "var(--radius-xs)",
                            backgroundColor:
                              selectedCategory === opt.value ? "var(--bg-subtle)" : "var(--bg-canvas)",
                            fontWeight: selectedCategory === opt.value ? 700 : 500,
                          }}
                        >
                          <input
                            type="radio"
                            id={`kat-${opt.value}`}
                            name="kategori"
                            value={opt.value}
                            checked={selectedCategory === opt.value}
                            onChange={() => {
                              setSelectedCategory(opt.value as "ALL" | CategoryId);
                              if (catalogViewState === "EMPTY_SIM") setCatalogViewState("READY");
                            }}
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                    marginBlockStart: "1rem",
                    paddingBlockStart: "1rem",
                    borderBlockStart: "1px solid var(--border-strong)",
                  }}
                >
                  <label
                    htmlFor="filter-open-only"
                    className="checkbox-option"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontWeight: 600,
                      minHeight: "44px",
                    }}
                  >
                    <input
                      type="checkbox"
                      id="filter-open-only"
                      name="open_only"
                      checked={onlyOpenSlots}
                      onChange={(e) => setOnlyOpenSlots(e.target.checked)}
                    />
                    <span>Hanya tampilkan studio dengan kuota slot terbuka (Open Slot)</span>
                  </label>

                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button type="button" className="btn" onClick={handleResetFilters}>
                      Reset Filter
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Terapkan Filter ({filteredSlots.length} Slot)
                    </button>
                  </div>
                </div>
              </form>
            </search>

            {/* R-27 State 1: LOADING STATE */}
            {catalogViewState === "LOADING" && (
              <div
                role="status"
                aria-live="polite"
                className="ledger-frame"
                style={{ padding: "2.5rem", textAlign: "center" }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    marginBlockEnd: "0.5rem",
                  }}
                >
                  Memuat daftar slot komisi dan memverifikasi sertifikat Proof of Process...
                </div>
                <p style={{ color: "var(--text-secondary)", marginBlockEnd: "1.25rem" }}>
                  Sistem sedang menyinkronkan kuota slot dari buku besar escrow Kreiya.
                </p>
                <button type="button" className="btn" onClick={() => setCatalogViewState("READY")}>
                  Tampilkan Data Sekarang
                </button>
              </div>
            )}

            {/* R-27 State 2: ERROR STATE */}
            {catalogViewState === "ERROR_SIM" && (
              <div
                role="alert"
                className="ledger-frame"
                style={{
                  padding: "2rem",
                  borderColor: "var(--state-error)",
                  backgroundColor: "var(--state-error-bg)",
                }}
              >
                <h3 style={{ marginBlock: "0 0.5rem", color: "var(--state-error)" }}>
                  Gagal memuat sinkronisasi node verifikasi Proof of Process
                </h3>
                <p style={{ marginBlock: "0 1.25rem", color: "var(--text-primary)" }}>
                  Penyebab: Simulasi terputusnya koneksi ke penyimpanan metadata layer privat. Tidak ada dana escrow
                  yang terdampak. Silakan muat ulang katalog untuk memulihkan daftar slot komisi.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setCatalogViewState("READY")}>
                  Muat Ulang Katalog Slot
                </button>
              </div>
            )}

            {/* R-27 State 3: EMPTY STATE */}
            {(catalogViewState === "EMPTY_SIM" ||
              (catalogViewState === "READY" && filteredSlots.length === 0)) && (
              <div
                role="status"
                className="ledger-frame"
                style={{ padding: "2.5rem", textAlign: "center" }}
              >
                <h3 style={{ fontFamily: "var(--font-serif)", marginBlock: "0 0.5rem" }}>
                  Tidak ada slot komisi yang cocok dengan kriteria filter saat ini
                </h3>
                <p style={{ color: "var(--text-secondary)", maxWidth: "56ch", marginInline: "auto", marginBlockEnd: "1.5rem" }}>
                  {catalogViewState === "EMPTY_SIM"
                    ? "Anda sedang menguji tampilan Kondisi Kosong (Empty State R-27)."
                    : `Pencarian "${searchQuery}" pada kategori yang dipilih belum memiliki slot aktif.`}
                  {" "}Gunakan tombol di bawah untuk mengembalikan seluruh daftar layanan komisi.
                </p>
                <button type="button" className="btn btn-primary" onClick={handleResetFilters}>
                  Reset Semua Filter & Tampilkan 4 Slot
                </button>
              </div>
            )}

            {/* R-27 State 4: READY DATA VIEW (Variable hierarchy per R-14) */}
            {catalogViewState === "READY" && filteredSlots.length > 0 && (
              <div className="catalog-grid">
                {filteredSlots.map((slot, index) => {
                  const isFeatured = index === 0;
                  return (
                    <article
                      key={slot.id}
                      className={isFeatured ? "slot-card slot-card-featured" : "slot-card"}
                      aria-labelledby={`judul-${slot.id}`}
                    >
                      <div>
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "0.5rem",
                            marginBlockEnd: "0.85rem",
                          }}
                        >
                          <span
                            className={
                              slot.status === "OPEN"
                                ? "status-stamp status-stamp-verified"
                                : "status-stamp status-stamp-waitlist"
                            }
                          >
                            {slot.status === "OPEN"
                              ? `SLOT TERBUKA: ${slot.openSlots} / ${slot.maxSlots} TERSEDIA`
                              : `DAFTAR TUNGGU (WAITLIST): 0 / ${slot.maxSlots} SLOT`}
                          </span>
                          <span className="mono-code">
                            {slot.code} • {slot.sourceFormat}
                          </span>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.75rem",
                            marginBlockEnd: "0.75rem",
                          }}
                        >
                          <div
                            aria-hidden="true"
                            style={{
                              width: "44px",
                              height: "44px",
                              borderRadius: "var(--radius-sm)",
                              backgroundColor: "var(--core-tarum)",
                              color: "var(--core-tarum-ink)",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontFamily: "var(--font-mono)",
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {slot.monogram}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                              {slot.studioPlaceholder}
                            </div>
                            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                              {slot.region} • Badge: {slot.verifiedBadgeSerial}
                            </div>
                          </div>
                        </div>

                        <h3
                          id={`judul-${slot.id}`}
                          style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: isFeatured ? "1.5rem" : "1.25rem",
                            marginBlock: "0 0.5rem",
                          }}
                        >
                          {slot.title}
                        </h3>

                        <p style={{ color: "var(--text-secondary)", marginBlock: "0 1rem" }}>
                          <strong>Spesialisasi:</strong> {slot.specialty}.{" "}
                          <strong>Deklarasi Alat Bantu:</strong> {slot.assistiveToolsDeclared}.
                        </p>

                        {/* Flagship slot displays inline 3-layer metadata breakdown (R-14 hierarchy variation) */}
                        {isFeatured && (
                          <div
                            style={{
                              backgroundColor: "var(--bg-surface)",
                              border: "1px solid var(--border-strong)",
                              borderRadius: "var(--radius-sm)",
                              padding: "0.9rem 1rem",
                              marginBlockEnd: "1rem",
                            }}
                          >
                            <div
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                marginBlockEnd: "0.5rem",
                              }}
                            >
                              RINGKASAN BUKTI PROSES ({slot.sourceFormat}) YANG TERSIMPAN DI BRANKAS PRIVAT:
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                                gap: "0.75rem",
                              }}
                            >
                              {slot.layers.map((layer) => (
                                <div
                                  key={layer.id}
                                  style={{
                                    backgroundColor: "var(--bg-canvas)",
                                    border: "1px solid var(--border-strong)",
                                    borderRadius: "var(--radius-xs)",
                                    padding: "0.6rem",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
                                    {layer.name}
                                  </div>
                                  <div style={{ color: "var(--text-secondary)" }}>
                                    {layer.strokeCount.toLocaleString("id-ID")} goresan • {layer.blendMode}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <ul style={{ paddingInlineStart: "1.2rem", marginBlock: "0 0.5rem", fontSize: "0.92rem" }}>
                          {slot.deliverables.map((item) => (
                            <li key={item} style={{ marginBlockEnd: "0.25rem" }}>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "1rem",
                          paddingBlockStart: "1rem",
                          borderBlockStart: "2px solid var(--border-strong)",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                            Tarif Dasar (Estimasi {slot.deliveryDays} hari, maks {slot.maxRevisions}x revisi)
                          </div>
                          <div style={{ fontSize: "1.35rem", fontWeight: 800 }}>
                            {formatRupiah(slot.basePriceRp)}{" "}
                            <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-secondary)" }}>
                              (Komisi Kreiya 5%: {formatRupiah(slot.kreiyaFeeRp)})
                            </span>
                          </div>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                          <a
                            href="#inspeksi-proses"
                            className="btn"
                            onClick={() => {
                              setInspectedSlotId(slot.id);
                              setActiveMilestoneStep(1);
                            }}
                          >
                            Inspeksi Lapisan {slot.sourceFormat}
                          </a>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => openOrderModalForSlot(slot)}
                          >
                            {slot.status === "OPEN"
                              ? `Pesan Slot (${formatRupiah(slot.basePriceRp)})`
                              : `Daftar Tunggu (${formatRupiah(slot.basePriceRp)})`}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ================= SECTION 3: PROOF OF PROCESS & MILESTONE ESCROW WORKSPACE (#inspeksi-proses) ================= */}
        <section id="inspeksi-proses" className="section-escrow">
          <div className="container">
            <h2 className="section-title">Ruang Inspeksi Proof of Process & Milestone Escrow</h2>
            <p className="section-lead">
              Verifikasi keaslian karya manusia di Kreiya tidak bergantung pada pendeteksi gambar AI yang rawan keliru,
              melainkan memeriksa kesesuaian struktur lapisan kerja (<code className="mono-code">.PSD</code>,{" "}
              <code className="mono-code">.CLIP</code>, <code className="mono-code">.PROCREATE</code>,{" "}
              <code className="mono-code">.SAI</code>) dari tahap sketsa kasar hingga hasil akhir.
            </p>

            <div className="ledger-frame" style={{ padding: "clamp(1.25rem, 3vw, 2rem)" }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  marginBlockEnd: "1.5rem",
                  paddingBlockEnd: "1rem",
                  borderBlockEnd: "2px solid var(--border-strong)",
                }}
              >
                <div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    STUDIO YANG SEDANG DIINSPEKSI:
                  </div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem", fontWeight: 700 }}>
                    {inspectedSlot.title} ({inspectedSlot.code})
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {COMMISSION_SLOTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={inspectedSlotId === s.id ? "btn btn-tarum" : "btn"}
                      aria-pressed={inspectedSlotId === s.id}
                      onClick={() => setInspectedSlotId(s.id)}
                    >
                      {s.code} ({s.sourceFormat})
                    </button>
                  ))}
                </div>
              </div>

              {/* 3 Milestone Stepper Controls */}
              <div
                role="group"
                aria-label="Tahapan pencairan Milestone Escrow"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                  gap: "1rem",
                  marginBlockEnd: "1.5rem",
                }}
              >
                {[
                  {
                    step: 1 as const,
                    title: "Milestone 1: Sketsa Kasar",
                    escrowRule: "Dana 100% telah dikunci di Escrow; persetujuan sketsa mengaktifkan proteksi anti-ghosting.",
                    layer: inspectedSlot.layers[0],
                  },
                  {
                    step: 2 as const,
                    title: "Milestone 2: Lineart & Warna Dasar",
                    escrowRule: `Pembeli dapat mengajukan revisi terstruktur (maksimal ${inspectedSlot.maxRevisions}x revisi).`,
                    layer: inspectedSlot.layers[1],
                  },
                  {
                    step: 3 as const,
                    title: "Milestone 3: Final + Bukti Proses",
                    escrowRule: `95% dana (${formatRupiah(
                      inspectedSlot.basePriceRp - inspectedSlot.kreiyaFeeRp
                    )}) cair ke kreator; 5% (${formatRupiah(inspectedSlot.kreiyaFeeRp)}) komisi Kreiya.`,
                    layer: inspectedSlot.layers[2],
                  },
                ].map((m) => {
                  const isActive = activeMilestoneStep === m.step;
                  return (
                    <button
                      key={m.step}
                      type="button"
                      onClick={() => setActiveMilestoneStep(m.step)}
                      aria-pressed={isActive}
                      style={{
                        textAlign: "left",
                        padding: "1.1rem",
                        borderRadius: "var(--radius-sm)",
                        border: isActive ? "3px solid var(--accent-soga)" : "2px solid var(--border-strong)",
                        backgroundColor: isActive ? "var(--bg-canvas)" : "var(--bg-subtle)",
                        color: "var(--text-primary)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        gap: "0.65rem",
                      }}
                    >
                      <div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem", fontWeight: 700 }}>
                          TAHAP {m.step} DARI 3 {isActive ? "• SEDANG DITINJAU" : ""}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: "1.05rem", marginBlock: "0.25rem" }}>
                          {m.title}
                        </div>
                        <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                          {m.escrowRule}
                        </div>
                      </div>
                      <div className="mono-code">
                        Layer: {m.layer.name} ({m.layer.strokeCount.toLocaleString("id-ID")} goresan)
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Milestone Inspection Details */}
              <div
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  border: "2px solid var(--border-strong)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1.25rem",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "1.25rem",
                  }}
                >
                  <div>
                    <h3 style={{ marginBlock: "0 0.5rem", fontFamily: "var(--font-serif)" }}>
                      Detail Lapisan Kerja: {inspectedSlot.layers[activeMilestoneStep - 1].name}
                    </h3>
                    <p style={{ marginBlock: "0 0.75rem", color: "var(--text-secondary)" }}>
                      {inspectedSlot.layers[activeMilestoneStep - 1].description}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                      <span className="mono-code">
                        Mode Campur: {inspectedSlot.layers[activeMilestoneStep - 1].blendMode}
                      </span>
                      <span className="mono-code">
                        Rekaman Goresan:{" "}
                        {inspectedSlot.layers[activeMilestoneStep - 1].strokeCount.toLocaleString("id-ID")}
                      </span>
                      <span className="mono-code">
                        Waktu Log: {inspectedSlot.layers[activeMilestoneStep - 1].timestamp}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      borderInlineStart: "2px solid var(--border-strong)",
                      paddingInlineStart: "1.25rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, marginBlockEnd: "0.25rem" }}>
                        Kepatuhan Privasi File Mentah (UU PDP No. 27 Tahun 2022)
                      </div>
                      <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                        File mentah <code className="mono-code">{inspectedSlot.sourceFormat}</code> milik seniman tidak
                        dibagikan ke publik. File diinspeksi di penyimpanan terenkripsi dan otomatis dihapus 14 hari
                        setelah transaksi selesai untuk mencegah pencurian gaya maupun pembajakan layer.
                      </p>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem" }}>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setWorkspaceWatermark((w) => !w)}
                      >
                        {workspaceWatermark
                          ? "Status Pratinjau: Watermark Aktif"
                          : "Status Final: Watermark Dilepas"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => openOrderModalForSlot(inspectedSlot)}
                      >
                        Ajukan Komisi pada Studio Ini
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 4: SMART LICENSE CALCULATOR (#kalkulator-lisensi) ================= */}
        <section id="kalkulator-lisensi" className="section-license">
          <div className="container">
            <h2 className="section-title">Kalkulator Kontrak Lisensi HKI & Simulasi Escrow</h2>
            <p className="section-lead">
              Sesuai UU Hak Cipta No. 28 Tahun 2014, setiap komisi seni wajib memperjelas batas hak ekonomi sejak awal
              agar seniman tidak kehilangan royalti komersial dan pembeli memperoleh kepastian hukum.
            </p>

            <div className="license-split">
              {/* Left Column: Interactive Controls */}
              <div className="ledger-frame" style={{ padding: "clamp(1.25rem, 3vw, 1.75rem)", backgroundColor: "var(--bg-canvas)" }}>
                <div className="form-field">
                  <label htmlFor="input-entitas-klien" className="field-label">
                    Nama Klien / Entitas Pemegang Lisensi
                  </label>
                  <span id="entitas-klien-hint" className="field-hint">
                    Nama ini akan tercantum langsung pada draf Sertifikat Lisensi HKI.
                  </span>
                  <input
                    id="input-entitas-klien"
                    type="text"
                    className="form-input"
                    value={calcClientName}
                    onChange={(e) => setCalcClientName(e.target.value)}
                    aria-describedby="entitas-klien-hint"
                  />
                </div>

                <fieldset className="fieldset-box">
                  <legend className="fieldset-legend">1. Pilih Jenis Layanan Komisi Dasar</legend>
                  <div className="radio-group">
                    {PROPOSAL_UNIT_ECONOMICS.slice(0, 4).map((unit) => (
                      <label
                        key={unit.item}
                        htmlFor={`calc-unit-${unit.category}`}
                        className="radio-option"
                      >
                        <input
                          type="radio"
                          id={`calc-unit-${unit.category}`}
                          name="calc_service_unit"
                          value={unit.category}
                          checked={calcServiceCategory === unit.category}
                          onChange={() => setCalcServiceCategory(unit.category)}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>
                            {unit.item} ({formatRupiah(unit.priceRp)})
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                            Komisi dasar Kreiya 5%: {formatRupiah(unit.commission5PctRp)}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="fieldset-box">
                  <legend className="fieldset-legend">2. Pilih Cakupan Lisensi HKI (UU No. 28/2014)</legend>
                  <div className="radio-group">
                    {LICENSE_TIERS.map((tier) => (
                      <label key={tier.id} htmlFor={`calc-tier-${tier.id}`} className="radio-option">
                        <input
                          type="radio"
                          id={`calc-tier-${tier.id}`}
                          name="calc_license_tier"
                          value={tier.id}
                          checked={calcLicenseTierId === tier.id}
                          onChange={() => setCalcLicenseTierId(tier.id)}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700 }}>
                            {tier.name}{" "}
                            <span style={{ color: "var(--accent-soga)" }}>
                              ({tier.additionalFeeRp === 0 ? "Termasuk Harga Dasar" : `+${formatRupiah(tier.additionalFeeRp)}`})
                            </span>
                          </div>
                          <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                            {tier.legalBasis}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="fieldset-box" style={{ marginBlockEnd: 0 }}>
                  <legend className="fieldset-legend">3. Kanal Pembayaran Rekening Bersama (Escrow Lokal)</legend>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                    {[
                      { id: "QRIS" as const, label: "QRIS Nasional" },
                      { id: "VA_BANK" as const, label: "Virtual Account Bank" },
                      { id: "EWALLET" as const, label: "E-Wallet (GoPay/OVO/Dana)" },
                    ].map((ch) => (
                      <label
                        key={ch.id}
                        htmlFor={`pay-${ch.id}`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.45rem",
                          minHeight: "44px",
                          padding: "0.35rem 0.75rem",
                          border: "2px solid var(--border-strong)",
                          borderRadius: "var(--radius-xs)",
                          fontWeight: calcPaymentChannel === ch.id ? 700 : 500,
                        }}
                      >
                        <input
                          type="radio"
                          id={`pay-${ch.id}`}
                          name="calc_pay_channel"
                          value={ch.id}
                          checked={calcPaymentChannel === ch.id}
                          onChange={() => setCalcPaymentChannel(ch.id)}
                        />
                        <span>{ch.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>

              {/* Right Column: Live Legal Certificate & Escrow Ledger Preview */}
              <div className="ledger-frame" style={{ backgroundColor: "var(--bg-canvas)" }}>
                <div className="ledger-seal-inner">
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.5rem",
                      paddingBlockEnd: "0.85rem",
                      marginBlockEnd: "1rem",
                      borderBlockEnd: "2px solid var(--border-strong)",
                    }}
                  >
                    <span className="status-stamp status-stamp-verified">
                      PRATINJAU SERTIFIKAT LISENSI & BUKU BESAR ESCROW
                    </span>
                    <span className="mono-code">{selectedLicenseSpec.id}</span>
                  </div>

                  <div style={{ marginBlockEnd: "1rem" }}>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      Pemegang Lisensi Terdaftar:
                    </div>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.35rem", fontWeight: 700 }}>
                      {calcClientName.trim() || "[Nama Klien Belum Diisi]"}
                    </div>
                    <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                      Dasar Hukum: {selectedLicenseSpec.legalBasis}
                    </div>
                  </div>

                  {/* Financial Breakdown Box */}
                  <div
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      border: "2px solid var(--border-strong)",
                      borderRadius: "var(--radius-sm)",
                      padding: "1rem",
                      marginBlockEnd: "1.25rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBlockEnd: "0.4rem",
                      }}
                    >
                      <span>Harga Dasar ({selectedUnitSpec.item}):</span>
                      <strong>{formatRupiah(selectedUnitSpec.priceRp)}</strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBlockEnd: "0.65rem",
                        paddingBlockEnd: "0.65rem",
                        borderBlockEnd: "1px dashed var(--border-strong)",
                      }}
                    >
                      <span>Biaya Tambahan Lisensi HKI:</span>
                      <strong>+{formatRupiah(selectedLicenseSpec.additionalFeeRp)}</strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "1.15rem",
                        marginBlockEnd: "0.5rem",
                      }}
                    >
                      <strong>Total Dana Dikunci di Escrow ({calcPaymentChannel}):</strong>
                      <strong style={{ color: "var(--accent-soga)" }}>{formatRupiah(calcSubtotalRp)}</strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.875rem",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <span>Potongan Komisi Platform Kreiya (5%):</span>
                      <span>-{formatRupiah(calcKreiyaFeeRp)}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.95rem",
                        fontWeight: 700,
                        color: "var(--state-verified)",
                        marginBlockStart: "0.25rem",
                      }}
                    >
                      <span>Dana Bersih Diterima Seniman (95%):</span>
                      <span>{formatRupiah(calcArtistNetRp)}</span>
                    </div>
                  </div>

                  <div style={{ marginBlockEnd: "1rem" }}>
                    <div style={{ fontWeight: 700, marginBlockEnd: "0.35rem" }}>
                      Hak Ekonomi yang Diberikan:
                    </div>
                    <ul style={{ margin: 0, paddingInlineStart: "1.2rem", fontSize: "0.9rem" }}>
                      {selectedLicenseSpec.rightsGranted.map((item) => (
                        <li key={item} style={{ marginBlockEnd: "0.25rem" }}>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ marginBlockEnd: "1rem" }}>
                    <div style={{ fontWeight: 700, marginBlockEnd: "0.35rem" }}>
                      Batasan & Klausul Larangan AI Generatif:
                    </div>
                    <ul style={{ margin: 0, paddingInlineStart: "1.2rem", fontSize: "0.9rem" }}>
                      {selectedLicenseSpec.restrictions.map((item) => (
                        <li key={item} style={{ marginBlockEnd: "0.25rem" }}>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ marginBlockEnd: "1.25rem" }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 700, marginBlockEnd: "0.25rem" }}>
                      SIDIK JARI KONTRAK DIGITAL (SHA-256 DETERMINISTIK):
                    </div>
                    <div className="mono-code">{calcContractHash}</div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                    <button type="button" className="btn" onClick={handleDownloadLicenseDraft}>
                      Unduh Draf Kontrak (.TXT)
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const matchingSlot =
                          COMMISSION_SLOTS.find((s) => s.category === calcServiceCategory) || COMMISSION_SLOTS[0];
                        setBuyerName(calcClientName);
                        setPaymentMethod(calcPaymentChannel);
                        openOrderModalForSlot(matchingSlot, calcLicenseTierId);
                      }}
                    >
                      Gunakan Lisensi Ini & Kunci Slot ({formatRupiah(calcSubtotalRp)})
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= SECTION 5: PROPOSAL UNIT ECONOMICS & B2B MATRIX (#matriks-b2b) ================= */}
        <section id="matriks-b2b" className="section-economics">
          <div className="container">
            <h2 className="section-title">Tabel Unit Economics & Struktur Harga Layanan (Lampiran 9 Proposal PKM-K)</h2>
            <p className="section-lead">
              Tabel di bawah ini menampilkan data asli perhitungan Harga Pokok Produksi (HPP), komisi 5% Kreiya, volume
              penjualan sasaran, dan titik impas (Break-Even Point / BEP) sebagaimana tercantum pada halaman 29 Proposal
              PKM-K Kreiya.
            </p>

            <div className="table-scroll-wrap">
              <table className="kreiya-table">
                <caption className="visually-hidden">
                  Perhitungan harga karya, komisi Kreiya 5 persen, HPP, potensi penjualan, profit, dan BEP unit
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Item Layanan & Lisensi</th>
                    <th scope="col">Harga Karya / Lisensi</th>
                    <th scope="col">Komisi Kreiya (5%)</th>
                    <th scope="col">Target Volume</th>
                    <th scope="col">HPP per Unit</th>
                    <th scope="col">Total Profit Proyeksi</th>
                    <th scope="col">BEP (Unit)</th>
                  </tr>
                </thead>
                <tbody>
                  {PROPOSAL_UNIT_ECONOMICS.map((row) => (
                    <tr key={row.item}>
                      <td>
                        <strong>{row.item}</strong>
                      </td>
                      <td>{formatRupiah(row.priceRp)}</td>
                      <td>{formatRupiah(row.commission5PctRp)}</td>
                      <td>{row.targetVol} transaksi</td>
                      <td>{formatRupiah(row.hppRp)}</td>
                      <td>{formatRupiah(row.totalProfitRp)}</td>
                      <td>{row.bepUnits} unit</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER (Non-template single structured ledger per R-05) ================= */}
      <footer
        style={{
          paddingBlock: "2.5rem",
          backgroundColor: "var(--bg-canvas)",
        }}
      >
        <div
          className="container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "1.5rem",
          }}
        >
          <div style={{ maxWidth: "58ch" }}>
            <div style={{ fontFamily: "var(--font-serif)", fontWeight: 800, fontSize: "1.2rem" }}>
              KREIYA • Marketplace Komisi Seni Human-Made Indonesia
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBlock: "0.5rem" }}>
              Berdiri di atas pilar Progresif, Kesetaraan, dan Tradisional. Seluruh simulasi kontrak mengacu pada
              Undang-Undang Nomor 28 Tahun 2014 tentang Hak Cipta dan Undang-Undang Nomor 27 Tahun 2022 tentang
              Pelindungan Data Pribadi.
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <a href="#beranda" className="btn">
              Kembali ke Atas
            </a>
            <button type="button" className="btn btn-tarum" onClick={openVerifyModal}>
              Pengajuan Human-Made Badge
            </button>
          </div>
        </div>
      </footer>

      {/* ================= MODAL 1: BOOKING & ESCROW CHECKOUT DIALOG (dialog & light-dismiss-a-dialog guides) ================= */}
      <dialog
        ref={orderDialogRef}
        id="dialog-order"
        closedby="any"
        aria-labelledby="dialog-order-title"
        className="kreiya-dialog"
      >
        <div className="dialog-inner">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              marginBlockEnd: "1rem",
              paddingBlockEnd: "0.75rem",
              borderBlockEnd: "2px solid var(--border-strong)",
            }}
          >
            <div>
              <h2 id="dialog-order-title" style={{ fontFamily: "var(--font-serif)", margin: 0 }}>
                Pengajuan Brief Komisi & Kunci Dana Escrow
              </h2>
              <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                {bookingSlot.title} • {bookingSlot.studioPlaceholder}
              </div>
            </div>
            <form method="dialog">
              <button type="submit" value="cancel" className="btn" aria-label="Tutup dialog pengajuan komisi">
                Tutup (Esc)
              </button>
            </form>
          </div>

          {submittedOrderReceipt ? (
            <div role="status" aria-live="polite">
              <div
                className="status-stamp status-stamp-verified"
                style={{ marginBlockEnd: "1rem" }}
              >
                DANA ESCROW TERKUNCI & KONTRAK HKI DITERBITKAN
              </div>
              <p style={{ marginBlock: "0 1rem" }}>
                Proposal komisi Anda telah tercatat di buku besar escrow. Dana hanya akan dicairkan bertahap setelah
                Anda menyetujui Milestone 1 (Sketsa), Milestone 2 (Lineart), dan Milestone 3 (Final + Bukti Proses).
              </p>
              <div
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "2px solid var(--border-strong)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1rem",
                  marginBlockEnd: "1.25rem",
                  fontSize: "0.92rem",
                }}
              >
                <div>
                  <strong>Nomor Faktur Escrow:</strong>{" "}
                  <code className="mono-code">{submittedOrderReceipt.invoiceNumber}</code>
                </div>
                <div style={{ marginBlockStart: "0.35rem" }}>
                  <strong>Layanan & Studio:</strong> {submittedOrderReceipt.slotTitle} (
                  {submittedOrderReceipt.studioName})
                </div>
                <div style={{ marginBlockStart: "0.35rem" }}>
                  <strong>Tingkat Lisensi:</strong> {submittedOrderReceipt.licenseName}
                </div>
                <div style={{ marginBlockStart: "0.35rem" }}>
                  <strong>Total Dana Dikunci ({submittedOrderReceipt.paymentChannel}):</strong>{" "}
                  {formatRupiah(submittedOrderReceipt.totalRp)} (Komisi Kreiya 5%:{" "}
                  {formatRupiah(submittedOrderReceipt.kreiyaFeeRp)} | Hak Seniman 95%:{" "}
                  {formatRupiah(submittedOrderReceipt.artistNetRp)})
                </div>
                <div style={{ marginBlockStart: "0.5rem" }}>
                  <strong>Hash Sertifikat HKI (SHA-256):</strong>
                  <div className="mono-code" style={{ marginBlockStart: "0.2rem" }}>
                    {submittedOrderReceipt.sha256Preview}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setSubmittedOrderReceipt(null)}
                >
                  Buat Simulasi Pesanan Lain
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => orderDialogRef.current?.close("done")}
                >
                  Selesai & Tutup
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleOrderSubmit} noValidate={false}>
              <div className="form-field">
                <label htmlFor="order-buyer-name" className="field-label">
                  Nama Lengkap / Nama Entitas Pemesan <span aria-hidden="true">*</span>
                </label>
                <span id="order-buyer-name-hint" className="field-hint">
                  Minimal 3 karakter. Akan dicantumkan sebagai Pemegang Lisensi resmi.
                </span>
                <input
                  id="order-buyer-name"
                  name="buyer_name"
                  type="text"
                  className="form-input"
                  required
                  minLength={3}
                  autoComplete="name"
                  autoFocus
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  aria-describedby="order-buyer-name-hint"
                  data-error="order-buyer-name-error"
                  placeholder="Nama lengkap Anda atau nama UMKM"
                />
                <div id="order-buyer-name-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Masukkan nama pemesan minimal 3 karakter untuk dokumen lisensi HKI.
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="order-buyer-email" className="field-label">
                  Alamat Email Pengiriman Kontrak PDF <span aria-hidden="true">*</span>
                </label>
                <span id="order-buyer-email-hint" className="field-hint">
                  Format: nama@domain.id (digunakan untuk pengiriman sertifikat lisensi SHA-256).
                </span>
                <input
                  id="order-buyer-email"
                  name="buyer_email"
                  type="email"
                  className="form-input"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  aria-describedby="order-buyer-email-hint"
                  data-error="order-buyer-email-error"
                  placeholder="email@contoh.id"
                />
                <div id="order-buyer-email-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Masukkan alamat email yang valid dengan format nama@domain.id.
                </div>
              </div>

              <fieldset className="fieldset-box">
                <legend className="fieldset-legend">Pilih Lisensi Penggunaan Karya</legend>
                <div className="radio-group">
                  {LICENSE_TIERS.map((tier) => (
                    <label key={tier.id} htmlFor={`modal-lic-${tier.id}`} className="radio-option">
                      <input
                        type="radio"
                        id={`modal-lic-${tier.id}`}
                        name="license_tier"
                        value={tier.id}
                        checked={bookingLicenseId === tier.id}
                        onChange={() => setBookingLicenseId(tier.id)}
                      />
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {tier.name} (
                          {tier.additionalFeeRp === 0 ? "Rp0" : `+${formatRupiah(tier.additionalFeeRp)}`})
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                          {tier.legalBasis}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="form-field">
                <label htmlFor="order-brief" className="field-label">
                  Rincian Brief Karya (Pose, Palet Warna, & Referensi Budaya) <span aria-hidden="true">*</span>
                </label>
                <span id="order-brief-hint" className="field-hint">
                  Minimal 15 karakter. Jelaskan kebutuhan karakter, elemen motif Nusantara, dan peruntukan karya.
                </span>
                <textarea
                  id="order-brief"
                  name="project_brief"
                  rows={3}
                  className="form-textarea"
                  required
                  minLength={15}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.nativeEvent.isComposing) {
                      return;
                    }
                  }}
                  aria-describedby="order-brief-hint"
                  data-error="order-brief-error"
                  placeholder="Tuliskan deskripsi pose karakter, motif pakaian, dan penggunaan karya..."
                />
                <div id="order-brief-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Tuliskan brief karya minimal 15 karakter agar seniman memahami spesifikasi pesanan.
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  paddingBlockStart: "0.75rem",
                  borderBlockStart: "2px solid var(--border-strong)",
                }}
              >
                <button
                  type="button"
                  className="btn"
                  onClick={() => orderDialogRef.current?.close("cancel")}
                >
                  Batalkan
                </button>
                {/* forms guide Section 8: Indicate exact amounts on pay buttons */}
                <button type="submit" className="btn btn-primary" disabled={isSubmittingOrder}>
                  {isSubmittingOrder
                    ? "Memproses Kunci Escrow..."
                    : `Kunci Dana di Escrow (${formatRupiah(bookingTotalRp)})`}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>

      {/* ================= MODAL 2: ARTIST HUMAN-MADE BADGE VERIFICATION DIALOG ================= */}
      <dialog
        ref={verifyDialogRef}
        id="dialog-verifikasi"
        closedby="any"
        aria-labelledby="dialog-verify-title"
        className="kreiya-dialog"
      >
        <div className="dialog-inner">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              marginBlockEnd: "1rem",
              paddingBlockEnd: "0.75rem",
              borderBlockEnd: "2px solid var(--border-strong)",
            }}
          >
            <div>
              <h2 id="dialog-verify-title" style={{ fontFamily: "var(--font-serif)", margin: 0 }}>
                Pendaftaran Kurasi Human-Made Badge Kreator
              </h2>
              <div style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Verifikasi berbasis proses kreatif (Proof of Process) sesuai kebijakan anti-AI generatif Kreiya.
              </div>
            </div>
            <form method="dialog">
              <button type="submit" value="cancel" className="btn" aria-label="Tutup dialog pendaftaran verifikasi">
                Tutup (Esc)
              </button>
            </form>
          </div>

          {submittedVerifyReceipt ? (
            <div role="status" aria-live="polite">
              <div className="status-stamp status-stamp-verified" style={{ marginBlockEnd: "1rem" }}>
                BERKAS PROOF OF PROCESS MASUK ANTREAN KURATOR
              </div>
              <div
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "2px solid var(--border-strong)",
                  borderRadius: "var(--radius-sm)",
                  padding: "1rem",
                  marginBlockEnd: "1.25rem",
                }}
              >
                <div>
                  <strong>Nomor Antrean Verifikasi:</strong>{" "}
                  <code className="mono-code">{submittedVerifyReceipt.queueId}</code>
                </div>
                <div style={{ marginBlockStart: "0.35rem" }}>
                  <strong>Nama Studio / Kreator:</strong> {submittedVerifyReceipt.handle}
                </div>
                <div style={{ marginBlockStart: "0.35rem" }}>
                  <strong>Format File Kerja:</strong> {submittedVerifyReceipt.sourceFormat}
                </div>
                <p style={{ marginBlock: "0.75rem 0", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  {submittedVerifyReceipt.retentionNotice}
                </p>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => verifyDialogRef.current?.close("done")}
                >
                  Selesai & Tutup
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleVerifySubmit} noValidate={false}>
              <div className="form-field">
                <label htmlFor="verify-artist-handle" className="field-label">
                  Nama Studio atau Handle Seniman <span aria-hidden="true">*</span>
                </label>
                <span id="verify-handle-hint" className="field-hint">
                  Minimal 3 karakter (tanpa spasi di awal).
                </span>
                <input
                  id="verify-artist-handle"
                  name="artist_handle"
                  type="text"
                  className="form-input"
                  required
                  minLength={3}
                  autoFocus
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={artistHandle}
                  onChange={(e) => setArtistHandle(e.target.value)}
                  aria-describedby="verify-handle-hint"
                  data-error="verify-handle-error"
                  placeholder="Contoh: sanggar_soga_surabaya"
                />
                <div id="verify-handle-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Masukkan nama studio atau handle minimal 3 karakter.
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="verify-artist-email" className="field-label">
                  Email Kontak Kurasi <span aria-hidden="true">*</span>
                </label>
                <span id="verify-email-hint" className="field-hint">
                  Format: kreator@domain.id
                </span>
                <input
                  id="verify-artist-email"
                  name="artist_email"
                  type="email"
                  className="form-input"
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={artistEmail}
                  onChange={(e) => setArtistEmail(e.target.value)}
                  aria-describedby="verify-email-hint"
                  data-error="verify-email-error"
                  placeholder="kreator@contoh.id"
                />
                <div id="verify-email-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Masukkan alamat email aktif dengan format kreator@domain.id.
                </div>
              </div>

              <fieldset className="fieldset-box">
                <legend className="fieldset-legend">Format File Mentah Ber-Layer (Proof of Process)</legend>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                  {([".CLIP", ".PSD", ".PROCREATE", ".SAI"] as const).map((fmt) => (
                    <label
                      key={fmt}
                      htmlFor={`fmt-${fmt}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        minHeight: "44px",
                        padding: "0.35rem 0.75rem",
                        border: "2px solid var(--border-strong)",
                        borderRadius: "var(--radius-xs)",
                        fontWeight: artistSourceFormat === fmt ? 700 : 500,
                      }}
                    >
                      <input
                        type="radio"
                        id={`fmt-${fmt}`}
                        name="source_format"
                        value={fmt}
                        checked={artistSourceFormat === fmt}
                        onChange={() => setArtistSourceFormat(fmt)}
                      />
                      <span>{fmt}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="form-field">
                <label htmlFor="verify-layer-count" className="field-label">
                  Jumlah Lapisan (Layer) pada File Sampel <span aria-hidden="true">*</span>
                </label>
                <span id="verify-layer-hint" className="field-hint">
                  Masukkan angka jumlah layer (minimal 3 layer terpisah: sketsa, lineart, pewarnaan).
                </span>
                <input
                  id="verify-layer-count"
                  name="layer_count"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{1,3}"
                  className="form-input"
                  required
                  value={artistLayerCount}
                  onChange={(e) => setArtistLayerCount(e.target.value)}
                  aria-describedby="verify-layer-hint"
                  data-error="verify-layer-error"
                  placeholder="24"
                />
                <div id="verify-layer-error" className="error-msg">
                  <span role="img" aria-label="Galat">
                    [!]
                  </span>{" "}
                  Masukkan jumlah layer berupa angka (1 hingga 3 digit).
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  paddingBlockStart: "0.75rem",
                  borderBlockStart: "2px solid var(--border-strong)",
                }}
              >
                <button
                  type="button"
                  className="btn"
                  onClick={() => verifyDialogRef.current?.close("cancel")}
                >
                  Batalkan
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingVerify}>
                  {isSubmittingVerify ? "Mengirim Berkas..." : "Ajukan Verifikasi Human-Made Badge"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
