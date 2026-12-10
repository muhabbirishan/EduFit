// @ts-nocheck
"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  AlignJustify,
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BatteryCharging,
  BookMarked,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  ClipboardCheck,
  ClipboardPaste,
  Compass,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  GitCompare,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Indent,
  Layers,
  ListOrdered,
  Maximize2,
  MessageSquareText,
  MessageSquareWarning,
  Moon,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Signal,
  Sliders,
  Sparkles,
  Sun,
  Table as TableIcon,
  Target,
  Trash2,
  UploadCloud,
  User,
  Video,
  Wifi,
  X
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BENTO_SHOWCASE_CLASSES, downloadCsvFile } from "../adminShared";
import DocumentImportModal, {
  DocumentImportAppliedPayload,
} from "./DocumentImportModal";

// ============================================================================
// 1. TIPE DATA UNIVERSAL BLOCK TREE (1 BLOK = KONSISTEN WEB & MOBILE FLUTTER)
// ============================================================================
export type BlockType =
  | "cp_tp"
  | "section_container"
  | "topic_section"
  | "paragraph"
  | "list"
  | "callout"
  | "figure"
  | "table"
  | "formula"
  | "procedure"
  | "case_study"
  | "fitt_simulator"
  | "tempo_simulator"
  | "learning_activity"
  | "reflection"
  | "quiz"
  | "glossary"
  | "collapsible"
  | "video"
  | "heading";

export type SubPointStyle =
  | "alpha_lower"
  | "alpha_upper"
  | "number"
  | "paren_number"
  | "bullet"
  | "none";

export type HighlightBoxType = "pemantik" | "tips" | "kesimpulan" | "peringatan";

export type GranularPreviewFilter =
  | "all"
  | "text"
  | "table"
  | "image"
  | "formula"
  | "procedure"
  | "case_fitt"
  | "evaluation"
  | "glossary";

export interface NestedPointItem {
  id: string;
  code?: string;
  title?: string;
  text: string;
}

export interface SubPointItem {
  id: string;
  code?: string;
  title: string;
  text: string;
  extraParagraph?: string;
  nestedPointStyle?: SubPointStyle;
  nestedPoints?: NestedPointItem[];
  imageUrl?: string;
  imageSource?: string;
  attachedBlocks?: ContentBlock[];
}

export interface TableVariant {
  id: string;
  label: string;
  headers: string[];
  rows: string[][];
  summaryText?: string;
  summaryBadge?: string;
}

export interface TempoStep {
  label: string;
  level: 1 | 2 | 3;
}

export interface TempoMethod {
  id: string;
  name: string;
  steps: TempoStep[];
}

export interface FormulaStep {
  label: string;
  expression: string;
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface CaseStudyRow {
  aspect: string;
  subjectA: string;
  subjectB: string;
}

export interface ContentBlock {
  id: string;
  type: BlockType;
  headingCode?: string;
  title?: string;
  subtitle?: string;
  value: string;
  sectionSummary?: string;
  children?: ContentBlock[];

  // Blok Identitas & Tujuan Pembelajaran (CP/TP)
  cpMainLabel?: string;
  cpMain?: string;
  cpSupportLabel?: string;
  cpSupport?: string;
  learningFocusLabel?: string;
  learningFocus?: string;
  objectivesHeader?: string;
  objectivesStyle?: SubPointStyle;
  objectivesList?: string[];
  operationalNote?: string;

  // Blok Daftar Poin & Rangkuman Terpadu (list)
  introText?: string;
  listStyle?: SubPointStyle;
  subPointStyle?: SubPointStyle;
  subPoints?: SubPointItem[];
  items?: string[];
  listFooterNote?: string;

  // Blok Kotak Pemantik, Tips, Catatan Penting, & Kesimpulan Terpadu (callout)
  highlightType?: HighlightBoxType;
  highlightCustomLabel?: string;
  highlightPointStyle?: SubPointStyle;
  highlightPoints?: string[];
  highlightFooterText?: string;
  calloutTone?: "amber" | "emerald" | "sky" | "rose";

  // Blok Gambar & Infografis (figure)
  overline?: string;
  imageUrl?: string;
  caption?: string;
  imageSource?: string;
  conclusionText?: string;

  // Blok Panduan Gerakan & Prosedur Tes TKJI (procedure)
  procCode?: string;
  procPurposeLabel?: string;
  procPurpose?: string;
  procToolsLabel?: string;
  procTools?: string;
  procStepsHeader?: string;
  procSteps?: { label: string; text: string }[];
  procMistakesLabel?: string;
  procMistakes?: string;
  procVariationsLabel?: string;
  procBeginnerVariations?: string;

  // Blok Tabel Data & Norma (table)
  tableTitle?: string;
  tableSource?: string;
  hasCategoryFilter?: boolean;
  tableVariants?: TableVariant[];

  // Blok Rumus & Kalkulator Otomatis IMT / TKJI (formula)
  formulaMode?: "fraction" | "linear" | "imt_calc" | "tkji_calc";
  formulaLeft?: string;
  formulaNumerator?: string;
  formulaDenominator?: string;
  formulaLinearExpr?: string;
  formulaCaseTitle?: string;
  formulaSteps?: FormulaStep[];
  formulaResultLabel?: string;
  formulaResult?: string;
  formulaCategoryBadge?: string;

  // Blok Studi Kasus & Simulasi FITT / Progresi
  caseSubjectALabel?: string;
  caseSubjectBLabel?: string;
  caseRows?: CaseStudyRow[];
  caseAnalysisTitle?: string;
  caseAnalysisPoints?: string[];
  caseKeyTakeawayLabel?: string;
  caseKeyTakeaway?: string;
  fittFrequencies?: number[];
  fittIntensities?: string[];
  fittDurations?: number[];
  fittTypes?: string[];
  simulatorTitle?: string;
  simulatorFootnote?: string;
  tempoMethods?: TempoMethod[];

  // Blok Aktivitas A/B, Refleksi, & Asesmen Formatif Pilihan Ganda (A-E)
  activityOptionATitle?: string;
  activityOptionAText?: string;
  activityOptionBTitle?: string;
  activityOptionBText?: string;
  activityNote?: string;
  reflectionPrompt?: string;
  reflectionGuideLabel?: string;
  reflectionGuide?: string;
  reflectionSampleAnswer?: string;
  question?: string;
  options?: { key: string; text: string }[];
  correctOption?: string;
  explanation?: string;

  // Blok Glosarium, Kotak Lipat, & Video
  glossaryItems?: GlossaryItem[];
  collapsibleItems?: { label: string; text: string }[];
  videoUrl?: string;

  // Kompatibilitas data lama
  topicSegments?: any[];
}

type PreviewViewportSize = 440 | 393 | 320 | 768;

export const POINT_STYLE_OPTIONS: {
  key: SubPointStyle;
  label: string;
  sample: string;
}[] = [
  { key: "alpha_lower", label: "Huruf a, b, c", sample: "a." },
  { key: "alpha_upper", label: "Huruf A, B, C", sample: "A." },
  { key: "number", label: "Angka 1, 2, 3", sample: "1." },
  { key: "paren_number", label: "Angka 1), 2)", sample: "1)" },
  { key: "bullet", label: "Simbol (•)", sample: "•" },
  { key: "none", label: "Tanpa Nomor", sample: "—" },
];

export function formatPointBadge(
  style: SubPointStyle | string | undefined,
  idx: number
): string {
  const mode = style || "alpha_lower";
  if (mode === "none") return "";
  if (mode === "alpha_lower" || mode === "alpha")
    return `${String.fromCharCode(97 + (idx % 26))}.`;
  if (mode === "alpha_upper")
    return `${String.fromCharCode(65 + (idx % 26))}.`;
  if (mode === "number") return `${idx + 1}.`;
  if (mode === "paren_number" || mode === "paren") return `${idx + 1})`;
  return "•";
}

// ============================================================================
// 2. KATALOG KOMPONEN TERPADU (TEMA COOL ARCHITECTURAL EMERALD ADMIN)
// ============================================================================
export const UNIVERSAL_INSERT_CATALOG: {
  key: string;
  label: string;
  shortLabel: string;
  icon: any;
  badgeClass: string;
  blockType: BlockType;
}[] = [
  {
    key: "topic_section",
    label: "Sub-Bab Pembahasan (1, 2, 3...)",
    shortLabel: "+ Sub-Bab",
    icon: BookOpen,
    badgeClass: "badge-tint-role",
    blockType: "topic_section",
  },
  {
    key: "paragraph",
    label: "Paragraf Bacaan",
    shortLabel: "+ Paragraf",
    icon: AlignLeft,
    badgeClass: "edufit-surface-subtle",
    blockType: "paragraph",
  },
  {
    key: "list",
    label: "Daftar Poin / Rangkuman (a, b, c / 1, 2, 3 / •)",
    shortLabel: "+ Daftar Poin",
    icon: ListOrdered,
    badgeClass: "badge-tint-sky",
    blockType: "list",
  },
  {
    key: "figure",
    label: "Gambar / Poster Infografis",
    shortLabel: "+ Gambar",
    icon: ImageIcon,
    badgeClass: "edufit-surface-subtle",
    blockType: "figure",
  },
  {
    key: "table",
    label: "Tabel Data / Norma TKJI / Skala RPE",
    shortLabel: "+ Tabel Data",
    icon: TableIcon,
    badgeClass: "edufit-surface-subtle",
    blockType: "table",
  },
  {
    key: "callout",
    label: "Kotak Pemantik / Tips / Catatan / Kesimpulan",
    shortLabel: "+ Kotak Catatan",
    icon: MessageSquareWarning,
    badgeClass: "badge-tint-role",
    blockType: "callout",
  },
  {
    key: "procedure",
    label: "Panduan Gerakan / Prosedur Tes TKJI",
    shortLabel: "+ Panduan Gerak",
    icon: ClipboardCheck,
    badgeClass: "edufit-surface-subtle",
    blockType: "procedure",
  },
  {
    key: "formula",
    label: "Rumus & Kalkulator Otomatis (IMT / Skor TKJI)",
    shortLabel: "+ Rumus / Kalkulator",
    icon: Calculator,
    badgeClass: "badge-tint-emerald",
    blockType: "formula",
  },
  {
    key: "case_study",
    label: "Studi Kasus Perbandingan Siswa",
    shortLabel: "+ Studi Kasus",
    icon: GitCompare,
    badgeClass: "edufit-surface-subtle",
    blockType: "case_study",
  },
  {
    key: "fitt_simulator",
    label: "Simulasi Latihan FITT Interaktif",
    shortLabel: "+ Simulasi FITT",
    icon: Sliders,
    badgeClass: "badge-tint-emerald",
    blockType: "fitt_simulator",
  },
  {
    key: "tempo_simulator",
    label: "Grafik Peningkatan Mingguan",
    shortLabel: "+ Grafik Latihan",
    icon: Activity,
    badgeClass: "edufit-surface-subtle",
    blockType: "tempo_simulator",
  },
  {
    key: "learning_activity",
    label: "Tugas Aktivitas (Pilihan A & B)",
    shortLabel: "+ Aktivitas A/B",
    icon: Compass,
    badgeClass: "edufit-surface-subtle",
    blockType: "learning_activity",
  },
  {
    key: "collapsible",
    label: "Kotak Lipat (Buka-Tutup)",
    shortLabel: "+ Kotak Lipat",
    icon: FolderOpen,
    badgeClass: "edufit-surface-subtle",
    blockType: "collapsible",
  },
  {
    key: "video",
    label: "Video Pembelajaran (YouTube)",
    shortLabel: "+ Video",
    icon: Video,
    badgeClass: "badge-tint-rose",
    blockType: "video",
  },
  {
    key: "quiz",
    label: "Asesmen Formatif Pilihan Ganda (A–E)",
    shortLabel: "+ Soal Formatif",
    icon: HelpCircle,
    badgeClass: "badge-tint-emerald",
    blockType: "quiz",
  },
  {
    key: "glossary",
    label: "Glosarium (Daftar Istilah)",
    shortLabel: "+ Glosarium",
    icon: BookMarked,
    badgeClass: "edufit-surface-subtle",
    blockType: "glossary",
  },
];

const BLOCK_CATALOG_GROUPS: {
  groupId: string;
  groupLabel: string;
  items: { type: BlockType; label: string; shortDesc: string; icon: any }[];
}[] = [
  {
    groupId: "identitas_dan_bab",
    groupLabel: "Struktur Bab & Poin",
    items: [
      {
        type: "cp_tp",
        label: "Identitas & Tujuan Pembelajaran (A)",
        shortDesc:
          "Capaian pembelajaran, fokus materi, dan daftar tujuan belajar",
        icon: Target,
      },
      {
        type: "section_container",
        label: "Bab Materi Utama (B, C, D...)",
        shortDesc:
          "Wadah bab besar yang berisi sub-bab, paragraf, poin, tabel, atau gambar",
        icon: Layers,
      },
      {
        type: "topic_section",
        label: "Sub-Bab Pembahasan (1, 2, 3...)",
        shortDesc:
          "Sub-bagian pembahasan yang merapat rapi tanpa kotak berlapis-lapis",
        icon: BookOpen,
      },
      {
        type: "paragraph",
        label: "Paragraf Bacaan",
        shortDesc:
          "Uraian teks penjelasan (bisa diberi subjudul atau langsung paragraf)",
        icon: AlignLeft,
      },
      {
        type: "list",
        label: "Daftar Poin & Rangkuman (a, b, c / 1, 2, 3 / •)",
        shortDesc:
          "Mendukung kalimat pengantar, sub-poin bersarang, gambar, & tempel dari Word",
        icon: ListOrdered,
      },
      {
        type: "callout",
        label: "Kotak Pemantik / Tips / Catatan / Kesimpulan",
        shortDesc:
          "Kotak sorotan yang mendukung paragraf maupun daftar poin di dalamnya",
        icon: MessageSquareWarning,
      },
    ],
  },
  {
    groupId: "kasus_aktivitas",
    groupLabel: "Visual, Tabel & Kalkulator",
    items: [
      {
        type: "figure",
        label: "Gambar / Poster Infografis",
        shortDesc:
          "Unggah gambar ke storage publik HTTPS agar tampil tajam di HP siswa",
        icon: ImageIcon,
      },
      {
        type: "table",
        label: "Tabel Data / Norma TKJI / Skala RPE",
        shortDesc:
          "Tabel mendukung tab Putra/Putri, catatan bawah, & tempel dari Word/PDF",
        icon: TableIcon,
      },
      {
        type: "formula",
        label: "Rumus & Kalkulator Otomatis (IMT / Skor TKJI)",
        shortDesc:
          "Rumus pecahan/1 baris ATAU Kalkulator IMT & Skor Total TKJI interaktif",
        icon: Calculator,
      },
      {
        type: "procedure",
        label: "Panduan Gerakan / Prosedur Tes TKJI",
        shortDesc:
          "Tujuan, alat, langkah gerakan, kesalahan umum, dan variasi pemula",
        icon: ClipboardCheck,
      },
      {
        type: "case_study",
        label: "Studi Kasus Perbandingan Siswa",
        shortDesc:
          "Tabel perbandingan dua siswa beserta kesimpulan analisis kasus",
        icon: GitCompare,
      },
      {
        type: "fitt_simulator",
        label: "Simulasi Latihan FITT Interaktif",
        shortDesc:
          "Alat simulasi menyusun frekuensi, intensitas, durasi, dan jenis latihan",
        icon: Sliders,
      },
      {
        type: "tempo_simulator",
        label: "Grafik Peningkatan Mingguan",
        shortDesc: "Grafik batang progresi durasi atau beban latihan Minggu 1–4",
        icon: Activity,
      },
      {
        type: "video",
        label: "Video Pembelajaran YouTube",
        shortDesc: "Pemutar video demonstrasi langsung di dalam layar HP siswa",
        icon: Video,
      },
    ],
  },
  {
    groupId: "evaluasi_penutup",
    groupLabel: "Aktivitas, Evaluasi & Glosarium",
    items: [
      {
        type: "learning_activity",
        label: "Tugas Aktivitas (Pilihan A Praktik & Pilihan B Analisis)",
        shortDesc: "Dua jalur kegiatan siswa beserta catatan keselamatan",
        icon: Compass,
      },
      {
        type: "reflection",
        label: "Refleksi Pemahaman Siswa",
        shortDesc:
          "Pertanyaan refleksi wajib yang terhubung ke halaman koreksi Guru",
        icon: MessageSquareText,
      },
      {
        type: "quiz",
        label: "Asesmen Formatif Pilihan Ganda (A–E)",
        shortDesc:
          "Soal latihan pilihan ganda 4 atau 5 opsi beserta kunci & pembahasan",
        icon: HelpCircle,
      },
      {
        type: "glossary",
        label: "Glosarium (Daftar Istilah)",
        shortDesc:
          "Tabel istilah & pengertian mendukung tempel otomatis dari Word/PDF",
        icon: BookMarked,
      },
      {
        type: "collapsible",
        label: "Kotak Lipat (Buka-Tutup)",
        shortDesc: "Rincian tahapan yang bisa dibuka-tutup oleh siswa",
        icon: FolderOpen,
      },
    ],
  },
];

const EDUFIT_BLOCKS_MARKER_START = "<!--EDUFIT_SAAS_BLOCKS_START:";
const EDUFIT_BLOCKS_MARKER_END = ":EDUFIT_SAAS_BLOCKS_END-->";

function safeUtf8ToBase64(str: string): string {
  try {
    if (typeof window === "undefined") return "";
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(
        null,
        Array.from(bytes.subarray(i, i + chunkSize))
      );
    }
    return window.btoa(binary);
  } catch {
    return "";
  }
}

function safeBase64ToUtf8(base64: string): string {
  try {
    if (typeof window === "undefined") return "";
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

function encodeBlocksToMarker(blocks: ContentBlock[]): string {
  try {
    const base64 = safeUtf8ToBase64(JSON.stringify(blocks));
    return base64
      ? `${EDUFIT_BLOCKS_MARKER_START}${base64}${EDUFIT_BLOCKS_MARKER_END}`
      : "";
  } catch {
    return "";
  }
}

function decodeBlocksFromMarker(htmlString: string): ContentBlock[] | null {
  if (!htmlString) return null;
  const startIdx = htmlString.indexOf(EDUFIT_BLOCKS_MARKER_START);
  const endIdx = htmlString.indexOf(EDUFIT_BLOCKS_MARKER_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    try {
      const base64 = htmlString.substring(
        startIdx + EDUFIT_BLOCKS_MARKER_START.length,
        endIdx
      );
      const parsed = JSON.parse(safeBase64ToUtf8(base64));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function extractYouTubeId(url?: string): string | null {
  if (!url || typeof url !== "string") return null;
  const match = url
    .trim()
    .match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
    );
  return match && match[1] ? match[1] : null;
}

function getFriendlyImageName(url?: string): string {
  if (!url || !url.trim()) return "";
  if (url.startsWith("data:image")) return "Gambar Terkompresi Lokal (WebP)";
  if (url.startsWith("/")) return `Path Lokal Web (${url})`;
  try {
    const clean = url.split("?")[0];
    const parts = clean.split("/");
    const last = parts[parts.length - 1] || "gambar-materi.jpg";
    return decodeURIComponent(last).slice(0, 36);
  } catch {
    return "Gambar Materi Terpasang";
  }
}

function isValidMobileImageUrl(url?: string): boolean {
  const clean = String(url || "").trim();
  return (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image")
  );
}

function compressImageToDataUrl(
  file: File,
  maxWidth = 1080,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas context tidak tersedia"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", quality));
      };
      img.onerror = (err) => reject(err);
      img.src = String(ev.target?.result || "");
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export function parseTextToStringPoints(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^(\d+[\.\)]\s*|[a-zA-Z][\.\)]\s*|[•\-*]\s*)/, "")
        .trim()
    )
    .filter(Boolean);
}

export function parseTextToSubPointItems(
  rawText: string,
  style: SubPointStyle = "alpha_lower"
): SubPointItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const cleaned = line
      .replace(/^(\d+[\.\)]\s*|[a-zA-Z][\.\)]\s*|[•\-*]\s*)/, "")
      .trim();
    const colonIdx = cleaned.indexOf(":");
    const dashIdx = cleaned.indexOf(" - ");
    let title = "";
    let text = cleaned;

    if (colonIdx > 0 && colonIdx < 55) {
      title = cleaned.slice(0, colonIdx).trim();
      text = cleaned.slice(colonIdx + 1).trim();
    } else if (dashIdx > 0 && dashIdx < 55) {
      title = cleaned.slice(0, dashIdx).trim();
      text = cleaned.slice(dashIdx + 3).trim();
    }

    return {
      id: generateId(),
      code: formatPointBadge(style, idx),
      title,
      text,
      extraParagraph: "",
      nestedPointStyle: "paren_number",
      nestedPoints: [],
      attachedBlocks: [],
    };
  });
}

export function parseBulkGlossaryFromText(rawText: string): GlossaryItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const items: GlossaryItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const low = line.toLowerCase();
    if (
      low === "istilah | pengertian" ||
      low === "istilah\tpengertian" ||
      low === "istilah"
    )
      continue;
    const cleanNumbered = line.replace(/^\d+[\.\)]\s*/, "");
    if (cleanNumbered.includes("\t")) {
      const parts = cleanNumbered.split("\t");
      const term = parts[0].trim();
      const def = parts.slice(1).join(" ").trim();
      if (term && def) items.push({ term, definition: def });
    } else if (cleanNumbered.includes("|")) {
      const parts = cleanNumbered.split("|");
      const term = parts[0].trim();
      const def = parts.slice(1).join(" ").trim();
      if (term && def) items.push({ term, definition: def });
    } else if (cleanNumbered.includes(" : ") || cleanNumbered.includes(" - ")) {
      const sep = cleanNumbered.includes(" : ") ? " : " : " - ";
      const parts = cleanNumbered.split(sep);
      const term = parts[0].trim();
      const def = parts.slice(1).join(sep).trim();
      if (term && def) items.push({ term, definition: def });
    }
  }
  return items;
}

export function parseBulkTableFromText(
  rawText: string
): { headers: string[]; rows: string[][] } | null {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length < 2) return null;
  const parsedRows: string[][] = [];
  rawLines.forEach((line) => {
    if (line.includes("\t")) {
      parsedRows.push(line.split("\t").map((c) => c.trim()));
    } else if (line.includes("|")) {
      parsedRows.push(
        line
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim())
      );
    }
  });
  if (parsedRows.length < 2) return null;
  const maxCols = Math.max(...parsedRows.map((r) => r.length));
  const normalized = parsedRows.map((r) => {
    const copy = [...r];
    while (copy.length < maxCols) copy.push("");
    return copy;
  });
  return { headers: normalized[0], rows: normalized.slice(1) };
}

/**
 * Palet Highlight 1:1 dengan `materi_screen.dart` (_getHighlightTypeMeta)
 * Borderless Obsidian × Sandow Orange × Azure (Dark default & Clean Sandow Light).
 */
export function getHighlightTypeMeta(
  type?: HighlightBoxType,
  customLabel?: string,
  _isDarkPhone = true
): {
  badgeLabel: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  pillClass: string;
  bulletColorClass: string;
} {
  switch (type) {
    case "pemantik":
      return {
        badgeLabel:
          customLabel !== undefined ? customLabel : "Pertanyaan Pemantik",
        bgClass: "mp-callout-pemantik",
        borderClass: "",
        textClass: "mp-text-main",
        pillClass: "mp-tag-orange",
        bulletColorClass: "mp-text-orange",
      };
    case "kesimpulan":
      return {
        badgeLabel:
          customLabel !== undefined ? customLabel : "Kesimpulan Materi",
        bgClass: "mp-callout-kesimpulan",
        borderClass: "",
        textClass: "mp-text-main",
        pillClass: "mp-pill-azure",
        bulletColorClass: "mp-text-azure",
      };
    case "peringatan":
      return {
        badgeLabel:
          customLabel !== undefined
            ? customLabel
            : "Catatan Penting & Keselamatan",
        bgClass: "mp-callout-peringatan",
        borderClass: "",
        textClass: "mp-text-main",
        pillClass: "bg-[#F43F5E] text-white",
        bulletColorClass: "text-[#F43F5E]",
      };
    case "tips":
    default:
      return {
        badgeLabel: customLabel !== undefined ? customLabel : "Tips EduFit",
        bgClass: "mp-callout-tips",
        borderClass: "",
        textClass: "mp-text-main",
        pillClass: "mp-pill-orange",
        bulletColorClass: "mp-text-orange",
      };
  }
}

function getBlockTypeMeta(type: BlockType): {
  label: string;
  badge: string;
  zoneLabel: string;
} {
  switch (type) {
    case "cp_tp":
      return {
        label: "Identitas & Tujuan Pembelajaran",
        badge: "Identitas & Tujuan",
        zoneLabel: "Identitas",
      };
    case "section_container":
      return {
        label: "Bab Materi Utama",
        badge: "Bab Materi",
        zoneLabel: "Bab Materi",
      };
    case "topic_section":
      return {
        label: "Sub-Bab Pembahasan",
        badge: "Sub-Bab",
        zoneLabel: "Sub-Bab",
      };
    case "paragraph":
      return {
        label: "Paragraf Bacaan",
        badge: "Paragraf",
        zoneLabel: "Paragraf",
      };
    case "list":
      return {
        label: "Daftar Poin / Rangkuman",
        badge: "Daftar Poin",
        zoneLabel: "Daftar Poin",
      };
    case "callout":
      return {
        label: "Kotak Pemantik / Tips / Catatan",
        badge: "Kotak Catatan",
        zoneLabel: "Kotak Catatan",
      };
    case "figure":
      return {
        label: "Gambar / Poster Infografis",
        badge: "Gambar",
        zoneLabel: "Gambar",
      };
    case "table":
      return {
        label: "Tabel Data & Norma",
        badge: "Tabel",
        zoneLabel: "Tabel",
      };
    case "formula":
      return {
        label: "Rumus & Kalkulator (IMT / TKJI)",
        badge: "Rumus & Kalkulator",
        zoneLabel: "Rumus",
      };
    case "procedure":
      return {
        label: "Panduan Gerakan / Prosedur Tes",
        badge: "Panduan Gerak",
        zoneLabel: "Prosedur",
      };
    case "case_study":
      return {
        label: "Studi Kasus Perbandingan",
        badge: "Studi Kasus",
        zoneLabel: "Studi Kasus",
      };
    case "learning_activity":
      return {
        label: "Tugas Aktivitas (Pilihan A & B)",
        badge: "Aktivitas Siswa",
        zoneLabel: "Aktivitas",
      };
    case "fitt_simulator":
      return {
        label: "Simulasi Latihan FITT",
        badge: "Simulasi FITT",
        zoneLabel: "Simulasi FITT",
      };
    case "tempo_simulator":
      return {
        label: "Grafik Peningkatan Mingguan",
        badge: "Grafik Latihan",
        zoneLabel: "Grafik",
      };
    case "collapsible":
      return {
        label: "Kotak Lipat (Buka-Tutup)",
        badge: "Kotak Lipat",
        zoneLabel: "Kotak Lipat",
      };
    case "video":
      return {
        label: "Video Pembelajaran",
        badge: "Video",
        zoneLabel: "Video",
      };
    case "reflection":
      return {
        label: "Refleksi Pemahaman Siswa",
        badge: "Refleksi Siswa",
        zoneLabel: "Refleksi",
      };
    case "quiz":
      return {
        label: "Asesmen Formatif Pilihan Ganda",
        badge: "Soal Formatif",
        zoneLabel: "Soal",
      };
    case "glossary":
      return {
        label: "Glosarium (Daftar Istilah)",
        badge: "Glosarium",
        zoneLabel: "Glosarium",
      };
    default:
      return {
        label: "Bagian Materi",
        badge: "Materi",
        zoneLabel: "Materi",
      };
  }
}

function getBlockSummaryPreview(b: ContentBlock): string {
  const rawCode =
    b.headingCode && b.headingCode.trim() !== ""
      ? b.headingCode.trim()
      : b.procCode && b.procCode.trim() !== ""
      ? b.procCode.trim()
      : "";
  const codePrefix = rawCode ? `${rawCode}. ` : "";

  switch (b.type) {
    case "cp_tp":
      return `${codePrefix}${b.title || "Identitas & Tujuan Pembelajaran"}`;
    case "section_container":
      return `${codePrefix}${b.title || "Bab Materi"}`;
    case "topic_section":
      return `${codePrefix}${b.title || "Sub-Bab Pembahasan"}`;
    case "paragraph":
      return b.title?.trim()
        ? `${codePrefix}${b.title}`
        : b.value
        ? b.value.slice(0, 60) + (b.value.length > 60 ? "..." : "")
        : "Paragraf Bacaan";
    case "list": {
      const ptCount =
        Array.isArray(b.subPoints) && b.subPoints.length > 0
          ? b.subPoints.length
          : (b.items || []).filter(Boolean).length;
      return `${codePrefix}${
        b.title || b.introText || "Daftar Poin / Rangkuman"
      } (${ptCount} poin)`;
    }
    case "callout":
      return (
        b.highlightCustomLabel ||
        b.title ||
        (b.value ? b.value.slice(0, 50) : "Kotak Pemantik / Catatan")
      );
    case "table":
      return `${codePrefix}${b.tableTitle || b.title || "Tabel Data"}`;
    case "formula":
      return `${codePrefix}${b.title || "Rumus & Kalkulator"}`;
    case "procedure":
      return `${codePrefix}${b.title || "Panduan Gerakan"}`;
    case "reflection":
      return `${codePrefix}${
        b.title || b.reflectionPrompt || "Refleksi Pemahaman"
      }`;
    default:
      return `${codePrefix}${
        b.title || b.value || getBlockTypeMeta(b.type).label
      }`;
  }
}

function countTotalBlocksRecursive(blocks: ContentBlock[]): number {
  let count = 0;
  blocks.forEach((b) => {
    count += 1;
    if (Array.isArray(b.children) && b.children.length > 0) {
      count += countTotalBlocksRecursive(b.children);
    }
  });
  return count;
}

// ============================================================================
// 3. NORMALISASI UNIVERSAL BLOCK TREE (`children` MURNI)
// ============================================================================
function ensureUnifiedListBlock(b: ContentBlock): ContentBlock {
  if (b.type !== "list") return b;
  const style = b.subPointStyle || b.listStyle || "alpha_lower";
  let unifiedSubPoints: SubPointItem[] = [];

  if (Array.isArray(b.subPoints) && b.subPoints.length > 0) {
    unifiedSubPoints = b.subPoints.map((sp, idx) => ({
      ...sp,
      id: sp.id || generateId(),
      code: sp.code !== undefined ? sp.code : formatPointBadge(style, idx),
      nestedPointStyle: sp.nestedPointStyle || "paren_number",
      nestedPoints: Array.isArray(sp.nestedPoints)
        ? sp.nestedPoints.map((np) => ({ ...np, id: np.id || generateId() }))
        : [],
      attachedBlocks: Array.isArray(sp.attachedBlocks)
        ? sp.attachedBlocks.map(ensureNormalizedBlockTree)
        : [],
    }));
  } else if (Array.isArray(b.items) && b.items.length > 0) {
    unifiedSubPoints = b.items.map((txt, idx) => ({
      id: generateId(),
      code: formatPointBadge(style, idx),
      title: "",
      text: txt || "",
      extraParagraph: "",
      nestedPointStyle: "paren_number",
      nestedPoints: [],
      attachedBlocks: [],
    }));
  } else {
    unifiedSubPoints = [
      {
        id: generateId(),
        code: formatPointBadge(style, 0),
        title: "",
        text: "",
        extraParagraph: "",
        nestedPointStyle: "paren_number",
        nestedPoints: [],
        attachedBlocks: [],
      },
    ];
  }

  return {
    ...b,
    listStyle: style,
    subPointStyle: style,
    subPoints: unifiedSubPoints,
    items: unifiedSubPoints.map((sp) =>
      sp.title ? `${sp.title}: ${sp.text}` : sp.text
    ),
  };
}

function ensureUnifiedCalloutBlock(b: ContentBlock): ContentBlock {
  if (b.type !== "callout") return b;
  const hlType: HighlightBoxType =
    b.highlightType ||
    (b.calloutTone === "sky"
      ? "kesimpulan"
      : b.calloutTone === "rose"
      ? "peringatan"
      : b.calloutTone === "emerald"
      ? "pemantik"
      : "tips");

  return {
    ...b,
    highlightType: hlType,
    highlightCustomLabel:
      b.highlightCustomLabel !== undefined
        ? b.highlightCustomLabel
        : b.title !== undefined
        ? b.title
        : "Pertanyaan Pemantik",
    value: b.value || b.conclusionText || "",
    highlightPointStyle: b.highlightPointStyle || "bullet",
    highlightPoints: Array.isArray(b.highlightPoints) ? b.highlightPoints : [],
    highlightFooterText: b.highlightFooterText || "",
  };
}

function ensureNormalizedBlockTree(block: ContentBlock): ContentBlock {
  if (!block) return block;

  if (block.type === "list") return ensureUnifiedListBlock(block);
  if (block.type === "callout") return ensureUnifiedCalloutBlock(block);

  if (block.type === "section_container" && Array.isArray(block.children)) {
    return {
      ...block,
      children: block.children.map(ensureNormalizedBlockTree),
    };
  }

  if (block.type === "topic_section") {
    if (Array.isArray(block.children) && block.children.length > 0) {
      return {
        ...block,
        children: block.children.map(ensureNormalizedBlockTree),
      };
    }

    const migratedChildren: ContentBlock[] = [];

    if (Array.isArray(block.topicSegments) && block.topicSegments.length > 0) {
      block.topicSegments.forEach((seg: any) => {
        if (seg.type === "embedded_block" && seg.blockData) {
          migratedChildren.push(ensureNormalizedBlockTree(seg.blockData));
        } else if (seg.type === "paragraph") {
          migratedChildren.push({
            id: seg.id || generateId(),
            type: "paragraph",
            title: seg.title || "",
            value: seg.text ?? "",
          });
        } else if (seg.type === "subpoints") {
          const style = seg.subPointStyle || "alpha_lower";
          migratedChildren.push(
            ensureUnifiedListBlock({
              id: seg.id || generateId(),
              type: "list",
              headingCode: "",
              title: seg.title || "",
              introText: seg.introText || "",
              listFooterNote: seg.closingText || "",
              listStyle: style,
              subPointStyle: style,
              subPoints: seg.subPoints || [],
              value: "",
            })
          );
        } else if (seg.type === "image") {
          migratedChildren.push({
            id: seg.id || generateId(),
            type: "figure",
            title: seg.title || "",
            imageUrl: seg.imageUrl || "",
            caption: seg.caption || "",
            imageSource: seg.imageSource || "",
            conclusionText: seg.afterImageText || "",
            value: "",
          });
        } else if (seg.type === "highlight") {
          migratedChildren.push(
            ensureUnifiedCalloutBlock({
              id: seg.id || generateId(),
              type: "callout",
              highlightType: seg.highlightType || "tips",
              highlightCustomLabel:
                seg.highlightCustomLabel !== undefined
                  ? seg.highlightCustomLabel
                  : "Tips EduFit",
              value: seg.conclusionText || "",
              highlightPointStyle: seg.highlightPointStyle || "bullet",
              highlightPoints: seg.highlightPoints || [],
              highlightFooterText: seg.highlightFooterText || "",
            })
          );
        }
      });
    } else {
      if (block.value && block.value.trim() !== "") {
        migratedChildren.push({
          id: generateId(),
          type: "paragraph",
          title: "",
          value: block.value,
        });
      }
      if (Array.isArray(block.subPoints) && block.subPoints.length > 0) {
        const style = block.subPointStyle || "alpha_lower";
        migratedChildren.push(
          ensureUnifiedListBlock({
            id: generateId(),
            type: "list",
            headingCode: "",
            title: "",
            introText: block.introText || "",
            listStyle: style,
            subPointStyle: style,
            subPoints: block.subPoints,
            value: "",
          })
        );
      }
      if (block.imageUrl && block.imageUrl.trim() !== "") {
        migratedChildren.push({
          id: generateId(),
          type: "figure",
          title: "",
          imageUrl: block.imageUrl,
          caption: block.caption || "",
          imageSource: block.imageSource || "",
          value: "",
        });
      }
      if (block.conclusionText && block.conclusionText.trim() !== "") {
        migratedChildren.push(
          ensureUnifiedCalloutBlock({
            id: generateId(),
            type: "callout",
            highlightType: block.highlightType || "tips",
            highlightCustomLabel: block.highlightCustomLabel ?? "Tips EduFit",
            value: block.conclusionText,
          })
        );
      }
    }

    if (migratedChildren.length === 0) {
      migratedChildren.push({
        id: generateId(),
        type: "paragraph",
        title: "",
        value: "",
      });
    }

    return {
      ...block,
      children: migratedChildren,
      topicSegments: [],
    };
  }

  return block;
}

function collectAncestorIdsForNode(
  blocks: ContentBlock[],
  targetId: string,
  trail: string[] = []
): string[] | null {
  for (const b of blocks) {
    if (b.id === targetId || targetId.startsWith(`${b.id}-`)) {
      return [...trail, b.id];
    }
    if (Array.isArray(b.subPoints)) {
      for (const sp of b.subPoints) {
        if (sp.id === targetId || targetId.startsWith(`${sp.id}-`)) {
          return [...trail, b.id, sp.id];
        }
        if (Array.isArray(sp.nestedPoints)) {
          for (const np of sp.nestedPoints) {
            if (np.id === targetId || targetId.startsWith(`${np.id}-`)) {
              return [...trail, b.id, sp.id, np.id];
            }
          }
        }
        if (Array.isArray(sp.attachedBlocks)) {
          const foundAtt = collectAncestorIdsForNode(
            sp.attachedBlocks,
            targetId,
            [...trail, b.id, sp.id]
          );
          if (foundAtt) return foundAtt;
        }
      }
    }
    if (Array.isArray(b.children) && b.children.length > 0) {
      const foundChild = collectAncestorIdsForNode(b.children, targetId, [
        ...trail,
        b.id,
      ]);
      if (foundChild) return foundChild;
    }
  }
  return null;
}

function extractGranularPreviewNodes(
  blocks: ContentBlock[],
  filter: GranularPreviewFilter
): ContentBlock[] {
  if (filter === "all") return blocks;

  const collected: ContentBlock[] = [];

  const traverse = (blk: ContentBlock) => {
    if (!blk) return;
    if (filter === "text") {
      if (
        ["cp_tp", "paragraph", "callout", "list", "collapsible"].includes(
          blk.type
        )
      ) {
        collected.push(blk);
      }
    } else if (filter === "table") {
      if (blk.type === "table") collected.push(blk);
    } else if (filter === "image") {
      if (blk.type === "figure" && blk.imageUrl?.trim()) {
        collected.push(blk);
      } else if (blk.type === "procedure" && blk.imageUrl?.trim()) {
        collected.push({
          id: `${blk.id}-img-extract`,
          type: "figure",
          title: blk.title || "",
          imageUrl: blk.imageUrl,
          imageSource: blk.imageSource,
          caption: blk.caption,
          value: "",
        });
      }
    } else if (filter === "formula") {
      if (blk.type === "formula") collected.push(blk);
    } else if (filter === "procedure") {
      if (blk.type === "procedure") collected.push(blk);
    } else if (filter === "case_fitt") {
      if (
        [
          "case_study",
          "fitt_simulator",
          "tempo_simulator",
          "learning_activity",
        ].includes(blk.type)
      ) {
        collected.push(blk);
      }
    } else if (filter === "evaluation") {
      if (["reflection", "quiz"].includes(blk.type)) {
        collected.push(blk);
      }
    } else if (filter === "glossary") {
      if (["glossary", "list"].includes(blk.type)) {
        collected.push(blk);
      }
    }

    if (Array.isArray(blk.children)) {
      blk.children.forEach(traverse);
    }

    if (blk.type === "list" && Array.isArray(blk.subPoints)) {
      blk.subPoints.forEach((sp) => {
        if (filter === "image" && sp.imageUrl && sp.imageUrl.trim() !== "") {
          collected.push({
            id: `${sp.id}-img`,
            type: "figure",
            title: sp.title || blk.title || "",
            imageUrl: sp.imageUrl,
            imageSource: sp.imageSource,
            value: "",
          });
        }
        if (Array.isArray(sp.attachedBlocks)) {
          sp.attachedBlocks.forEach(traverse);
        }
      });
    }
  };

  blocks.forEach(traverse);
  return collected;
}

// ============================================================================
// 4. KOMPONEN UTAMA MATERI PAGE (ADMIN COOL EMERALD + PHONE PREVIEW 1:1 MOBILE)
// ============================================================================
export default function MateriPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { islandAlert, triggerDynamicIsland, dismissDynamicIsland } =
    useDynamicIsland();

  const [allMaterials, setAllMaterials] = useState<any[]>([]);
  const [allReflections, setAllReflections] = useState<any[]>([]);
  const [allProgress, setAllProgress] = useState<any[]>([]);
  const [practiceVideos, setPracticeVideos] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [viewMode, setViewMode] = useState<"list" | "form">("list");
  const [studioSearchQuery, setStudioSearchQuery] = useState<string>("");
  const [selectedListMaterialId, setSelectedListMaterialId] = useState<
    string | null
  >(null);

  // Modal Konfirmasi Hapus Materi (Bebas Sonner)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [workspaceLayout, setWorkspaceLayout] = useState<
    "split" | "editor" | "preview"
  >("split");
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewportSize>(440);
  // Default Clean Light Mode (1:1 dengan tampilan EduFit Mobile terbaru; bisa toggle ke Dark)
  const [previewPhoneDark, setPreviewPhoneDark] = useState<boolean>(false);
  const [previewStage, setPreviewStage] = useState<"detail" | "overview">(
    "overview"
  );
  const [previewSectionFilter, setPreviewSectionFilter] =
    useState<GranularPreviewFilter>("all");
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);

  const [previewTextAlign, setPreviewTextAlign] = useState<"left" | "justify">(
    "left"
  );
  const [previewParagraphIndent, setPreviewParagraphIndent] =
    useState<boolean>(false);

  // State Overview 1:1 dengan `materi_screen.dart` (Tab Modul vs Video)
  const [phoneCatalogTab, setPhoneCatalogTab] = useState<"units" | "videos">(
    "units"
  );
  const [phoneVideoCategory, setPhoneVideoCategory] = useState<string>("Semua");
  const [phoneBrowseCategory, setPhoneBrowseCategory] =
    useState<string>("Semua");
  const [phoneBrowseSearch, setPhoneBrowseSearch] = useState<string>("");
  const [bookmarkedUnitIds, setBookmarkedUnitIds] = useState<
    Record<string, boolean>
  >({});
  const [simulatedReflectionInput, setSimulatedReflectionInput] =
    useState<string>("");
  const [simulatedReflectionSent, setSimulatedReflectionSent] =
    useState<boolean>(false);

  // State Kalkulator Interaktif IMT & Skor Total TKJI di Layar HP
  const [simImtWeight, setSimImtWeight] = useState<string>("60");
  const [simImtHeight, setSimImtHeight] = useState<string>("165");
  const [simTkjiScores, setSimTkjiScores] = useState<number[]>([3, 3, 3, 3, 3]);

  const [previewCollapsedNodes, setPreviewCollapsedNodes] = useState<
    Record<string, boolean>
  >({});

  const [phoneIslandExpanded, setPhoneIslandExpanded] =
    useState<boolean>(false);
  const [phoneScrollPct, setPhoneScrollPct] = useState<number>(0);
  const [phoneActiveLabel, setPhoneActiveLabel] =
    useState<string>("A. Identitas");

  const [activeFocusedBlockId, setActiveFocusedBlockId] = useState<
    string | null
  >(null);
  const [autoSyncPreviewScroll, setAutoSyncPreviewScroll] =
    useState<boolean>(true);
  const previewScrollContainerRef = useRef<HTMLDivElement>(null);
  const autoScrollTimerRef = useRef<NodeJS.Timeout | null>(null);

  const leftColumnTriggerRef = useRef<HTMLDivElement>(null);
  const previewColumnSlotRef = useRef<HTMLDivElement>(null);
  const [floatingPreview, setFloatingPreview] = useState<{
    isFloating: boolean;
    top: number;
    left: number;
    width: number;
    height: number;
  }>({ isFloating: false, top: 8, left: 0, width: 0, height: 920 });

  const [isWordImporterOpen, setIsWordImporterOpen] = useState(false);
  const [rawWordDocumentText, setRawWordDocumentText] = useState("");

  const [collapsedBlocks, setCollapsedBlocks] = useState<
    Record<string, boolean>
  >({});
  const [openUniversalPickerId, setOpenUniversalPickerId] = useState<
    string | null
  >(null);

  const [openBulkHelperKey, setOpenBulkHelperKey] = useState<string | null>(
    null
  );
  const [bulkPasteBuffer, setBulkPasteBuffer] = useState<
    Record<string, string>
  >({});

  const [activePickerGroup, setActivePickerGroup] =
    useState<string>("identitas_dan_bab");

  const [previewFittSelection, setPreviewFittSelection] = useState<
    Record<
      string,
      { freq: number; intensity: string; duration: number; type: string }
    >
  >({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [unitName, setUnitName] = useState("");
  const [triggerQuestion, setTriggerQuestion] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);

  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([]);

  const [previewSelectedVariant, setPreviewSelectedVariant] = useState<
    Record<string, number>
  >({});
  const [previewTempoStep, setPreviewTempoStep] = useState<
    Record<string, number>
  >({});
  const [previewVideoLoaded, setPreviewVideoLoaded] = useState<
    Record<string, boolean>
  >({});
  const [previewQuizSelected, setPreviewQuizSelected] = useState<
    Record<string, string>
  >({});
  const [previewQuizChecked, setPreviewQuizChecked] = useState<
    Record<string, boolean>
  >({});

  // FLOATING PREVIEW DESKTOP TANPA JITTER
  useEffect(() => {
    if (viewMode === "form" && workspaceLayout !== "split") {
      setFloatingPreview((prev) =>
        prev.isFloating ? { ...prev, isFloating: false } : prev
      );
      return;
    }

    const updateFloatingPosition = () => {
      if (typeof window === "undefined" || window.innerWidth < 1024) {
        setFloatingPreview((prev) =>
          prev.isFloating ? { ...prev, isFloating: false } : prev
        );
        return;
      }
      const triggerEl = leftColumnTriggerRef.current;
      const slotEl = previewColumnSlotRef.current;
      if (!triggerEl || !slotEl) return;

      const safeTop = 12;
      const availableHeight = Math.max(720, window.innerHeight - 24);
      const triggerRect = triggerEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const shouldFloat = triggerRect.top <= safeTop;

      setFloatingPreview((prev) => {
        if (
          prev.isFloating === shouldFloat &&
          Math.abs(prev.left - slotRect.left) < 1 &&
          Math.abs(prev.width - slotRect.width) < 1 &&
          Math.abs(prev.height - availableHeight) < 1
        ) {
          return prev;
        }
        return {
          isFloating: shouldFloat,
          top: safeTop,
          left: slotRect.left,
          width: slotRect.width,
          height: availableHeight,
        };
      });
    };

    updateFloatingPosition();
    window.addEventListener("scroll", updateFloatingPosition, {
      passive: true,
    });
    window.addEventListener("resize", updateFloatingPosition, {
      passive: true,
    });
    return () => {
      window.removeEventListener("scroll", updateFloatingPosition);
      window.removeEventListener("resize", updateFloatingPosition);
    };
  }, [viewMode, workspaceLayout, contentBlocks.length, allMaterials.length]);

  const handleManualPhoneScroll = useCallback(
    (action: "top" | "up" | "down" | "bottom") => {
      const container = previewScrollContainerRef.current;
      if (!container) return;
      if (action === "top") {
        container.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action === "bottom") {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        });
      } else if (action === "up") {
        container.scrollBy({ top: -260, behavior: "smooth" });
      } else if (action === "down") {
        container.scrollBy({ top: 260, behavior: "smooth" });
      }
    },
    []
  );

  const scrollPreviewToBlock = useCallback(
    (
      targetNodeId: string,
      fallbackBlockId?: string,
      scrollToTopEdge = false,
      customIslandLabel?: string
    ) => {
      const baseBlockId = fallbackBlockId || targetNodeId.split("-subnode-")[0];
      setActiveFocusedBlockId(baseBlockId);
      if (customIslandLabel) setPhoneActiveLabel(customIslandLabel);
      if (!autoSyncPreviewScroll) return;
      if (previewStage !== "detail") setPreviewStage("detail");

      setPreviewCollapsedNodes((prev) => {
        const next = { ...prev };
        delete next[targetNodeId];
        delete next[baseBlockId];
        if (fallbackBlockId) delete next[fallbackBlockId];
        const ancestors = collectAncestorIdsForNode(contentBlocks, baseBlockId);
        if (ancestors) {
          ancestors.forEach((ancId) => {
            delete next[ancId];
          });
        }
        return next;
      });

      if (autoScrollTimerRef.current) clearTimeout(autoScrollTimerRef.current);

      autoScrollTimerRef.current = setTimeout(() => {
        requestAnimationFrame(() => {
          const container = previewScrollContainerRef.current;
          if (!container) return;

          if (scrollToTopEdge) {
            container.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }

          const targetEl =
            document.getElementById(`preview-node-${targetNodeId}`) ||
            document.getElementById(`preview-node-${baseBlockId}`) ||
            (fallbackBlockId
              ? document.getElementById(`preview-node-${fallbackBlockId}`)
              : null);

          if (targetEl) {
            const containerRect = container.getBoundingClientRect();
            const targetRect = targetEl.getBoundingClientRect();
            const currentScrollTop = container.scrollTop;
            const offsetInsideContainer = targetRect.top - containerRect.top;
            const desiredScrollTop = Math.max(
              0,
              currentScrollTop + offsetInsideContainer - 28
            );
            container.scrollTo({ top: desiredScrollTop, behavior: "smooth" });
          }
        });
      }, 65);
    },
    [autoSyncPreviewScroll, previewStage, contentBlocks]
  );

  const togglePreviewCollapse = useCallback((nodeId: string) => {
    setPreviewCollapsedNodes((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  }, []);

  const toggleEditorCollapse = useCallback((nodeId: string) => {
    setCollapsedBlocks((prev) => ({
      ...prev,
      [nodeId]: !prev[nodeId],
    }));
  }, []);

  const createDefaultBlock = useCallback((type: BlockType): ContentBlock => {
    const id = generateId();
    switch (type) {
      case "cp_tp":
        return {
          id,
          type: "cp_tp",
          headingCode: "A",
          title: "Identitas dan Tujuan Pembelajaran",
          cpMainLabel: "1. Elemen CP Utama",
          cpMain: "Bergaya Hidup Aktif",
          cpSupportLabel: "2. Elemen Pendukung",
          cpSupport: "Terampil Bergerak dan Memilih Hidup yang Menyehatkan",
          learningFocusLabel: "3. Fokus Pembelajaran",
          learningFocus: "",
          objectivesHeader:
            "4. Tujuan Pembelajaran — Setelah mempelajari unit ini, peserta didik diharapkan mampu:",
          objectivesStyle: "alpha_lower",
          objectivesList: ["", ""],
          operationalNote: "",
          value: "",
        };
      case "section_container":
        return {
          id,
          type: "section_container",
          headingCode: "B",
          title: "",
          sectionSummary: "",
          value: "",
          children: [
            {
              id: generateId(),
              type: "topic_section",
              headingCode: "1",
              title: "",
              value: "",
              children: [
                { id: generateId(), type: "paragraph", title: "", value: "" },
              ],
            },
          ],
        };
      case "topic_section":
        return {
          id,
          type: "topic_section",
          headingCode: "1",
          title: "",
          value: "",
          children: [
            { id: generateId(), type: "paragraph", title: "", value: "" },
          ],
        };
      case "paragraph":
        return { id, type: "paragraph", title: "", value: "" };
      case "list":
        return ensureUnifiedListBlock({
          id,
          type: "list",
          headingCode: "",
          title: "",
          introText: "",
          listStyle: "alpha_lower",
          subPointStyle: "alpha_lower",
          subPoints: [
            {
              id: generateId(),
              code: "a.",
              title: "",
              text: "",
              extraParagraph: "",
              nestedPointStyle: "paren_number",
              nestedPoints: [],
              attachedBlocks: [],
            },
            {
              id: generateId(),
              code: "b.",
              title: "",
              text: "",
              extraParagraph: "",
              nestedPointStyle: "paren_number",
              nestedPoints: [],
              attachedBlocks: [],
            },
          ],
          listFooterNote: "",
          value: "",
        });
      case "callout":
        return ensureUnifiedCalloutBlock({
          id,
          type: "callout",
          highlightType: "pemantik",
          highlightCustomLabel: "Pertanyaan Pemantik",
          title: "Pertanyaan Pemantik",
          value: "",
          highlightPointStyle: "bullet",
          highlightPoints: [],
          highlightFooterText: "",
        });
      case "figure":
        return {
          id,
          type: "figure",
          overline: "",
          title: "",
          imageUrl: "",
          caption: "",
          imageSource: "",
          conclusionText: "",
          value: "",
        };
      case "table":
        return {
          id,
          type: "table",
          headingCode: "",
          tableTitle: "",
          tableSource: "",
          hasCategoryFilter: false,
          value: "",
          tableVariants: [
            {
              id: generateId(),
              label: "Tabel 1",
              headers: ["Kolom 1", "Kolom 2", "Kolom 3"],
              rows: [["", "", ""]],
              summaryText: "",
              summaryBadge: "",
            },
          ],
        };
      case "formula":
        return {
          id,
          type: "formula",
          headingCode: "",
          overline: "Rumus & Simulasi Perhitungan",
          title: "",
          formulaMode: "fraction",
          formulaLeft: "IMT",
          formulaNumerator: "Berat Badan (kg)",
          formulaDenominator: "Tinggi Badan (m) × Tinggi Badan (m)",
          formulaLinearExpr: "Skor Total TKJI = N1 + N2 + N3 + N4 + N5",
          formulaCaseTitle: "Langkah Perhitungan:",
          formulaSteps: [
            { label: "Langkah 1", expression: "" },
            { label: "Langkah 2", expression: "" },
          ],
          formulaResultLabel: "Hasil Akhir:",
          formulaResult: "",
          formulaCategoryBadge: "",
          value: "",
        };
      case "procedure":
        return {
          id,
          type: "procedure",
          headingCode: "1",
          procCode: "1",
          title: "",
          imageUrl: "",
          imageSource: "",
          procPurposeLabel: "a. Tujuan",
          procPurpose: "",
          procToolsLabel: "b. Alat & Fasilitas",
          procTools: "",
          procStepsHeader: "Langkah Pelaksanaan:",
          procSteps: [
            { label: "1. Persiapan", text: "" },
            { label: "2. Pelaksanaan", text: "" },
          ],
          procMistakesLabel: "Kesalahan yang Perlu Dihindari:",
          procMistakes: "",
          procVariationsLabel: "Variasi untuk Pemula:",
          procBeginnerVariations: "",
          value: "",
        };
      case "case_study":
        return {
          id,
          type: "case_study",
          headingCode: "",
          title: "Studi Kasus Perbandingan",
          caseSubjectALabel: "Siswa A",
          caseSubjectBLabel: "Siswa B",
          caseRows: [
            { aspect: "", subjectA: "", subjectB: "" },
            { aspect: "", subjectA: "", subjectB: "" },
          ],
          caseKeyTakeawayLabel: "Kesimpulan Studi Kasus:",
          caseKeyTakeaway: "",
          value: "",
        };
      case "learning_activity":
        return {
          id,
          type: "learning_activity",
          headingCode: "H",
          title: "Aktivitas Pembelajaran",
          activityOptionATitle: "Pilihan A — Praktik Sederhana (Opsional)",
          activityOptionAText: "",
          activityOptionBTitle: "Pilihan B — Analisis Kasus Tanpa Praktik",
          activityOptionBText: "",
          activityNote: "",
          value: "",
        };
      case "fitt_simulator":
        return {
          id,
          type: "fitt_simulator",
          headingCode: "",
          overline: "Simulasi Prinsip FITT",
          title: "Simulasi Menyusun Strategi FITT",
          fittFrequencies: [2, 3, 4],
          fittIntensities: ["Ringan", "Sedang", "Berat"],
          fittDurations: [10, 15, 20],
          fittTypes: ["Jalan cepat", "Jogging ringan", "Bersepeda"],
          value: "",
        };
      case "tempo_simulator":
        return {
          id,
          type: "tempo_simulator",
          headingCode: "",
          simulatorTitle: "Grafik Progresi Durasi Aktivitas",
          simulatorFootnote: "",
          value: "",
          tempoMethods: [
            {
              id: generateId(),
              name: "Progresi Durasi",
              steps: [
                { label: "Minggu 1 (10m)", level: 1 },
                { label: "Minggu 2 (12m)", level: 2 },
                { label: "Minggu 3 (15m)", level: 2 },
                { label: "Minggu 4 (18m)", level: 3 },
              ],
            },
          ],
        };
      case "reflection":
        return {
          id,
          type: "reflection",
          headingCode: "I",
          title: "Refleksi Pemahaman",
          reflectionPrompt: "",
          reflectionGuideLabel: "Panduan Refleksi:",
          reflectionGuide: "",
          reflectionSampleAnswer: "",
          value: "",
        };
      case "quiz":
        return {
          id,
          type: "quiz",
          headingCode: "J",
          title: "Asesmen Formatif",
          question: "",
          options: [
            { key: "A", text: "" },
            { key: "B", text: "" },
            { key: "C", text: "" },
            { key: "D", text: "" },
          ],
          correctOption: "C",
          explanation: "",
          value: "",
        };
      case "glossary":
        return {
          id,
          type: "glossary",
          headingCode: "L",
          title: "Glosarium",
          value: "",
          glossaryItems: [{ term: "", definition: "" }],
        };
      case "collapsible":
        return {
          id,
          type: "collapsible",
          headingCode: "",
          title: "Rincian Tahapan",
          value: "",
          collapsibleItems: [{ label: "Tahap 1", text: "" }],
        };
      case "video":
        return {
          id,
          type: "video",
          headingCode: "",
          title: "",
          videoUrl: "",
          value: "",
        };
      default:
        return { id, type: "paragraph", title: "", value: "" };
    }
  }, []);

  // ==========================================================================
  // 5. DATA FETCHING, CACHE & CRUD SUPABASE
  // ==========================================================================
  const fetchMaterials = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const [matRes, refRes, progRes, videoRes] = await Promise.all([
          supabase
            .from("master_materials")
            .select("*")
            .order("grade_level", { ascending: true })
            .order("order_index", { ascending: true })
            .order("created_at", { ascending: true }),
          supabase
            .from("student_reflections")
            .select("id, unit_name, score, grade, material_id"),
          supabase
            .from("student_material_progress")
            .select("id, material_id, status"),
          supabase
            .from("master_practice_videos")
            .select(
              "id, category, title, video_url, duration_label, technique_steps, common_mistakes"
            )
            .order("category", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);
        if (matRes.error) throw matRes.error;
        setAllMaterials(matRes.data || []);
        setAllReflections(refRes.data || []);
        setAllProgress(progRes.data || []);
        setPracticeVideos(videoRes.data || []);

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Pustaka Materi Disinkronkan",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (error: any) {
        triggerDynamicIsland(
          "Gagal Menarik Data Materi",
          error?.message || "Periksa koneksi database.",
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    if (viewMode === "list") fetchMaterials(false);
  }, [viewMode, fetchMaterials]);

  const materials = useMemo(() => {
    const arr = allMaterials.filter((m) => {
      if (Number(m.grade_level) !== Number(activeGrade)) return false;
      if (!studioSearchQuery.trim()) return true;
      const q = studioSearchQuery.toLowerCase();
      return (
        String(m.unit_name || "").toLowerCase().includes(q) ||
        String(m.trigger_question || "").toLowerCase().includes(q)
      );
    });
    return arr.sort((a, b) => {
      const orderA = a.order_index || 0;
      const orderB = b.order_index || 0;
      if (orderA !== orderB && orderA > 0 && orderB > 0) return orderA - orderB;
      const nA = a.unit_name?.toLowerCase() || "";
      const nB = b.unit_name?.toLowerCase() || "";
      const numA = parseInt(nA.match(/\d+/)?.[0] || "0", 10);
      const numB = parseInt(nB.match(/\d+/)?.[0] || "0", 10);
      if (numA !== numB) return numA - numB;
      return nA.localeCompare(nB);
    });
  }, [allMaterials, activeGrade, studioSearchQuery]);

  const parsedMaterialsCache = useMemo(() => {
    const cache: Record<
      string,
      { blocks: ContentBlock[]; totalParts: number; chapters: number }
    > = {};
    allMaterials.forEach((mat) => {
      let rawParsed: ContentBlock[] | null = null;
      if (mat?.content_blocks) {
        if (
          Array.isArray(mat.content_blocks) &&
          mat.content_blocks.length > 0
        ) {
          rawParsed = mat.content_blocks;
        } else if (typeof mat.content_blocks === "string") {
          try {
            const parsedJson = JSON.parse(mat.content_blocks);
            if (Array.isArray(parsedJson) && parsedJson.length > 0)
              rawParsed = parsedJson;
          } catch {}
        }
      }
      if (!rawParsed) {
        const fromMarker = decodeBlocksFromMarker(mat?.content_text || "");
        rawParsed =
          fromMarker && fromMarker.length > 0
            ? fromMarker
            : [createDefaultBlock("cp_tp"), createDefaultBlock("reflection")];
      }
      const normalized = rawParsed.map(ensureNormalizedBlockTree);
      cache[mat.id] = {
        blocks: normalized,
        totalParts: countTotalBlocksRecursive(normalized),
        chapters: normalized.filter((b) => b.type === "section_container")
          .length,
      };
    });
    return cache;
  }, [allMaterials, createDefaultBlock]);

  const parseMaterialToBlocks = useCallback(
    (mat: any): ContentBlock[] => {
      if (!mat) return [];
      if (mat.id && parsedMaterialsCache[mat.id]) {
        return parsedMaterialsCache[mat.id].blocks;
      }
      return [createDefaultBlock("cp_tp"), createDefaultBlock("reflection")];
    },
    [parsedMaterialsCache, createDefaultBlock]
  );

  const activePreviewMaterialInList = useMemo(() => {
    if (materials.length === 0) return null;
    if (selectedListMaterialId) {
      const found = materials.find((m) => m.id === selectedListMaterialId);
      if (found) return found;
    }
    return materials[0];
  }, [materials, selectedListMaterialId]);

  const handleSelectMaterialForLivePreview = useCallback(
    (mat: any, openDetailInsidePhone = true) => {
      setSelectedListMaterialId(mat.id);
      if (viewMode === "list") {
        setUnitName(mat.unit_name || "");
        setImageUrl(mat.image_url || "");
        setMediaUrl(mat.media_url || "");
        setTriggerQuestion(mat.trigger_question || "");
        setContentBlocks(parseMaterialToBlocks(mat));
        setPreviewStage(openDetailInsidePhone ? "detail" : "overview");
        setPreviewSectionFilter("all");
        setPhoneActiveLabel(
          openDetailInsidePhone
            ? mat.unit_name?.split(":")[0] || "Isi Materi"
            : `Kelas ${mat.grade_level}`
        );
      }
    },
    [viewMode, parseMaterialToBlocks]
  );

  useEffect(() => {
    if (viewMode === "list" && activePreviewMaterialInList) {
      setUnitName(activePreviewMaterialInList.unit_name || "");
      setImageUrl(activePreviewMaterialInList.image_url || "");
      setMediaUrl(activePreviewMaterialInList.media_url || "");
      setTriggerQuestion(activePreviewMaterialInList.trigger_question || "");
      setContentBlocks(parseMaterialToBlocks(activePreviewMaterialInList));
    }
  }, [viewMode, activePreviewMaterialInList, parseMaterialToBlocks]);

  // ==========================================================================
  // 6. MANIPULASI REKURSIF UNIVERSAL BLOCK TREE + UNGGAH GAMBAR
  // ==========================================================================
  const updateSingleBlockTree = useCallback(
    (
      b: ContentBlock,
      targetId: string,
      patch: Partial<ContentBlock>
    ): ContentBlock => {
      if (b.id === targetId) {
        const merged = { ...b, ...patch };
        if (merged.type === "list") return ensureUnifiedListBlock(merged);
        if (merged.type === "callout") return ensureUnifiedCalloutBlock(merged);
        return merged;
      }

      let changed = false;
      let nextChildren = b.children;
      if (Array.isArray(b.children) && b.children.length > 0) {
        nextChildren = b.children.map((child) => {
          const updatedChild = updateSingleBlockTree(child, targetId, patch);
          if (updatedChild !== child) changed = true;
          return updatedChild;
        });
      }

      let nextSubPoints = b.subPoints;
      if (Array.isArray(b.subPoints) && b.subPoints.length > 0) {
        nextSubPoints = b.subPoints.map((sp) => {
          if (
            !Array.isArray(sp.attachedBlocks) ||
            sp.attachedBlocks.length === 0
          )
            return sp;
          let spChanged = false;
          const nextAttached = sp.attachedBlocks.map((ab) => {
            const updatedAB = updateSingleBlockTree(ab, targetId, patch);
            if (updatedAB !== ab) spChanged = true;
            return updatedAB;
          });
          if (spChanged) {
            changed = true;
            return { ...sp, attachedBlocks: nextAttached };
          }
          return sp;
        });
      }

      if (changed) {
        return { ...b, children: nextChildren, subPoints: nextSubPoints };
      }
      return b;
    },
    []
  );

  const updateBlock = useCallback(
    (
      id: string,
      patch: Partial<ContentBlock>,
      customLabel?: string,
      targetSubNodeId?: string
    ) => {
      setContentBlocks((prev) =>
        prev.map((b) => updateSingleBlockTree(b, id, patch))
      );
      scrollPreviewToBlock(targetSubNodeId || id, id, false, customLabel);
    },
    [updateSingleBlockTree, scrollPreviewToBlock]
  );

  const modifyContainerChildrenRecursive = useCallback(
    (
      blocks: ContentBlock[],
      containerId: string,
      updater: (children: ContentBlock[]) => ContentBlock[]
    ): ContentBlock[] => {
      return blocks.map((b) => {
        if (b.id === containerId) {
          return { ...b, children: updater(b.children || []) };
        }
        if (Array.isArray(b.children) && b.children.length > 0) {
          return {
            ...b,
            children: modifyContainerChildrenRecursive(
              b.children,
              containerId,
              updater
            ),
          };
        }
        return b;
      });
    },
    []
  );

  const handleUniversalInsertToContainer = (
    containerId: string,
    catalogItem: (typeof UNIVERSAL_INSERT_CATALOG)[number]
  ) => {
    const newChild = createDefaultBlock(catalogItem.blockType);
    setContentBlocks((prev) =>
      modifyContainerChildrenRecursive(prev, containerId, (children) => {
        if (newChild.type === "topic_section") {
          const existingSubCount = children.filter(
            (c) => c.type === "topic_section"
          ).length;
          newChild.headingCode = String(existingSubCount + 1);
        }
        return [...children, newChild];
      })
    );
    setCollapsedBlocks((prev) => ({
      ...prev,
      [containerId]: false,
      [newChild.id]: false,
    }));
    setOpenUniversalPickerId(null);
    scrollPreviewToBlock(
      newChild.id,
      containerId,
      false,
      catalogItem.shortLabel.replace("+ ", "")
    );
  };

  const handleUniversalInsertToPointItem = (
    listBlock: ContentBlock,
    subPointId: string,
    catalogItem: (typeof UNIVERSAL_INSERT_CATALOG)[number]
  ) => {
    const attachedBlk = createDefaultBlock(catalogItem.blockType);
    const normList = ensureUnifiedListBlock(listBlock);
    const nextSps = (normList.subPoints || []).map((sp) => {
      if (sp.id !== subPointId) return sp;
      return {
        ...sp,
        attachedBlocks: [...(sp.attachedBlocks || []), attachedBlk],
      };
    });

    setCollapsedBlocks((prev) => ({
      ...prev,
      [subPointId]: false,
      [attachedBlk.id]: false,
    }));
    updateBlock(
      listBlock.id,
      { subPoints: nextSps },
      catalogItem.shortLabel.replace("+ ", ""),
      attachedBlk.id
    );
    setOpenUniversalPickerId(null);
  };

  const moveChildInContainer = (
    containerId: string,
    childIdx: number,
    direction: "up" | "down"
  ) => {
    setContentBlocks((prev) =>
      modifyContainerChildrenRecursive(prev, containerId, (children) => {
        const targetIdx = direction === "up" ? childIdx - 1 : childIdx + 1;
        if (targetIdx < 0 || targetIdx >= children.length) return children;
        const copy = [...children];
        const temp = copy[childIdx];
        copy[childIdx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return copy;
      })
    );
  };

  const duplicateChildInContainer = (containerId: string, childIdx: number) => {
    let duplicatedId = "";
    setContentBlocks((prev) =>
      modifyContainerChildrenRecursive(prev, containerId, (children) => {
        const cloned: ContentBlock = JSON.parse(
          JSON.stringify(children[childIdx])
        );
        cloned.id = generateId();
        duplicatedId = cloned.id;
        const copy = [...children];
        copy.splice(childIdx + 1, 0, cloned);
        return copy;
      })
    );
    if (duplicatedId) scrollPreviewToBlock(duplicatedId, containerId);
  };

  const removeChildFromContainer = (containerId: string, childId: string) => {
    setContentBlocks((prev) =>
      modifyContainerChildrenRecursive(prev, containerId, (children) =>
        children.filter((c) => c.id !== childId)
      )
    );
  };

  const uploadFileToSupabase = async (file: File): Promise<string | null> => {
    triggerDynamicIsland(
      "Mengunggah Gambar...",
      "Mengirim berkas ke storage publik edufit_media.",
      "info"
    );
    try {
      const cleanExt = (file.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      const filePath = `materi/${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 8)}.${cleanExt}`;
      const { error: uploadError } = await supabase.storage
        .from("edufit_media")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type || "image/jpeg",
        });
      if (uploadError) {
        const compressedDataUrl = await compressImageToDataUrl(file);
        triggerDynamicIsland(
          "Gambar Terpasang (WebP)",
          "Storage publik tidak merespons, gambar disimpan terkompresi.",
          "success"
        );
        return compressedDataUrl;
      }
      const { data } = supabase.storage
        .from("edufit_media")
        .getPublicUrl(filePath);
      triggerDynamicIsland(
        "Gambar Terunggah ke HTTPS",
        "Gambar siap tampil tajam di Web & aplikasi HP siswa.",
        "success"
      );
      return data.publicUrl;
    } catch {
      const compressedDataUrl = await compressImageToDataUrl(file);
      triggerDynamicIsland(
        "Gambar Terpasang",
        "Gambar berhasil dikompresi ke format WebP.",
        "success"
      );
      return compressedDataUrl;
    }
  };

  const handleHeroImageFile = async (file?: File) => {
    if (!file) return;
    setIsUploadingHero(true);
    const url = await uploadFileToSupabase(file);
    if (url) {
      setImageUrl(url);
      scrollPreviewToBlock("hero-cover", undefined, true, "Sampul Materi");
    }
    setIsUploadingHero(false);
  };

  const handleBlockFigureUpload = async (blockId: string, file?: File) => {
    if (!file) return;
    setUploadingBlockId(blockId);
    const url = await uploadFileToSupabase(file);
    if (url) updateBlock(blockId, { imageUrl: url }, "Gambar Materi");
    setUploadingBlockId(null);
  };

  const handleSubPointImageUpload = async (
    listBlock: ContentBlock,
    spId: string,
    file?: File
  ) => {
    if (!file) return;
    setUploadingBlockId(`${listBlock.id}_${spId}`);
    const url = await uploadFileToSupabase(file);
    if (url) {
      const normList = ensureUnifiedListBlock(listBlock);
      const nextSps = (normList.subPoints || []).map((sp) =>
        sp.id === spId ? { ...sp, imageUrl: url } : sp
      );
      updateBlock(
        listBlock.id,
        { subPoints: nextSps },
        "Gambar Poin",
        `${spId}-subnode-img`
      );
    }
    setUploadingBlockId(null);
  };

  const renderCleanImageUploader = (
    uniqueKey: string,
    currentUrl: string | undefined,
    onUrlChange: (newUrl: string) => void,
    onFileSelected: (file?: File) => void,
    isUploadingNow: boolean,
    placeholderLabel = "Unggah Gambar / Infografis"
  ) => {
    const hasImage = Boolean(currentUrl && currentUrl.trim() !== "");
    const isRelativeWebOnly = Boolean(
      currentUrl && currentUrl.trim().startsWith("/")
    );

    return (
      <div key={uniqueKey} className="space-y-2">
        {hasImage ? (
          <div className="p-2.5 rounded-2xl border border-hairline edufit-surface-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                onClick={() => setZoomedImageUrl(currentUrl || null)}
                className="w-14 h-14 rounded-xl overflow-hidden bg-[var(--role-panel-bg)] border border-hairline cursor-zoom-in shrink-0 flex items-center justify-center relative"
              >
                <img
                  src={currentUrl}
                  alt="Pratinjau"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                  className="w-full h-full object-cover"
                />
                <ImageIcon
                  size={16}
                  className="text-[var(--role-panel-accent)] absolute -z-1"
                />
              </div>
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[9.5px] font-bold ${
                    isRelativeWebOnly ? "badge-tint-rose" : "badge-tint-role"
                  }`}
                >
                  <Check size={10} />{" "}
                  {isRelativeWebOnly
                    ? "Path Lokal Web (Ganti ke Unggah)"
                    : "Terpasang HTTPS"}
                </span>
                <p className="text-xs font-bold truncate mt-0.5">
                  {getFriendlyImageName(currentUrl)}
                </p>
                <span className="text-[10px] opacity-60 block">
                  {isRelativeWebOnly
                    ? "Unggah file gambar agar tampil di aplikasi HP siswa"
                    : "Tersinkron ke HP siswa · Klik gambar untuk perbesar"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <label className="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer btn-role-primary flex items-center gap-1.5">
                <UploadCloud size={13} />
                <span>{isUploadingNow ? "Mengunggah..." : "Ganti"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFileSelected(e.target.files?.[0])}
                />
              </label>
              <button
                type="button"
                onClick={() => onUrlChange("")}
                className="p-2 rounded-xl badge-tint-rose cursor-pointer"
                title="Hapus Gambar"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-2xl border border-dashed border-hairline edufit-surface-subtle flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--role-panel-bg)] text-[var(--role-panel-accent)] flex items-center justify-center shrink-0">
                <ImageIcon size={16} />
              </div>
              <div>
                <span className="text-xs font-bold block">
                  {placeholderLabel}
                </span>
                <span className="text-[10.5px] opacity-60 block">
                  Unggah gambar (JPG/PNG/WebP) ke HTTPS agar tampil di HP siswa
                </span>
              </div>
            </div>

            <label className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer btn-role-primary flex items-center gap-1.5">
              <UploadCloud size={13} />
              <span>{isUploadingNow ? "Mengunggah..." : "Pilih Gambar"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onFileSelected(e.target.files?.[0])}
              />
            </label>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 7. PRESET CONTOH KELAS 10, 11, & 12 (BEBAS PATH LOKAL) + IMPOR WORD
  // ==========================================================================
  const applySingleClassPreset = (targetGrade: 10 | 11 | 12) => {
    setActiveGrade(targetGrade);
    // Kosongkan imageUrl agar admin mengunggah sampul HTTPS publik yang valid di mobile
    setImageUrl("");

    if (targetGrade === 10) {
      const title =
        "Unit 1: Konsep Dasar Kebugaran Jasmani dan Keselamatan Aktivitas Fisik";
      const refl =
        "Mengapa dua siswa dengan jumlah nilai TKJI yang sama belum tentu membutuhkan prioritas latihan yang sama?";
      setUnitName(title);
      setTriggerQuestion(refl);

      const cp: ContentBlock = {
        ...createDefaultBlock("cp_tp"),
        headingCode: "A",
        title: "Identitas dan Tujuan Pembelajaran",
        learningFocus:
          "Memahami konsep dasar kebugaran jasmani, mengenali komponen kebugaran terkait kesehatan dan keterampilan, mengidentifikasi faktor yang memengaruhi kebugaran, serta mengevaluasi prinsip keselamatan aktivitas fisik.",
        objectivesStyle: "alpha_lower",
        objectivesList: [
          "Menjelaskan pengertian kebugaran jasmani dan manfaatnya bagi kesehatan serta kehidupan sehari-hari.",
          "Membedakan komponen kebugaran terkait kesehatan dan keterampilan.",
          "Mengidentifikasi karakteristik dan contoh aktivitas yang berkaitan dengan setiap komponen kebugaran.",
          "Menganalisis hubungan kebugaran jasmani dengan kemampuan melakukan aktivitas sehari-hari.",
          "Mengidentifikasi faktor-faktor yang memengaruhi kebugaran jasmani.",
          "Menjelaskan prinsip keselamatan sebelum, selama, dan setelah aktivitas fisik.",
        ],
        operationalNote:
          "Tujuan tersebut merupakan rumusan operasional EduFit selaras Capaian Pembelajaran Fase E.",
      };

      const babB: ContentBlock = {
        id: generateId(),
        type: "section_container",
        headingCode: "B",
        title: "Pengantar: Mengapa Setiap Orang Memiliki Kebugaran Berbeda?",
        sectionSummary: "",
        value: "",
        children: [
          {
            id: generateId(),
            type: "paragraph",
            title: "",
            value:
              "Bayangkan tiga siswa kelas X mengikuti kegiatan olahraga di sekolah. Andi mampu berlari cepat, tetapi mudah lelah ketika melakukan jogging cukup lama. Budi mampu berjalan cepat atau jogging lebih lama, tetapi kesulitan melakukan latihan kekuatan tubuh bagian atas.\n\nApakah salah satu dari ketiganya pasti memiliki kebugaran paling baik? Belum tentu. Ketiganya memiliki kemampuan yang berbeda pada komponen kebugaran tertentu.",
          },
          ensureUnifiedCalloutBlock({
            id: generateId(),
            type: "callout",
            highlightType: "pemantik",
            highlightCustomLabel: "Pertanyaan Pemantik",
            value:
              "Mengapa seorang siswa yang mampu melakukan banyak push-up belum tentu mampu berlari dalam waktu lama?",
            highlightFooterText:
              "Untuk menjawab pertanyaan tersebut, kita perlu memahami konsep dan komponen kebugaran jasmani.",
          }),
        ],
      };

      const babC: ContentBlock = {
        id: generateId(),
        type: "section_container",
        headingCode: "C",
        title: "Pengertian dan Manfaat Kebugaran Jasmani",
        sectionSummary: "",
        value: "",
        children: [
          {
            id: generateId(),
            type: "topic_section",
            headingCode: "1",
            title: "Apa itu kebugaran jasmani?",
            value: "",
            children: [
              {
                id: generateId(),
                type: "paragraph",
                title: "",
                value:
                  "Kebugaran jasmani (physical fitness) merupakan kemampuan tubuh memenuhi tuntutan aktivitas fisik secara efektif, dengan kapasitas yang memadai untuk melakukan kegiatan sehari-hari.",
              },
            ],
          },
          {
            id: generateId(),
            type: "topic_section",
            headingCode: "2",
            title:
              "Perbedaan aktivitas fisik, latihan fisik, dan kebugaran jasmani",
            value: "",
            children: [
              {
                ...createDefaultBlock("table"),
                tableTitle: "Perbandingan Tiga Konsep Dasar",
                tableSource: "Sumber: EduFit PJOK",
                tableVariants: [
                  {
                    id: generateId(),
                    label: "Konsep",
                    headers: ["Istilah", "Pengertian", "Contoh"],
                    rows: [
                      [
                        "Aktivitas Fisik",
                        "Gerakan tubuh yang dihasilkan otot rangka dan membutuhkan pengeluaran energi.",
                        "Berjalan, bermain, bersepeda",
                      ],
                      [
                        "Latihan Fisik",
                        "Aktivitas fisik yang direncanakan, terstruktur, dan dilakukan untuk mengembangkan kebugaran.",
                        "Jogging teratur, latihan kekuatan",
                      ],
                      [
                        "Kebugaran Jasmani",
                        "Kemampuan atau karakteristik fisik yang mendukung pelaksanaan aktivitas.",
                        "Daya tahan, kekuatan, kelenturan",
                      ],
                    ],
                    summaryText:
                      "Tips EduFit: Latihan fisik terstruktur secara rutin akan meningkatkan kebugaran jasmanimu.",
                    summaryBadge: "",
                  },
                ],
              },
            ],
          },
        ],
      };

      const reflBlock: ContentBlock = {
        ...createDefaultBlock("reflection"),
        headingCode: "I",
        title: "Refleksi",
        reflectionPrompt: refl,
      };

      const quizBlock: ContentBlock = {
        ...createDefaultBlock("quiz"),
        headingCode: "J",
        title: "Formatif Unit 1",
        question:
          "Dua siswa memperoleh total nilai TKJI sama, tetapi nilai tiap butir berbeda. Kesimpulan paling tepat adalah...",
        options: [
          { key: "A", text: "Kemampuan seluruh komponennya pasti sama." },
          { key: "B", text: "Keduanya harus melakukan latihan identik." },
          {
            key: "C",
            text: "Kebutuhan peningkatan kebugaran dapat berbeda karena profil komponennya berbeda.",
          },
          { key: "D", text: "Total nilai TKJI tidak mempunyai manfaat." },
        ],
        correctOption: "C",
        explanation:
          "Kunci: C. Total nilai menunjukkan kategori umum, sedangkan profil per butir membantu mengidentifikasi kebutuhan.",
      };

      const rangkumanBlock = ensureUnifiedListBlock({
        ...createDefaultBlock("list"),
        headingCode: "K",
        title: "Rangkuman",
        listStyle: "number",
        subPointStyle: "number",
        items: [
          "Kebugaran jasmani merupakan sekumpulan kemampuan fisik yang mendukung aktivitas sehari-hari secara efektif.",
          "Aktivitas fisik, latihan fisik, dan kebugaran jasmani merupakan tiga konsep berbeda.",
          "Kebugaran terkait kesehatan meliputi daya tahan kardiorespirasi, kekuatan otot, daya tahan otot, kelenturan, dan komposisi tubuh.",
        ],
      });

      setContentBlocks([cp, babB, babC, reflBlock, quizBlock, rangkumanBlock]);
    } else if (targetGrade === 12) {
      const title =
        "Unit 1: Analisis Kondisi Kebugaran Awal (Evaluasi Fisik & TKJI)";
      const refl =
        "Mengapa analisis kondisi kebugaran awal penting sebelum menyusun program latihan?";
      setUnitName(title);
      setTriggerQuestion(refl);

      const cp: ContentBlock = {
        ...createDefaultBlock("cp_tp"),
        headingCode: "A",
        title: "Identitas dan Arah Pembelajaran",
        learningFocus:
          "Unit ini membahas analisis kondisi kebugaran jasmani awal melalui pemahaman dan interpretasi hasil Tes Kebugaran Jasmani Indonesia (TKJI), membedakan hasil pengukuran mentah dengan nilai dan skor total, serta mengidentifikasi kemampuan fisik yang perlu dikembangkan.",
        objectivesStyle: "alpha_lower",
        objectivesList: [
          "Menjelaskan pengertian dan pentingnya analisis kondisi kebugaran awal sebelum menyusun program latihan.",
          "Mengidentifikasi komponen kebugaran jasmani yang diukur melalui Tes Kebugaran Jasmani Indonesia (TKJI).",
          "Membedakan hasil pengukuran mentah, nilai setiap item, dan skor total TKJI.",
          "Menyusun kesimpulan dan rekomendasi awal kebutuhan latihan berdasarkan hasil analisis kondisi kebugaran.",
        ],
        operationalNote:
          "Rumusan operasional EduFit selaras Capaian Pembelajaran Fase F.",
      };

      const babB: ContentBlock = {
        id: generateId(),
        type: "section_container",
        headingCode: "B",
        title: "Mengapa Kondisi Kebugaran Awal Perlu Dianalisis?",
        sectionSummary: "",
        value: "",
        children: [
          ensureUnifiedCalloutBlock({
            id: generateId(),
            type: "callout",
            highlightType: "pemantik",
            highlightCustomLabel: "Pertanyaan Pemantik",
            value: "",
            highlightPointStyle: "bullet",
            highlightPoints: [
              "Mengapa hasil tes kebugaran perlu dianalisis sebelum menyusun program latihan?",
              "Apakah dua siswa dengan skor total TKJI yang sama harus mengikuti program latihan yang sama?",
              "Mengapa nilai setiap item TKJI perlu diperhatikan, bukan hanya skor totalnya?",
            ],
          }),
        ],
      };

      const babC: ContentBlock = {
        id: generateId(),
        type: "section_container",
        headingCode: "C",
        title: "Pengertian dan Simulasi Skor TKJI",
        sectionSummary: "",
        value: "",
        children: [
          {
            id: generateId(),
            type: "topic_section",
            headingCode: "1",
            title: "Tujuan Analisis Kondisi Kebugaran Awal",
            value: "",
            children: [
              ensureUnifiedListBlock({
                id: generateId(),
                type: "list",
                headingCode: "",
                title: "",
                introText: "Analisis kondisi kebugaran awal bertujuan untuk:",
                listStyle: "alpha_lower",
                subPointStyle: "alpha_lower",
                items: [
                  "Mengetahui gambaran kemampuan fisik sebelum latihan.",
                  "Mengidentifikasi kemampuan yang relatif baik dan yang perlu dikembangkan.",
                  "Menentukan prioritas awal pengembangan kebugaran FITT.",
                ],
                value: "",
              }),
            ],
          },
          {
            ...createDefaultBlock("formula"),
            headingCode: "2",
            overline: "SIMULASI SKOR TKJI OTOMATIS EDUFIT",
            title: "Menghitung Skor Total TKJI (N1 + N2 + N3 + N4 + N5)",
            formulaMode: "tkji_calc",
            formulaResultLabel: "Rentang Skor Total:",
            formulaResult: "5 s/d 25",
            formulaCategoryBadge: "USIA 16–19 TAHUN",
          },
        ],
      };

      const reflBlock: ContentBlock = {
        ...createDefaultBlock("reflection"),
        headingCode: "I",
        title: "Refleksi Pembelajaran",
        reflectionPrompt: refl,
        reflectionSampleAnswer:
          "Hasil analisis memberikan gambaran objektif kekuatan dan kelemahan fisik sehingga program FITT tepat sasaran.",
      };

      const quizBlock: ContentBlock = {
        ...createDefaultBlock("quiz"),
        headingCode: "J",
        title: "Asesmen Formatif",
        question:
          "Seorang siswa memperoleh skor total TKJI 16 (Sedang) dengan nilai Pull-Up 2 dan Loncat Tegak 2, sementara lari 1.200m bernilai 5. Kesimpulan paling tepat adalah...",
        options: [
          {
            key: "A",
            text: "Siswa harus mengikuti program yang sama dengan semua siswa kategori Sedang.",
          },
          {
            key: "B",
            text: "Siswa memiliki kemampuan fisik sama baik pada seluruh pos.",
          },
          {
            key: "C",
            text: "Siswa perlu memprioritaskan pengembangan kekuatan otot lengan dan daya ledak tungkai.",
          },
          {
            key: "D",
            text: "Siswa tidak memerlukan latihan lagi.",
          },
        ],
        correctOption: "C",
        explanation:
          "Jawaban C benar karena dua komponen dengan skor terendah (2) menjadi prioritas utama program FITT.",
      };

      setContentBlocks([cp, babB, babC, reflBlock, quizBlock]);
    } else {
      const title =
        "Unit 1: Kebugaran Terkait Keterampilan dan Analisis Gerak Olahraga";
      const refl =
        "Bagaimana cara membedakan latihan yang berfokus pada kelincahan (agility) dengan latihan kecepatan lurus (sprint)?";
      setUnitName(title);
      setTriggerQuestion(refl);

      const cp: ContentBlock = {
        ...createDefaultBlock("cp_tp"),
        headingCode: "A",
        learningFocus:
          "Menganalisis kecepatan, kelincahan, keseimbangan, koordinasi, daya ledak (power), dan waktu reaksi dalam aktivitas keterampilan gerak.",
        objectivesList: [
          "Membedakan komponen kecepatan, kelincahan, keseimbangan, koordinasi, daya ledak, dan waktu reaksi.",
          "Menafsirkan hasil pengamatan gerak untuk menentukan perbaikan teknik latihan.",
          "Mengevaluasi aktivitas keterampilan berdasarkan ketepatan, kontrol, dan keselamatan.",
        ],
      };

      const babB: ContentBlock = {
        id: generateId(),
        type: "section_container",
        headingCode: "B",
        title: "Komponen Kebugaran Terkait Keterampilan Gerak",
        sectionSummary: "",
        value: "",
        children: [
          {
            id: generateId(),
            type: "topic_section",
            headingCode: "1",
            title: "Enam Komponen Keterampilan Gerak",
            value: "",
            children: [
              {
                id: generateId(),
                type: "paragraph",
                title: "",
                value:
                  "Komponen kebugaran terkait keterampilan mendukung kemampuan melakukan gerakan olahraga secara cepat, tangkas, dan terkendali.",
              },
            ],
          },
          {
            ...createDefaultBlock("procedure"),
            headingCode: "2",
            procCode: "2",
            title: "Prosedur Tes Loncat Tegak (Vertical Jump)",
            procPurpose:
              "Mengukur daya ledak (power) otot tungkai melalui selisih raihan loncatan dan raihan awal.",
            procMistakes:
              "Mencatat tinggi sentuhan loncatan tanpa mengurangi tinggi raihan awal berdiri.",
            procBeginnerVariations:
              "Latihan squat jump bertahap dengan pendaratan dua kaki mengeper.",
          },
        ],
      };

      const reflBlock: ContentBlock = {
        ...createDefaultBlock("reflection"),
        headingCode: "C",
        reflectionPrompt: refl,
      };

      setContentBlocks([cp, babB, reflBlock]);
    }

    triggerDynamicIsland(
      `Template Kelas ${targetGrade} Dimuat`,
      "Unggah gambar sampul melalui tombol Pilih Gambar agar tampil di HP siswa.",
      "success"
    );
  };

  const handleSmartWordDocumentImport = (overrideRawText?: string) => {
    const raw = (
      overrideRawText !== undefined ? overrideRawText : rawWordDocumentText
    ).trim();
    if (!raw) {
      triggerDynamicIsland(
        "Teks Naskah Kosong",
        "Tempelkan teks naskah dari Word atau PDF terlebih dahulu.",
        "error"
      );
      return;
    }

    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let detectedUnitTitle = unitName;
    const cpTpBlock = createDefaultBlock("cp_tp");
    cpTpBlock.objectivesList = [];

    const generatedContainers: ContentBlock[] = [];
    let currentContainer: ContentBlock | null = null;
    let currentSubTopic: ContentBlock | null = null;

    const reflectionBlock = createDefaultBlock("reflection");
    const quizBlock = createDefaultBlock("quiz");
    const rangkumanBlock: ContentBlock = {
      ...createDefaultBlock("list"),
      headingCode: "K",
      title: "Rangkuman",
      listStyle: "number",
      subPointStyle: "number",
      subPoints: [],
      items: [],
    };
    const glossaryBlock: ContentBlock = {
      ...createDefaultBlock("glossary"),
      headingCode: "L",
      glossaryItems: [],
    };

    let parseMode:
      | "header"
      | "objectives"
      | "body"
      | "rangkuman"
      | "glosarium" = "header";

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const low = line.toLowerCase();

      if (i < 3 && (low.startsWith("unit ") || low.includes("kelas "))) {
        if (
          low.startsWith("unit ") &&
          lines[i + 1] &&
          !lines[i + 1].toLowerCase().includes("identitas") &&
          !lines[i + 1].toLowerCase().startsWith("a.")
        ) {
          detectedUnitTitle = `${line}: ${lines[i + 1]}`;
        } else if (low.startsWith("unit ")) {
          detectedUnitTitle = line;
        }
        continue;
      }

      if (low.includes("elemen cp utama")) {
        cpTpBlock.cpMain = line.split(":")[1]?.trim() || line;
        continue;
      }
      if (low.includes("elemen pendukung")) {
        cpTpBlock.cpSupport = line.split(":")[1]?.trim() || line;
        continue;
      }
      if (low.includes("fokus pembelajaran")) {
        cpTpBlock.learningFocus = line.split(":")[1]?.trim() || line;
        continue;
      }
      if (
        low.includes("tujuan pembelajaran") ||
        low.startsWith("setelah mempelajari unit")
      ) {
        parseMode = "objectives";
        continue;
      }

      const majorHeadingMatch = line.match(/^([B-R])\.\s*(.+)$/);
      if (majorHeadingMatch) {
        const secLetter = majorHeadingMatch[1];
        const secTitle = majorHeadingMatch[2].trim();
        const secLow = secTitle.toLowerCase();
        if (secLow.startsWith("rangkuman")) {
          rangkumanBlock.headingCode = secLetter;
          rangkumanBlock.title = secTitle;
          parseMode = "rangkuman";
          continue;
        }
        if (secLow.startsWith("glosarium")) {
          glossaryBlock.headingCode = secLetter;
          glossaryBlock.title = secTitle;
          parseMode = "glosarium";
          continue;
        }
        if (secLow.startsWith("refleksi")) {
          reflectionBlock.headingCode = secLetter;
          const nextLine = lines[i + 1] || "";
          if (nextLine) {
            reflectionBlock.reflectionPrompt = nextLine;
            setTriggerQuestion(nextLine);
          }
          continue;
        }
        parseMode = "body";
        if (currentContainer) generatedContainers.push(currentContainer);
        currentSubTopic = null;
        currentContainer = {
          id: generateId(),
          type: "section_container",
          headingCode: secLetter,
          title: secTitle,
          value: "",
          children: [],
        };
        continue;
      }

      if (parseMode === "objectives") {
        if (
          low.startsWith("tujuan tersebut merupakan") ||
          low.startsWith("catatan:")
        ) {
          cpTpBlock.operationalNote = line;
          parseMode = "body";
        } else {
          cpTpBlock.objectivesList?.push(
            line.replace(/^(\d+[\.\)]\s*|[a-zA-Z][\.\)]\s*|[-•]\s*)/, "")
          );
        }
        continue;
      }

      if (parseMode === "rangkuman") {
        rangkumanBlock.items?.push(
          line.replace(/^(\d+[\.\)]\s*|[-•]\s*)/, "")
        );
        continue;
      }

      if (parseMode === "glosarium") {
        const chunk = lines.slice(i).join("\n");
        const parsedGloss = parseBulkGlossaryFromText(chunk);
        if (parsedGloss.length > 0) glossaryBlock.glossaryItems = parsedGloss;
        break;
      }

      if (parseMode === "body") {
        const subNumMatch = line.match(/^(\d+)\.\s+(.+)$/);
        if (subNumMatch && line.length < 95) {
          const numStr = subNumMatch[1];
          const titleStr = subNumMatch[2].trim();
          if (!currentContainer) {
            currentContainer = {
              id: generateId(),
              type: "section_container",
              headingCode: "B",
              title: titleStr,
              value: "",
              children: [],
            };
          }
          currentSubTopic = {
            id: generateId(),
            type: "topic_section",
            headingCode: numStr,
            title: titleStr,
            value: "",
            children: [],
          };
          currentContainer.children = [
            ...(currentContainer.children || []),
            currentSubTopic,
          ];
          continue;
        }

        const targetHolder = currentSubTopic || currentContainer;
        if (targetHolder) {
          const childrenArr = targetHolder.children || [];
          const lastChild = childrenArr[childrenArr.length - 1];
          if (lastChild && lastChild.type === "paragraph") {
            lastChild.value = lastChild.value
              ? `${lastChild.value}\n\n${line}`
              : line;
          } else {
            childrenArr.push({
              id: generateId(),
              type: "paragraph",
              title: "",
              value: line,
            });
          }
          targetHolder.children = childrenArr;
        }
      }
    }

    if (currentContainer) generatedContainers.push(currentContainer);
    if (!cpTpBlock.objectivesList?.length) cpTpBlock.objectivesList = [""];
    if (!rangkumanBlock.items?.length) rangkumanBlock.items = [""];
    if (!glossaryBlock.glossaryItems?.length)
      glossaryBlock.glossaryItems = [{ term: "", definition: "" }];

    if (detectedUnitTitle) setUnitName(detectedUnitTitle);
    const finalImportedBlocks = [
      cpTpBlock,
      ...generatedContainers,
      createDefaultBlock("learning_activity"),
      reflectionBlock,
      quizBlock,
      ensureUnifiedListBlock(rangkumanBlock),
      glossaryBlock,
    ].map(ensureNormalizedBlockTree);

    setContentBlocks(finalImportedBlocks);
    setCollapsedBlocks({});
    setIsWordImporterOpen(false);
    setRawWordDocumentText("");
    if (viewMode === "list") {
      setEditingId(null);
      setPreviewStage("detail");
      setViewMode("form");
    }
    triggerDynamicIsland(
      "Naskah Berhasil Diimpor",
      "Seluruh bab, sub-bab, dan paragraf telah disusun otomatis.",
      "success"
    );
  };

  const ensureMandatoryReflectionBlock = (
    blocks: ContentBlock[],
    fallbackPrompt: string
  ): ContentBlock[] => {
    const copy = [...blocks].map(ensureNormalizedBlockTree);

    const existingCpTpIdx = copy.findIndex((b) => b.type === "cp_tp");
    if (existingCpTpIdx === -1) {
      copy.unshift({ ...createDefaultBlock("cp_tp"), headingCode: "A" });
    } else if (existingCpTpIdx > 0) {
      const [cpTpBlock] = copy.splice(existingCpTpIdx, 1);
      copy.unshift({ ...cpTpBlock, headingCode: cpTpBlock.headingCode ?? "A" });
    }

    const hasReflection = copy.some((b) => b.type === "reflection");
    if (!hasReflection) {
      copy.push({
        ...createDefaultBlock("reflection"),
        reflectionPrompt:
          fallbackPrompt.trim() ||
          "Tuliskan analisis dan refleksi pemahaman Anda setelah mempelajari unit ini:",
      });
    }
    return copy;
  };

  const compileSingleBlockToHTML = (b: ContentBlock): string => {
    let html = "";
    const val = b.value || "";
    if (b.type === "cp_tp") {
      html += `<p><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || ""
      }</strong></p>`;
    } else if (b.type === "section_container" || b.type === "topic_section") {
      html += `<section data-section-code="${b.headingCode || ""}">`;
      if (b.title?.trim())
        html += `<h2><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
          b.title
        }</strong></h2>`;
      (b.children || []).forEach((child) => {
        html += compileSingleBlockToHTML(child);
      });
      html += `</section>`;
    } else if (b.type === "reflection") {
      html += `<blockquote><strong>Refleksi:</strong> ${
        b.reflectionPrompt || val
      }</blockquote>`;
    } else if (b.title || val) {
      html += `<p><strong>${b.title || ""}</strong> ${val}</p>`;
    }
    return html;
  };

  const compileBlocksToHTML = (blocks: ContentBlock[]): string => {
    let html = "";
    blocks.forEach((b) => {
      html += compileSingleBlockToHTML(b);
    });
    const sanitizeImageInBlock = (blk: ContentBlock): ContentBlock => {
      const copy = { ...blk };
      if (copy.imageUrl?.startsWith("data:image")) copy.imageUrl = "";
      if (Array.isArray(copy.children)) {
        copy.children = copy.children.map(sanitizeImageInBlock);
      }
      return copy;
    };
    return html + encodeBlocksToMarker(blocks.map(sanitizeImageInBlock));
  };

  const openAddForm = () => {
    setEditingId(null);
    setUnitName("");
    setTriggerQuestion("");
    setMediaUrl("");
    setImageUrl("");

    const cpBlock: ContentBlock = {
      ...createDefaultBlock("cp_tp"),
      headingCode: "A",
    };
    const babBlock: ContentBlock = {
      ...createDefaultBlock("section_container"),
      headingCode: "B",
      title: "Pengantar & Konsep Dasar Materi",
      sectionSummary: "",
    };
    const reflBlock: ContentBlock = {
      ...createDefaultBlock("reflection"),
      headingCode: "C",
    };

    const initialBlocks: ContentBlock[] = [cpBlock, babBlock, reflBlock];
    setContentBlocks(initialBlocks);
    setCollapsedBlocks({});
    setPreviewCollapsedNodes({});
    setOpenUniversalPickerId(null);
    setPreviewStage("detail");
    setPreviewSectionFilter("all");
    setViewMode("form");
    scrollPreviewToBlock(cpBlock.id, undefined, true, "A. Identitas");
  };

  const openEditForm = (mat: any) => {
    setEditingId(mat.id);
    setActiveGrade(Number(mat.grade_level) || 10);
    setUnitName(mat.unit_name || "");
    const existingTrigger = mat.trigger_question || "";
    setTriggerQuestion(existingTrigger);
    setMediaUrl(mat.media_url || "");
    setImageUrl(mat.image_url || "");

    const parsed = ensureMandatoryReflectionBlock(
      parseMaterialToBlocks(mat),
      existingTrigger
    );
    setContentBlocks(parsed);
    setCollapsedBlocks({});
    setPreviewCollapsedNodes({});
    setOpenUniversalPickerId(null);
    setPreviewStage("detail");
    setPreviewSectionFilter("all");
    setViewMode("form");
    if (parsed[0]) {
      scrollPreviewToBlock(
        parsed[0].id,
        undefined,
        true,
        mat.unit_name?.split(":")[0] || "Isi Materi"
      );
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!unitName.trim()) {
      triggerDynamicIsland(
        "Judul Unit Kosong",
        "Judul Unit Materi wajib diisi.",
        "error"
      );
      return;
    }
    if (!imageUrl.trim()) {
      triggerDynamicIsland(
        "Sampul Unit Kosong",
        "Unggah gambar sampul unit melalui tombol Pilih Gambar terlebih dahulu.",
        "error"
      );
      return;
    }
    if (!isValidMobileImageUrl(imageUrl)) {
      triggerDynamicIsland(
        "Sampul Masih Path Lokal",
        "Unggah ulang gambar sampul agar menghasilkan tautan HTTPS untuk HP siswa.",
        "error"
      );
      return;
    }

    const reflectionBlock = contentBlocks.find((b) => b.type === "reflection");
    const effectiveReflectionQuestion = (
      reflectionBlock?.reflectionPrompt ||
      triggerQuestion ||
      ""
    ).trim();
    if (!effectiveReflectionQuestion) {
      triggerDynamicIsland(
        "Refleksi Kosong",
        "Pertanyaan Refleksi Siswa wajib diisi.",
        "error"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const blocksWithReflection = ensureMandatoryReflectionBlock(
        contentBlocks,
        effectiveReflectionQuestion
      );
      const sanitizedBlocks: ContentBlock[] = JSON.parse(
        JSON.stringify(blocksWithReflection)
      );
      const compiledHtml = compileBlocksToHTML(sanitizedBlocks);
      const nowIso = new Date().toISOString();
      const currentOrder = editingId
        ? allMaterials.find((m) => m.id === editingId)?.order_index || 0
        : allMaterials.filter(
            (m) => Number(m.grade_level) === Number(activeGrade)
          ).length + 1;

      const fullPayload: Record<string, any> = {
        grade_level: Number(activeGrade),
        unit_name: unitName.trim(),
        trigger_question: effectiveReflectionQuestion,
        content_text: compiledHtml,
        content_blocks: sanitizedBlocks,
        media_url: mediaUrl.trim() || null,
        image_url: imageUrl.trim(),
        order_index: currentOrder,
        updated_at: nowIso,
      };

      if (editingId) {
        const { error } = await supabase
          .from("master_materials")
          .update(fullPayload)
          .eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("master_materials")
          .insert([fullPayload]);
        if (error) throw error;
      }

      triggerDynamicIsland(
        "Modul Materi Tersimpan",
        `${unitName.trim()} telah disinkronkan ke aplikasi HP siswa.`,
        "success"
      );
      await fetchMaterials(false);
      setPreviewStage("overview");
      setViewMode("list");
    } catch (err: any) {
      triggerDynamicIsland(
        "Gagal Menyimpan Materi",
        err?.message || "Periksa koneksi database.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestDelete = (
    id: string,
    name: string,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    setDeleteTarget({ id, name });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("master_materials")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;

      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      if (selectedListMaterialId === deleteTarget.id) {
        setSelectedListMaterialId(null);
      }
      triggerDynamicIsland(
        "Materi Dihapus",
        `Unit "${deletedName}" telah dihapus dari pustaka.`,
        "info"
      );
      await fetchMaterials(false);
    } catch (err: any) {
      triggerDynamicIsland(
        "Gagal Menghapus Materi",
        err?.message || "Periksa koneksi atau relasi data pada database.",
        "error"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const addBlock = (type: BlockType) => {
    const newBlock = createDefaultBlock(type);
    setContentBlocks((prev) => {
      newBlock.headingCode =
        type === "cp_tp" ? "A" : String.fromCharCode(65 + prev.length);
      return [...prev, newBlock];
    });
    setCollapsedBlocks((prev) => ({ ...prev, [newBlock.id]: false }));
    scrollPreviewToBlock(
      newBlock.id,
      undefined,
      false,
      getBlockTypeMeta(type).zoneLabel
    );
  };

  const moveBlock = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= contentBlocks.length) return;
    const copy = [...contentBlocks];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setContentBlocks(copy);
    scrollPreviewToBlock(copy[targetIdx].id);
  };

  const duplicateBlock = (index: number) => {
    const cloned: ContentBlock = JSON.parse(
      JSON.stringify(contentBlocks[index])
    );
    cloned.id = generateId();
    if (Array.isArray(cloned.children)) {
      cloned.children = cloned.children.map((c) => ({
        ...c,
        id: generateId(),
      }));
    }
    const copy = [...contentBlocks];
    copy.splice(index + 1, 0, cloned);
    setContentBlocks(copy);
    setCollapsedBlocks((prev) => ({ ...prev, [cloned.id]: false }));
    scrollPreviewToBlock(cloned.id);
  };

  const removeBlock = (id: string) => {
    if (contentBlocks.length === 1) {
      triggerDynamicIsland(
        "Tidak Dapat Dihapus",
        "Minimal harus memiliki 1 blok materi.",
        "error"
      );
      return;
    }
    setContentBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const toggleCollapseAllBlocks = (collapse: boolean) => {
    if (!collapse) {
      setCollapsedBlocks({});
      return;
    }
    const map: Record<string, boolean> = {};
    const traverse = (blk: ContentBlock) => {
      map[blk.id] = true;
      if (Array.isArray(blk.children)) blk.children.forEach(traverse);
    };
    contentBlocks.forEach(traverse);
    setCollapsedBlocks(map);
  };

  const reflectionStats = useMemo(() => {
    const valid = allReflections.filter(
      (r) =>
        String(r.unit_name || "").toLowerCase() !== "cp_tp_read" &&
        String(r.unit_name || "").toLowerCase() !== "akhir"
    );
    const graded = valid.filter(
      (r) => r.score !== null || (r.grade && String(r.grade).trim() !== "")
    ).length;
    const pct =
      valid.length > 0 ? Math.round((graded / valid.length) * 100) : 0;
    return { total: valid.length, graded, pct };
  }, [allReflections]);

  const reflectionsByUnitMap = useMemo(() => {
    const map: Record<string, { total: number; graded: number }> = {};
    allReflections.forEach((r) => {
      const uName = String(r.unit_name || "").trim();
      if (
        !uName ||
        uName.toLowerCase() === "cp_tp_read" ||
        uName.toLowerCase() === "akhir"
      )
        return;
      if (!map[uName]) map[uName] = { total: 0, graded: 0 };
      map[uName].total += 1;
      if (r.score !== null || (r.grade && String(r.grade).trim() !== ""))
        map[uName].graded += 1;
    });
    return map;
  }, [allReflections]);

  const completedProgressByMaterialMap = useMemo(() => {
    const map: Record<string, number> = {};
    allProgress.forEach((p) => {
      if (
        p.material_id &&
        String(p.status || "").toLowerCase() === "selesai"
      ) {
        map[p.material_id] = (map[p.material_id] || 0) + 1;
      }
    });
    return map;
  }, [allProgress]);

  const estimatedReadMinutes = useMemo(() => {
    const totalBlocks = countTotalBlocksRecursive(contentBlocks);
    return Math.max(3, totalBlocks * 2);
  }, [contentBlocks]);

  const filteredPreviewBlocks = useMemo(() => {
    return extractGranularPreviewNodes(contentBlocks, previewSectionFilter);
  }, [contentBlocks, previewSectionFilter]);

  const handleExportMateriCSV = () => {
    downloadCsvFile("Kurikulum_Materi_EduFit.csv", [
      [
        "Jenjang Kelas",
        "Judul Unit Materi",
        "Gambar Sampul",
        "Jumlah Bagian Materi",
        "Selesai Dibaca Siswa",
        "Pertanyaan Pemantik",
      ],
      ...allMaterials.map((m) => [
        `Kelas ${m.grade_level}`,
        m.unit_name || "",
        isValidMobileImageUrl(m.image_url) ? "HTTPS Valid" : "Perlu Unggah",
        parsedMaterialsCache[m.id]?.totalParts || 2,
        completedProgressByMaterialMap[m.id] || 0,
        m.trigger_question || "",
      ]),
    ]);
    triggerDynamicIsland(
      "Katalog Materi Diekspor",
      `${allMaterials.length} unit pembelajaran berhasil diunduh ke CSV.`,
      "success"
    );
  };

  if (!mounted) return null;

  const isCompact320 = previewViewport === 320;


  // ==========================================================================
  // 8. ENGINE PREVIEW HP 1:1 MOBILE TERBARU (CLEAN EDITORIAL NESTLY × SANDOW)
  //    Prinsip: 1 Bab = 1 Permukaan Putih/Obsidian, 0 Kotak Berlapis (Flat Flow)
  // ==========================================================================
  const paragraphAlignClass =
    previewTextAlign === "justify" ? "text-justify" : "text-left";
  const paragraphIndentClass = previewParagraphIndent
    ? "sandow-paragraph-indent"
    : "";

  const renderChapterCardHeader = (
    blockId: string,
    codeStr: string | undefined,
    titleStr: string | undefined,
    isCollapsed: boolean,
    badgeTone: "orange" | "azure" = "orange",
    rightExtraNode?: React.ReactNode
  ) => {
    const cleanCode = (codeStr || "").trim();
    const cleanTitle = (titleStr || "").trim();
    if (!cleanCode && !cleanTitle && !rightExtraNode) return null;

    return (
      <button
        type="button"
        onClick={() => togglePreviewCollapse(blockId)}
        className="w-full text-left flex items-center justify-between gap-2.5 cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {cleanCode !== "" && (
            <span
              className={`min-w-[26px] h-[26px] px-1.5 rounded-[10px] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                badgeTone === "azure" ? "mp-tag-azure" : "mp-tag-orange"
              }`}
            >
              {cleanCode}
            </span>
          )}
          {cleanTitle !== "" && (
            <h3 className="font-semibold text-[14.5px] leading-snug tracking-tight mp-text-main">
              {cleanTitle}
            </h3>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {rightExtraNode}
          <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mp-card-sub mp-text-muted">
            {isCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </span>
        </div>
      </button>
    );
  };

  const renderYouTubeAttachmentPreview = (
    rawUrl: string,
    labelTitle: string,
    subText?: string,
    blockKey?: string
  ) => {
    const ytId = extractYouTubeId(rawUrl);
    const isPlaying = blockKey ? previewVideoLoaded[blockKey] : false;
    const thumbUrl = ytId
      ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
      : "";

    return (
      <div className="rounded-[20px] overflow-hidden bg-[#111114]">
        {ytId ? (
          isPlaying ? (
            <div className="relative w-full aspect-video bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                title={labelTitle || "Video"}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div
              onClick={() =>
                blockKey &&
                setPreviewVideoLoaded({
                  ...previewVideoLoaded,
                  [blockKey]: true,
                })
              }
              className="relative w-full h-44 bg-[#111114] overflow-hidden cursor-pointer group"
            >
              <img
                src={thumbUrl}
                alt={labelTitle || "Video"}
                className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20 flex flex-col justify-between p-3.5">
                <span className="text-[#FF8524] text-[9.5px] font-semibold uppercase tracking-wider">
                  Video Pembelajaran
                </span>
                <div className="space-y-2 text-center">
                  {labelTitle && (
                    <p className="text-xs font-semibold text-white truncate">
                      {labelTitle}
                    </p>
                  )}
                  {subText && (
                    <p className="text-[10.5px] text-white/75 truncate">
                      {subText}
                    </p>
                  )}
                  <div className="flex items-center justify-center pt-0.5">
                    <span className="w-10 h-10 rounded-full flex items-center justify-center mp-pill-orange">
                      <Play size={16} fill="currentColor" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="p-3.5 flex items-center justify-between gap-2.5 mp-card-sub">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mp-pill-azure">
                <Video size={15} />
              </div>
              <div className="min-w-0">
                {labelTitle && (
                  <p className="text-xs font-semibold truncate mp-text-main">
                    {labelTitle}
                  </p>
                )}
                <p className="text-[10px] font-mono mp-text-muted truncate">
                  {rawUrl}
                </p>
              </div>
            </div>
            <a
              href={rawUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-full mp-card mp-text-main shrink-0"
            >
              <ExternalLink size={12} />
            </a>
          </div>
        )}
      </div>
    );
  };

  // RENDER BLOK PREVIEW HP CLEAN EDITORIAL (19 TIPE BLOK — BEBAS KOTAK BERLAPIS)
  const renderPreviewBlockNode = (
    b: ContentBlock,
    idx: number,
    isInsideContainer = false
  ) => {
    const isActivelyFocused = activeFocusedBlockId === b.id;
    const isNodeCollapsed = Boolean(previewCollapsedNodes[b.id]);
    const focusRingClass = isActivelyFocused ? "mp-focus-ring" : "";

    return (
      <div
        key={b.id}
        id={`preview-node-${b.id}`}
        className={focusRingClass}
      >
        {/* 1. BAB UTAMA (`section_container`) — 1 Permukaan Bersih, Isi Mengalir Datar */}
        {b.type === "section_container" && (
          <div className="rounded-[24px] p-4.5 mp-card">
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "orange"
            )}

            {!isNodeCollapsed && (
              <div className="mt-3 pt-3 mp-divider-t space-y-3.5">
                {b.sectionSummary && b.sectionSummary.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-summary`}
                    className="text-[11.8px] leading-[1.56] mp-text-sub"
                  >
                    {b.sectionSummary}
                  </p>
                )}
                {(b.children || []).map((child, cIdx) =>
                  renderPreviewBlockNode(child, cIdx, true)
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. SUB-BAB PEMBAHASAN (`topic_section`) — Datar di Dalam Bab (Tanpa Kotak Abu-abu!) */}
        {b.type === "topic_section" && (
          <div
            className={
              isInsideContainer
                ? idx > 0
                  ? "pt-3.5 mp-divider-t space-y-2.5"
                  : "space-y-2.5"
                : "rounded-[24px] p-4.5 mp-card space-y-3"
            }
          >
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <button
                type="button"
                onClick={() => togglePreviewCollapse(b.id)}
                className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
              >
                <h4 className="font-semibold text-[13.5px] leading-snug mp-text-main flex-1">
                  {b.headingCode?.trim() && (
                    <span className="font-mono mp-text-orange mr-1.5">
                      {b.headingCode.trim()}.
                    </span>
                  )}
                  {b.title}
                </h4>
                <span className="mp-text-muted mt-0.5 shrink-0">
                  {isNodeCollapsed ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronUp size={14} />
                  )}
                </span>
              </button>
            )}

            {!isNodeCollapsed && (
              <div className="space-y-3">
                {(b.children || []).map((child, cIdx) =>
                  renderPreviewBlockNode(child, cIdx, true)
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. IDENTITAS & TUJUAN PEMBELAJARAN (`cp_tp`) — 1 Kartu Bersih, 1 Sumbu Rata Kiri */}
        {b.type === "cp_tp" && (
          <div className="rounded-[24px] p-4.5 mp-card">
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "azure"
            )}

            {!isNodeCollapsed && (
              <div className="mt-3.5 pt-3.5 mp-divider-t space-y-4">
                {(b.cpMain?.trim() || b.cpSupport?.trim()) && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {b.cpMain && b.cpMain.trim() !== "" && (
                      <div
                        id={`preview-node-${b.id}-subnode-cpmain`}
                        className="p-3 rounded-[16px] mp-tag-azure"
                      >
                        {b.cpMainLabel && b.cpMainLabel.trim() !== "" && (
                          <span className="text-[9.5px] font-semibold uppercase tracking-wide mp-text-azure block">
                            {b.cpMainLabel}
                          </span>
                        )}
                        <p className="font-medium text-[11.8px] leading-snug mt-0.5 mp-text-main">
                          {b.cpMain}
                        </p>
                      </div>
                    )}
                    {b.cpSupport && b.cpSupport.trim() !== "" && (
                      <div
                        id={`preview-node-${b.id}-subnode-cpsupport`}
                        className="p-3 rounded-[16px] mp-tag-orange"
                      >
                        {b.cpSupportLabel && b.cpSupportLabel.trim() !== "" && (
                          <span className="text-[9.5px] font-semibold uppercase tracking-wide mp-text-orange block">
                            {b.cpSupportLabel}
                          </span>
                        )}
                        <p className="font-medium text-[11.8px] leading-snug mt-0.5 mp-text-main">
                          {b.cpSupport}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {b.learningFocus && b.learningFocus.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-focus`}
                    className="space-y-1"
                  >
                    {b.learningFocusLabel &&
                      b.learningFocusLabel.trim() !== "" && (
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider block mp-text-orange">
                          {b.learningFocusLabel}
                        </span>
                      )}
                    <p
                      className={`text-[12.6px] leading-[1.64] mp-text-body ${paragraphAlignClass}`}
                    >
                      {b.learningFocus}
                    </p>
                  </div>
                )}

                {(b.objectivesList || []).some((o) =>
                  String(o || "").trim()
                ) && (
                  <div
                    id={`preview-node-${b.id}-subnode-objheader`}
                    className="pt-3 mp-divider-t space-y-2"
                  >
                    {b.objectivesHeader &&
                      b.objectivesHeader.trim() !== "" && (
                        <p className="text-[11.5px] font-semibold mp-text-main leading-snug">
                          {b.objectivesHeader}
                        </p>
                      )}
                    <div className="space-y-2">
                      {(b.objectivesList || [])
                        .filter((o) => String(o || "").trim() !== "")
                        .map((obj, oIdx) => {
                          const badgeTxt = formatPointBadge(
                            b.objectivesStyle || "alpha_lower",
                            oIdx
                          );
                          return (
                            <div
                              key={oIdx}
                              id={`preview-node-${b.id}-subnode-obj-${oIdx}`}
                              className="flex items-start gap-2.5 text-[12.4px] mp-text-body"
                            >
                              {badgeTxt !== "" && (
                                <span className="font-mono font-semibold shrink-0 min-w-[18px] mp-text-orange">
                                  {badgeTxt}
                                </span>
                              )}
                              <span
                                className={`leading-[1.58] flex-1 ${paragraphAlignClass}`}
                              >
                                {obj}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                {b.operationalNote && b.operationalNote.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-note`}
                    className="text-[11px] italic leading-relaxed mp-text-muted pt-1"
                  >
                    {b.operationalNote}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. PARAGRAF BACAAN (`paragraph`) — Mengalir Datar Tanpa Kotak di Dalam Bab */}
        {b.type === "paragraph" &&
          (b.value?.trim() || b.title?.trim() || isActivelyFocused) && (
            <div
              className={
                isInsideContainer
                  ? `space-y-1.5 text-[12.6px] leading-[1.66] ${paragraphAlignClass}`
                  : `rounded-[24px] p-4.5 mp-card space-y-1.5 text-[12.6px] leading-[1.66] ${paragraphAlignClass}`
              }
            >
              {b.title && b.title.trim() !== "" && (
                <h4
                  id={`preview-node-${b.id}-subnode-title`}
                  className="font-semibold text-[13.2px] mp-text-main"
                >
                  {b.title}
                </h4>
              )}
              {b.value && b.value.trim() !== "" ? (
                <div
                  id={`preview-node-${b.id}-subnode-body`}
                  className="space-y-2.5 mp-text-body"
                >
                  {b.value
                    .split(/\n\s*\n/)
                    .filter(Boolean)
                    .map((para, pIdx) => (
                      <p
                        key={pIdx}
                        className={`whitespace-pre-line ${paragraphIndentClass}`}
                      >
                        {para.trim()}
                      </p>
                    ))}
                </div>
              ) : (
                <p className="italic mp-text-muted">Ketik isi paragraf...</p>
              )}
            </div>
          )}

        {/* 5. DAFTAR POIN & RANGKUMAN (`list`) — Datar & Sejajar Tanpa Kotak Abu-abu Ganda */}
        {b.type === "list" &&
          (() => {
            const normList = ensureUnifiedListBlock(b);
            const sps = normList.subPoints || [];
            const hasHeader = Boolean(
              normList.headingCode?.trim() || normList.title?.trim()
            );

            return (
              <div
                className={
                  isInsideContainer
                    ? "space-y-2"
                    : "rounded-[24px] p-4.5 mp-card space-y-3"
                }
              >
                {hasHeader &&
                  (isInsideContainer ? (
                    <h4 className="font-semibold text-[13.2px] mp-text-main">
                      {normList.headingCode?.trim() && (
                        <span className="font-mono mp-text-orange mr-1.5">
                          {normList.headingCode.trim()}.
                        </span>
                      )}
                      {normList.title}
                    </h4>
                  ) : (
                    renderChapterCardHeader(
                      normList.id,
                      normList.headingCode,
                      normList.title,
                      isNodeCollapsed,
                      "orange"
                    )
                  ))}

                {(!isNodeCollapsed || isInsideContainer) && (
                  <div
                    className={
                      !isInsideContainer && hasHeader
                        ? "pt-3 mp-divider-t space-y-2.5"
                        : "space-y-2.5"
                    }
                  >
                    {normList.introText && normList.introText.trim() !== "" && (
                      <p
                        id={`preview-node-${normList.id}-subnode-intro`}
                        className={`text-[12.6px] leading-[1.6] mp-text-body ${paragraphAlignClass}`}
                      >
                        {normList.introText}
                      </p>
                    )}

                    <div className="space-y-2.5">
                      {sps.map((sp, spIdx) => {
                        const resolvedCode =
                          sp.code !== undefined
                            ? sp.code.trim()
                            : formatPointBadge(
                                normList.subPointStyle || "alpha_lower",
                                spIdx
                              );
                        const isSpCollapsed = Boolean(
                          previewCollapsedNodes[sp.id]
                        );
                        const hasDetails =
                          (Array.isArray(sp.nestedPoints) &&
                            sp.nestedPoints.length > 0) ||
                          Boolean(sp.extraParagraph?.trim()) ||
                          Boolean(sp.imageUrl?.trim()) ||
                          (Array.isArray(sp.attachedBlocks) &&
                            sp.attachedBlocks.length > 0);

                        return (
                          <div
                            key={sp.id || spIdx}
                            id={`preview-node-${sp.id}`}
                            className="space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2 text-[12.5px]">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                {resolvedCode !== "" && (
                                  <span className="font-mono font-semibold shrink-0 min-w-[18px] mp-text-orange">
                                    {resolvedCode}
                                  </span>
                                )}
                                <div
                                  className={`min-w-0 flex-1 leading-[1.6] ${paragraphAlignClass}`}
                                >
                                  {sp.title && sp.title.trim() !== "" && (
                                    <strong className="font-semibold mr-1 mp-text-main">
                                      {sp.text?.trim()
                                        ? `${sp.title}:`
                                        : sp.title}
                                    </strong>
                                  )}
                                  <span className="whitespace-pre-line mp-text-body">
                                    {sp.text}
                                  </span>
                                </div>
                              </div>

                              {hasDetails && (
                                <button
                                  type="button"
                                  onClick={() => togglePreviewCollapse(sp.id)}
                                  className="mp-text-muted mt-0.5 shrink-0 cursor-pointer"
                                >
                                  {isSpCollapsed ? (
                                    <ChevronDown size={13} />
                                  ) : (
                                    <ChevronUp size={13} />
                                  )}
                                </button>
                              )}
                            </div>

                            {!isSpCollapsed && (
                              <>
                                {Array.isArray(sp.nestedPoints) &&
                                  sp.nestedPoints.length > 0 && (
                                    <div className="pl-6 space-y-1.5 pt-0.5">
                                      {sp.nestedPoints.map((np, npIdx) => {
                                        const npCode =
                                          np.code !== undefined
                                            ? np.code
                                            : formatPointBadge(
                                                sp.nestedPointStyle ||
                                                  "paren_number",
                                                npIdx
                                              );
                                        return (
                                          <div
                                            key={np.id || npIdx}
                                            id={`preview-node-${np.id}`}
                                            className={`flex items-start gap-2 text-[12px] leading-[1.56] mp-text-sub ${paragraphAlignClass}`}
                                          >
                                            {npCode !== "" && (
                                              <span className="font-mono font-semibold mp-text-azure shrink-0">
                                                {npCode}
                                              </span>
                                            )}
                                            <div>
                                              {np.title &&
                                                np.title.trim() !== "" && (
                                                  <strong className="font-semibold mr-1 mp-text-main">
                                                    {np.text?.trim()
                                                      ? `${np.title}:`
                                                      : np.title}
                                                  </strong>
                                                )}
                                              <span>{np.text}</span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                {sp.extraParagraph &&
                                  sp.extraParagraph.trim() !== "" && (
                                    <p
                                      id={`preview-node-${sp.id}-subnode-extra`}
                                      className={`pl-6 text-[11.5px] italic leading-[1.52] mp-text-muted ${paragraphAlignClass}`}
                                    >
                                      {sp.extraParagraph}
                                    </p>
                                  )}

                                {sp.imageUrl && sp.imageUrl.trim() !== "" && (
                                  <div
                                    id={`preview-node-${sp.id}-subnode-img`}
                                    className="pt-1.5"
                                  >
                                    <div
                                      onClick={() =>
                                        setZoomedImageUrl(sp.imageUrl || null)
                                      }
                                      className="relative cursor-zoom-in rounded-[16px] overflow-hidden mp-card-sub p-1"
                                    >
                                      <img
                                        src={sp.imageUrl}
                                        alt={sp.title || "Ilustrasi"}
                                        className="w-full max-h-48 object-contain rounded-[12px] mx-auto"
                                      />
                                    </div>
                                    {sp.imageSource &&
                                      sp.imageSource.trim() !== "" && (
                                        <span className="text-[10px] block mt-1 mp-text-muted">
                                          {sp.imageSource}
                                        </span>
                                      )}
                                  </div>
                                )}

                                {Array.isArray(sp.attachedBlocks) &&
                                  sp.attachedBlocks.length > 0 && (
                                    <div className="pt-1.5 space-y-2.5">
                                      {sp.attachedBlocks.map((attBlk, attIdx) =>
                                        renderPreviewBlockNode(
                                          attBlk,
                                          attIdx,
                                          true
                                        )
                                      )}
                                    </div>
                                  )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {normList.listFooterNote &&
                      normList.listFooterNote.trim() !== "" && (
                        <p
                          id={`preview-node-${normList.id}-subnode-footer`}
                          className={`text-[11.5px] italic leading-[1.54] mp-text-muted pt-1 ${paragraphAlignClass}`}
                        >
                          {normList.listFooterNote}
                        </p>
                      )}
                  </div>
                )}
              </div>
            );
          })()}

        {/* 6. KOTAK SOROTAN EDITORIAL (`callout`) — Garis Kiri 3px + Tint Adaptif */}
        {b.type === "callout" &&
          (() => {
            const normCall = ensureUnifiedCalloutBlock(b);
            const hlMeta = getHighlightTypeMeta(
              normCall.highlightType,
              normCall.highlightCustomLabel,
              previewPhoneDark
            );
            const hasPoints =
              Array.isArray(normCall.highlightPoints) &&
              normCall.highlightPoints.some((p) => String(p || "").trim());

            return (
              <div
                className={`p-3.5 rounded-r-[16px] rounded-l-[6px] ${hlMeta.bgClass} ${hlMeta.textClass} text-[12.4px] space-y-1.5`}
              >
                {hlMeta.badgeLabel && hlMeta.badgeLabel.trim() !== "" && (
                  <span
                    id={`preview-node-${b.id}-subnode-label`}
                    className={`text-[10.5px] font-semibold uppercase tracking-wide block ${hlMeta.bulletColorClass}`}
                  >
                    {hlMeta.badgeLabel}
                  </span>
                )}

                {normCall.value && normCall.value.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-body`}
                    className={`leading-[1.6] whitespace-pre-line ${paragraphAlignClass}`}
                  >
                    {normCall.value}
                  </p>
                )}

                {hasPoints && (
                  <div className="space-y-1.5 pt-0.5">
                    {(normCall.highlightPoints || [])
                      .filter((ptItem) => String(ptItem || "").trim() !== "")
                      .map((ptItem, pIdx) => {
                        const badge = formatPointBadge(
                          normCall.highlightPointStyle || "bullet",
                          pIdx
                        );
                        return (
                          <div
                            key={pIdx}
                            id={`preview-node-${b.id}-subnode-pt-${pIdx}`}
                            className={`flex items-start gap-2 leading-[1.54] ${paragraphAlignClass}`}
                          >
                            {badge !== "" && (
                              <span
                                className={`font-mono font-semibold shrink-0 ${hlMeta.bulletColorClass}`}
                              >
                                {badge}
                              </span>
                            )}
                            <span>{ptItem}</span>
                          </div>
                        );
                      })}
                  </div>
                )}

                {normCall.highlightFooterText &&
                  normCall.highlightFooterText.trim() !== "" && (
                    <p
                      id={`preview-node-${b.id}-subnode-footer`}
                      className={`text-[11.2px] italic mp-text-sub leading-[1.5] pt-0.5 ${paragraphAlignClass}`}
                    >
                      {normCall.highlightFooterText}
                    </p>
                  )}
              </div>
            );
          })()}

        {/* 7. GAMBAR & INFOGRAFIS (`figure`) — Bersih Tanpa Bingkai Berat */}
        {b.type === "figure" && (b.imageUrl?.trim() || isActivelyFocused) && (
          <div
            className={
              isInsideContainer
                ? "space-y-2"
                : "rounded-[24px] p-4 mp-card space-y-2"
            }
          >
            {b.title && b.title.trim() !== "" && (
              <h4
                id={`preview-node-${b.id}-subnode-title`}
                className="font-semibold text-[13px] mp-text-main"
              >
                {b.title}
              </h4>
            )}
            {b.imageUrl ? (
              <div
                onClick={() => setZoomedImageUrl(b.imageUrl || null)}
                className="relative rounded-[18px] overflow-hidden mp-card-sub cursor-zoom-in"
              >
                <img
                  src={b.imageUrl}
                  alt={b.title || "Infografis"}
                  className="w-full max-h-64 object-contain mx-auto"
                />
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-[8px] bg-black/65 text-white text-[9.5px] font-medium flex items-center gap-1">
                  <Maximize2 size={9} /> Perbesar
                </span>
              </div>
            ) : (
              <div className="py-5 text-center text-xs rounded-[16px] mp-card-sub mp-text-muted">
                Unggah gambar dari komputer Anda...
              </div>
            )}
            {(b.caption?.trim() || b.imageSource?.trim()) && (
              <div
                id={`preview-node-${b.id}-subnode-caption`}
                className="flex flex-wrap items-center justify-between gap-1 px-0.5"
              >
                {b.caption && b.caption.trim() !== "" && (
                  <span className="text-[11px] italic mp-text-sub">
                    {b.caption}
                  </span>
                )}
                {b.imageSource && b.imageSource.trim() !== "" && (
                  <span className="text-[10px] mp-text-muted">
                    {b.imageSource}
                  </span>
                )}
              </div>
            )}
            {b.conclusionText && b.conclusionText.trim() !== "" && (
              <p
                id={`preview-node-${b.id}-subnode-conclusion`}
                className={`text-[12.2px] leading-[1.58] mp-text-body ${paragraphAlignClass}`}
              >
                {b.conclusionText}
              </p>
            )}
          </div>
        )}

        {/* 8. TABEL DATA & NORMA (`table`) — Header Adaptif Light/Dark */}
        {b.type === "table" && (
          <div
            className={
              isInsideContainer
                ? "space-y-2"
                : "rounded-[24px] p-4.5 mp-card space-y-2.5"
            }
          >
            {isInsideContainer ? (
              (b.tableTitle?.trim() ||
                b.title?.trim() ||
                (b.hasCategoryFilter && (b.tableVariants?.length || 0) > 1)) && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {(b.tableTitle?.trim() || b.title?.trim()) && (
                    <h4 className="font-semibold text-[13px] mp-text-main">
                      {b.tableTitle || b.title}
                    </h4>
                  )}
                  {b.hasCategoryFilter && (b.tableVariants?.length || 0) > 1 && (
                    <div className="flex items-center gap-1 p-0.5 rounded-full mp-card-sub">
                      {b.tableVariants?.map((v, vIdx) => {
                        const active =
                          (previewSelectedVariant[b.id] || 0) === vIdx;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setPreviewSelectedVariant({
                                ...previewSelectedVariant,
                                [b.id]: vIdx,
                              })
                            }
                            className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-semibold cursor-pointer ${
                              active ? "mp-pill-orange" : "mp-text-sub"
                            }`}
                          >
                            {v.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )
            ) : (
              renderChapterCardHeader(
                b.id,
                b.headingCode,
                b.tableTitle || b.title,
                isNodeCollapsed,
                "orange",
                b.hasCategoryFilter && (b.tableVariants?.length || 0) > 1 ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 p-0.5 rounded-full mp-card-sub"
                  >
                    {b.tableVariants?.map((v, vIdx) => {
                      const active =
                        (previewSelectedVariant[b.id] || 0) === vIdx;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() =>
                            setPreviewSelectedVariant({
                              ...previewSelectedVariant,
                              [b.id]: vIdx,
                            })
                          }
                          className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-semibold cursor-pointer ${
                            active ? "mp-pill-orange" : "mp-text-sub"
                          }`}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                ) : null
              )
            )}

            {(!isNodeCollapsed || isInsideContainer) &&
              (() => {
                const activeVar =
                  b.tableVariants?.[previewSelectedVariant[b.id] || 0] ||
                  b.tableVariants?.[0];
                if (!activeVar) return null;
                return (
                  <>
                    <div className="mp-table-shell">
                      <div className="overflow-x-auto no-scrollbar">
                        <table className="w-full text-left border-collapse text-[11.5px]">
                          <thead>
                            <tr
                              id={`preview-node-${b.id}-subnode-headers`}
                              className="mp-table-head"
                            >
                              {activeVar.headers.map((h, hIdx) => (
                                <th
                                  key={hIdx}
                                  className="py-2.5 px-3 font-semibold whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="mp-divide-y">
                            {activeVar.rows.map((r, rIdx) => (
                              <tr
                                key={rIdx}
                                id={`preview-node-${b.id}-subnode-row-${rIdx}`}
                                className="mp-table-row"
                              >
                                {r.map((c, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`py-2 px-3 align-top leading-snug ${
                                      cIdx === 0
                                        ? "font-semibold mp-text-main"
                                        : "mp-text-body"
                                    }`}
                                  >
                                    {c}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {(activeVar.summaryText?.trim() ||
                        activeVar.summaryBadge?.trim()) && (
                        <div
                          id={`preview-node-${b.id}-subnode-summary`}
                          className="px-3 py-2 mp-divider-t flex items-center justify-between gap-2 text-[11px] mp-card-sub"
                        >
                          <span className="font-medium mp-text-main">
                            {activeVar.summaryText}
                          </span>
                          {activeVar.summaryBadge &&
                            activeVar.summaryBadge.trim() !== "" && (
                              <span className="px-2 py-0.5 font-mono text-[9.5px] font-semibold shrink-0 mp-tag-orange">
                                {activeVar.summaryBadge}
                              </span>
                            )}
                        </div>
                      )}
                    </div>

                    {b.tableSource && b.tableSource.trim() !== "" && (
                      <span
                        id={`preview-node-${b.id}-subnode-source`}
                        className="text-[10px] block mp-text-muted"
                      >
                        {b.tableSource}
                      </span>
                    )}
                  </>
                );
              })()}
          </div>
        )}

        {/* 9. RUMUS & KALKULATOR OTOMATIS (`formula`) — Adaptif Light/Dark */}
        {b.type === "formula" && (
          <div
            className={
              isInsideContainer
                ? "p-3.5 rounded-[18px] mp-card-sub space-y-2.5"
                : "rounded-[24px] p-4.5 mp-card space-y-3"
            }
          >
            {isInsideContainer ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold mp-text-azure">
                  {b.title || b.overline || "Rumus & Perhitungan"}
                </span>
                {b.formulaCategoryBadge?.trim() && (
                  <span className="px-2 py-0.5 text-[9.5px] font-semibold mp-tag-orange">
                    {b.formulaCategoryBadge}
                  </span>
                )}
              </div>
            ) : (
              renderChapterCardHeader(
                b.id,
                b.headingCode,
                b.title || b.overline || "Rumus & Perhitungan",
                isNodeCollapsed,
                "azure",
                b.formulaCategoryBadge?.trim() ? (
                  <span className="px-2 py-0.5 text-[9.5px] font-semibold mp-tag-orange">
                    {b.formulaCategoryBadge}
                  </span>
                ) : null
              )
            )}

            {(!isNodeCollapsed || isInsideContainer) && (
              <>
                {b.formulaMode === "imt_calc" ? (
                  (() => {
                    const w = parseFloat(simImtWeight) || 0;
                    const hCm = parseFloat(simImtHeight) || 0;
                    const hM = hCm / 100;
                    const imtVal =
                      w > 0 && hM > 0 ? Number((w / (hM * hM)).toFixed(1)) : 0;
                    const imtCat =
                      imtVal === 0
                        ? "Isi BB & TB"
                        : imtVal < 17
                        ? "Sangat Kurus"
                        : imtVal < 18.5
                        ? "Kurus"
                        : imtVal <= 24.9
                        ? "Normal"
                        : imtVal <= 29.9
                        ? "Overweight"
                        : "Obesitas";

                    return (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2.5 rounded-[14px] mp-card">
                            <label className="text-[10px] block mp-text-muted">
                              Berat (kg)
                            </label>
                            <input
                              type="number"
                              value={simImtWeight}
                              onChange={(e) => setSimImtWeight(e.target.value)}
                              className="w-full bg-transparent font-mono font-semibold text-sm outline-none mp-text-main"
                            />
                          </div>
                          <div className="p-2.5 rounded-[14px] mp-card">
                            <label className="text-[10px] block mp-text-muted">
                              Tinggi (cm)
                            </label>
                            <input
                              type="number"
                              value={simImtHeight}
                              onChange={(e) => setSimImtHeight(e.target.value)}
                              className="w-full bg-transparent font-mono font-semibold text-sm outline-none mp-text-main"
                            />
                          </div>
                        </div>
                        <div className="p-3 rounded-[16px] flex items-center justify-between gap-2 mp-tag-orange">
                          <div>
                            <span className="text-[10px] mp-text-sub block">
                              Hasil Simulasi IMT
                            </span>
                            <span className="font-mono font-semibold text-xl tracking-tight mp-text-main">
                              {imtVal > 0 ? `${imtVal} kg/m²` : "—"}
                            </span>
                          </div>
                          <span className="px-2.5 py-1 rounded-[10px] mp-pill-orange text-[10px] font-semibold">
                            {imtCat}
                          </span>
                        </div>
                      </div>
                    );
                  })()
                ) : b.formulaMode === "tkji_calc" ? (
                  (() => {
                    const totalScore = simTkjiScores.reduce((a, c) => a + c, 0);
                    const tkjiPred =
                      totalScore >= 22
                        ? "Baik Sekali"
                        : totalScore >= 18
                        ? "Baik"
                        : totalScore >= 14
                        ? "Sedang"
                        : totalScore >= 10
                        ? "Kurang"
                        : "Kurang Sekali";
                    const labels = [
                      "Lari 60m",
                      "Gantung",
                      "Sit-Up",
                      "Loncat Tegak",
                      "Lari Jauh",
                    ];

                    return (
                      <div className="space-y-2">
                        {labels.map((lbl, pIdx) => (
                          <div
                            key={lbl}
                            className="flex items-center gap-2 text-[11px]"
                          >
                            <span className="w-20 font-medium truncate mp-text-sub">
                              {lbl}
                            </span>
                            <div className="grid grid-cols-5 gap-1.5 flex-1">
                              {[1, 2, 3, 4, 5].map((val) => {
                                const active = simTkjiScores[pIdx] === val;
                                return (
                                  <button
                                    key={val}
                                    type="button"
                                    onClick={() => {
                                      const next = [...simTkjiScores];
                                      next[pIdx] = val;
                                      setSimTkjiScores(next);
                                    }}
                                    className={`h-7 rounded-[10px] font-mono text-[11px] font-semibold cursor-pointer ${
                                      active
                                        ? "mp-pill-orange"
                                        : "mp-card mp-text-sub"
                                    }`}
                                  >
                                    {val}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        <div className="p-3 rounded-[16px] flex items-center justify-between gap-2 mt-1 mp-tag-orange">
                          <div>
                            <span className="text-[10px] mp-text-sub block">
                              Total Skor Simulasi
                            </span>
                            <span className="font-mono font-semibold text-xl tracking-tight mp-text-main">
                              {totalScore} / 25
                            </span>
                          </div>
                          <span className="px-2.5 py-1 rounded-[10px] mp-pill-orange text-[10px] font-semibold">
                            {tkjiPred}
                          </span>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div
                    id={`preview-node-${b.id}-subnode-expr`}
                    className="p-3.5 rounded-[14px] flex items-center justify-center text-center overflow-x-auto mp-card"
                  >
                    {b.formulaMode === "linear" ? (
                      <span className="font-mono font-semibold text-[12.5px] mp-text-orange">
                        {b.formulaLinearExpr}
                      </span>
                    ) : (
                      <div className="flex items-center gap-2 font-mono text-[12px]">
                        {b.formulaLeft && b.formulaLeft.trim() !== "" && (
                          <span className="font-semibold mp-text-orange">
                            {b.formulaLeft} =
                          </span>
                        )}
                        <div className="inline-flex flex-col items-center">
                          <span className="mp-divider-b px-2 pb-0.5 font-medium mp-text-main">
                            {b.formulaNumerator}
                          </span>
                          <span className="px-2 pt-0.5 font-medium mp-text-azure">
                            {b.formulaDenominator}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {Array.isArray(b.formulaSteps) &&
                  b.formulaSteps.some((st) => st.expression?.trim()) && (
                    <div className="space-y-1.5">
                      {b.formulaCaseTitle &&
                        b.formulaCaseTitle.trim() !== "" && (
                          <span
                            id={`preview-node-${b.id}-subnode-casetitle`}
                            className="text-[11px] font-semibold block mp-text-orange"
                          >
                            {b.formulaCaseTitle}
                          </span>
                        )}
                      <div className="mp-divide-y">
                        {b.formulaSteps
                          .filter((st) => st.expression?.trim())
                          .map((step, stIdx) => (
                            <div
                              key={stIdx}
                              id={`preview-node-${b.id}-subnode-step-${stIdx}`}
                              className="py-1.5 flex items-center justify-between gap-2 text-[11.5px]"
                            >
                              <span className="mp-text-sub">{step.label}</span>
                              <span className="font-mono font-semibold mp-text-main">
                                {step.expression}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                {b.formulaResult && b.formulaResult.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-result`}
                    className="px-3 py-2 rounded-[12px] flex items-center justify-between text-[11.8px] mp-tag-orange"
                  >
                    <span className="font-medium mp-text-main">
                      {b.formulaResultLabel ?? "Hasil Akhir:"}
                    </span>
                    <span className="font-mono font-bold mp-text-orange">
                      {b.formulaResult}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 10. PANDUAN GERAKAN & PROSEDUR TES TKJI (`procedure`) */}
        {b.type === "procedure" && (
          <div
            className={
              isInsideContainer
                ? idx > 0
                  ? "pt-3.5 mp-divider-t space-y-2.5"
                  : "space-y-2.5"
                : "rounded-[24px] p-4.5 mp-card space-y-3"
            }
          >
            {isInsideContainer ? (
              <button
                type="button"
                onClick={() => togglePreviewCollapse(b.id)}
                className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
              >
                <h4 className="font-semibold text-[13.5px] leading-snug mp-text-main flex-1">
                  {(b.headingCode || b.procCode)?.trim() && (
                    <span className="font-mono mp-text-azure mr-1.5">
                      {(b.headingCode || b.procCode)?.trim()}.
                    </span>
                  )}
                  {b.title}
                </h4>
                <span className="mp-text-muted mt-0.5 shrink-0">
                  {isNodeCollapsed ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronUp size={14} />
                  )}
                </span>
              </button>
            ) : (
              renderChapterCardHeader(
                b.id,
                b.headingCode || b.procCode,
                b.title,
                isNodeCollapsed,
                "azure"
              )
            )}

            {!isNodeCollapsed && (
              <div className="space-y-2.5">
                {b.imageUrl && b.imageUrl.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-img`}
                    className="space-y-1"
                  >
                    <div
                      onClick={() => setZoomedImageUrl(b.imageUrl || null)}
                      className="relative cursor-zoom-in rounded-[18px] overflow-hidden mp-card-sub"
                    >
                      <img
                        src={b.imageUrl}
                        alt={b.title || "Prosedur"}
                        className="w-full max-h-56 object-contain mx-auto"
                      />
                    </div>
                    {b.imageSource && b.imageSource.trim() !== "" && (
                      <span className="text-[10px] block mp-text-muted">
                        {b.imageSource}
                      </span>
                    )}
                  </div>
                )}

                {b.procPurpose && b.procPurpose.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-purpose`}
                    className={`text-[12.4px] leading-[1.6] mp-text-body ${paragraphAlignClass}`}
                  >
                    {b.procPurposeLabel?.trim() && (
                      <strong className="font-semibold mp-text-main mr-1">
                        {b.procPurposeLabel.replace(/:$/, "")}:
                      </strong>
                    )}
                    {b.procPurpose}
                  </p>
                )}

                {b.procTools && b.procTools.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-tools`}
                    className={`text-[12.4px] leading-[1.6] mp-text-body ${paragraphAlignClass}`}
                  >
                    {b.procToolsLabel?.trim() && (
                      <strong className="font-semibold mp-text-main mr-1">
                        {b.procToolsLabel.replace(/:$/, "")}:
                      </strong>
                    )}
                    {b.procTools}
                  </p>
                )}

                {(b.procSteps || []).some((s) =>
                  String(s.label || s.text || "").trim()
                ) && (
                  <div className="space-y-2 pt-1">
                    {b.procStepsHeader && b.procStepsHeader.trim() !== "" && (
                      <span
                        id={`preview-node-${b.id}-subnode-stepsheader`}
                        className="text-[11px] font-semibold uppercase tracking-wide block mp-text-orange"
                      >
                        {b.procStepsHeader}
                      </span>
                    )}
                    {(b.procSteps || [])
                      .filter(
                        (s) => String(s.label || s.text || "").trim() !== ""
                      )
                      .map((st, sIdx) => (
                        <div
                          key={sIdx}
                          id={`preview-node-${b.id}-subnode-step-${sIdx}`}
                          className={`text-[12.4px] leading-[1.58] ${paragraphAlignClass}`}
                        >
                          {st.label?.trim() && (
                            <strong className="font-semibold mp-text-main mr-1">
                              {st.label.replace(/:$/, "")}:
                            </strong>
                          )}
                          <span className="mp-text-body">{st.text}</span>
                        </div>
                      ))}
                  </div>
                )}

                {b.procMistakes && b.procMistakes.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-mistakes`}
                    className="p-3 rounded-r-[14px] rounded-l-[6px] mp-callout-peringatan text-[12px]"
                  >
                    {b.procMistakesLabel?.trim() && (
                      <span className="text-[10px] font-semibold uppercase text-[#E11D48] block">
                        {b.procMistakesLabel}
                      </span>
                    )}
                    <p className="leading-[1.52] mt-0.5 whitespace-pre-line mp-text-main">
                      {b.procMistakes}
                    </p>
                  </div>
                )}

                {b.procBeginnerVariations &&
                  b.procBeginnerVariations.trim() !== "" && (
                    <div
                      id={`preview-node-${b.id}-subnode-variations`}
                      className="p-3 rounded-[14px] text-[12px] mp-tag-emerald"
                    >
                      {b.procVariationsLabel?.trim() && (
                        <span className="text-[10px] font-semibold uppercase block mp-text-emerald">
                          {b.procVariationsLabel}
                        </span>
                      )}
                      <p className="leading-[1.52] mt-0.5 mp-text-main">
                        {b.procBeginnerVariations}
                      </p>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}

        {/* 11. STUDI KASUS PERBANDINGAN (`case_study`) */}
        {b.type === "case_study" && (
          <div
            className={
              isInsideContainer
                ? "space-y-2.5"
                : "rounded-[24px] p-4.5 mp-card space-y-3"
            }
          >
            {!isInsideContainer &&
              renderChapterCardHeader(
                b.id,
                b.headingCode,
                b.title,
                isNodeCollapsed,
                "azure"
              )}

            {(!isNodeCollapsed || isInsideContainer) && (
              <>
                {(b.caseRows || []).some(
                  (r) =>
                    r.aspect?.trim() || r.subjectA?.trim() || r.subjectB?.trim()
                ) && (
                  <div className="mp-table-shell">
                    <table className="w-full text-left border-collapse text-[11.5px]">
                      <thead>
                        <tr
                          id={`preview-node-${b.id}-subnode-headers`}
                          className="mp-table-head"
                        >
                          <th className="p-2.5 font-semibold">Aspek</th>
                          <th className="p-2.5 font-semibold mp-text-orange">
                            {b.caseSubjectALabel}
                          </th>
                          <th className="p-2.5 font-semibold mp-text-azure">
                            {b.caseSubjectBLabel}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="mp-divide-y">
                        {(b.caseRows || []).map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            id={`preview-node-${b.id}-subnode-row-${rIdx}`}
                            className="mp-table-row"
                          >
                            <td className="p-2.5 font-semibold mp-text-main">
                              {row.aspect}
                            </td>
                            <td className="p-2.5 mp-text-body">
                              {row.subjectA}
                            </td>
                            <td className="p-2.5 mp-text-body">
                              {row.subjectB}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {b.caseKeyTakeaway && b.caseKeyTakeaway.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-takeaway`}
                    className="p-3 rounded-r-[14px] rounded-l-[6px] text-[12px] leading-[1.56] mp-callout-kesimpulan"
                  >
                    {b.caseKeyTakeawayLabel?.trim() && (
                      <strong className="text-[10px] uppercase mp-text-azure block">
                        {b.caseKeyTakeawayLabel}
                      </strong>
                    )}
                    <span className="mp-text-main">{b.caseKeyTakeaway}</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 12. SIMULASI FITT INTERAKTIF (`fitt_simulator`) — Adaptif Light/Dark */}
        {b.type === "fitt_simulator" &&
          (() => {
            const freqs = b.fittFrequencies?.length
              ? b.fittFrequencies
              : [2, 3, 4];
            const intensities = b.fittIntensities?.length
              ? b.fittIntensities
              : ["Ringan", "Sedang", "Berat"];
            const durations = b.fittDurations?.length
              ? b.fittDurations
              : [10, 15, 20];
            const types = b.fittTypes?.length
              ? b.fittTypes
              : ["Jalan cepat", "Jogging ringan", "Bersepeda"];

            const currentSel = previewFittSelection[b.id] || {
              freq: freqs[1] || 3,
              intensity: intensities[1] || "Sedang",
              duration: durations[1] || 15,
              type: types[0] || "Jalan cepat",
            };
            const totalMinutes = currentSel.freq * currentSel.duration;

            return (
              <div
                className={
                  isInsideContainer
                    ? "p-3.5 rounded-[18px] mp-card-sub space-y-2.5"
                    : "rounded-[24px] p-4.5 mp-card space-y-3"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold mp-text-main">
                    {b.title || b.overline || "Simulasi FITT"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold mp-pill-orange">
                    {totalMinutes} mnt/mgg
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {freqs.map((fVal) => (
                    <button
                      key={fVal}
                      type="button"
                      onClick={() =>
                        setPreviewFittSelection({
                          ...previewFittSelection,
                          [b.id]: { ...currentSel, freq: fVal },
                        })
                      }
                      className={`py-2 rounded-full font-semibold cursor-pointer ${
                        currentSel.freq === fVal
                          ? "mp-pill-azure"
                          : "mp-card mp-text-sub"
                      }`}
                    >
                      {fVal}x/Mgg
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {intensities.map((iVal) => (
                    <button
                      key={iVal}
                      type="button"
                      onClick={() =>
                        setPreviewFittSelection({
                          ...previewFittSelection,
                          [b.id]: { ...currentSel, intensity: iVal },
                        })
                      }
                      className={`py-2 rounded-full font-semibold cursor-pointer ${
                        currentSel.intensity === iVal
                          ? "mp-pill-orange"
                          : "mp-card mp-text-sub"
                      }`}
                    >
                      {iVal}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {durations.map((dVal) => (
                    <button
                      key={dVal}
                      type="button"
                      onClick={() =>
                        setPreviewFittSelection({
                          ...previewFittSelection,
                          [b.id]: { ...currentSel, duration: dVal },
                        })
                      }
                      className={`px-3 py-1 rounded-full text-[10.5px] font-mono font-semibold cursor-pointer ${
                        currentSel.duration === dVal
                          ? "mp-tag-azure"
                          : "mp-card mp-text-sub"
                      }`}
                    >
                      {dVal} mnt
                    </button>
                  ))}
                </div>

                <div className="p-3 rounded-[14px] mp-card text-[11.5px] leading-snug">
                  <strong className="mp-text-orange block">
                    Rancangan ({currentSel.freq} sesi/minggu):
                  </strong>
                  <span className="mp-text-body">
                    Aktivitas {currentSel.type.toLowerCase()}, intensitas{" "}
                    {currentSel.intensity.toLowerCase()}, selama{" "}
                    {currentSel.duration} menit/sesi.
                  </span>
                </div>
              </div>
            );
          })()}

        {/* 13. GRAFIK PROGRESI (`tempo_simulator`) */}
        {b.type === "tempo_simulator" && (
          <div
            className={
              isInsideContainer
                ? "space-y-2"
                : "rounded-[24px] p-4.5 mp-card space-y-2.5"
            }
          >
            {!isInsideContainer &&
              renderChapterCardHeader(
                b.id,
                b.headingCode,
                b.simulatorTitle || b.title,
                isNodeCollapsed,
                "orange"
              )}
            {(!isNodeCollapsed || isInsideContainer) && (
              <>
                {(() => {
                  const currentMethod = b.tempoMethods?.[0];
                  if (!currentMethod) return null;
                  const sIdx = previewTempoStep[b.id] || 0;
                  return (
                    <div
                      className="grid gap-2 items-end h-28 pt-2.5 px-2.5 rounded-[16px] mp-card-sub"
                      style={{
                        gridTemplateColumns: `repeat(${Math.max(
                          1,
                          currentMethod.steps.length
                        )}, minmax(0, 1fr))`,
                      }}
                    >
                      {currentMethod.steps.map((st, stepI) => {
                        const isCurrent = stepI === sIdx;
                        const heightPct =
                          st.level === 3 ? 95 : st.level === 2 ? 68 : 42;
                        return (
                          <button
                            key={stepI}
                            type="button"
                            onClick={() =>
                              setPreviewTempoStep({
                                ...previewTempoStep,
                                [b.id]: stepI,
                              })
                            }
                            className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer pb-1.5"
                          >
                            <div className="w-5 flex-1 rounded-[10px] flex items-end mp-track-bg overflow-hidden">
                              <div
                                className={`w-full rounded-[10px] ${
                                  isCurrent ? "mp-pill-orange" : "bg-[#FF6B00]/30"
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span
                              className={`text-[9.5px] font-mono font-semibold truncate w-full text-center ${
                                isCurrent ? "mp-text-orange" : "mp-text-muted"
                              }`}
                            >
                              {st.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
                {b.simulatorFootnote && b.simulatorFootnote.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-footnote`}
                    className="text-[11px] italic mp-text-muted"
                  >
                    {b.simulatorFootnote}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* 14. AKTIVITAS PEMBELAJARAN A/B (`learning_activity`) */}
        {b.type === "learning_activity" && (
          <div
            className={
              isInsideContainer
                ? "space-y-2.5"
                : "rounded-[24px] p-4.5 mp-card space-y-3"
            }
          >
            {!isInsideContainer &&
              renderChapterCardHeader(
                b.id,
                b.headingCode,
                b.title,
                isNodeCollapsed,
                "azure"
              )}
            {(!isNodeCollapsed || isInsideContainer) && (
              <div className="space-y-2.5">
                {b.activityOptionAText &&
                  b.activityOptionAText.trim() !== "" && (
                    <div
                      id={`preview-node-${b.id}-subnode-optA`}
                      className="p-3.5 rounded-r-[16px] rounded-l-[6px] text-[12.2px] mp-callout-kesimpulan"
                    >
                      {b.activityOptionATitle?.trim() && (
                        <strong className="text-[10.5px] uppercase mp-text-azure block">
                          {b.activityOptionATitle}
                        </strong>
                      )}
                      <p
                        className={`leading-[1.58] mt-1 whitespace-pre-line mp-text-main ${paragraphAlignClass}`}
                      >
                        {b.activityOptionAText}
                      </p>
                    </div>
                  )}
                {b.activityOptionBText &&
                  b.activityOptionBText.trim() !== "" && (
                    <div
                      id={`preview-node-${b.id}-subnode-optB`}
                      className="p-3.5 rounded-r-[16px] rounded-l-[6px] text-[12.2px] mp-callout-pemantik"
                    >
                      {b.activityOptionBTitle?.trim() && (
                        <strong className="text-[10.5px] uppercase block mp-text-orange">
                          {b.activityOptionBTitle}
                        </strong>
                      )}
                      <p
                        className={`leading-[1.58] mt-1 whitespace-pre-line mp-text-main ${paragraphAlignClass}`}
                      >
                        {b.activityOptionBText}
                      </p>
                    </div>
                  )}
                {b.activityNote && b.activityNote.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-note`}
                    className="text-[11px] italic mp-text-muted"
                  >
                    {b.activityNote}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 15. REFLEKSI PEMAHAMAN (`reflection`) — Adaptif Light/Dark */}
        {b.type === "reflection" && (
          <div className="rounded-[24px] p-4.5 space-y-3 mp-hero-adaptive">
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "orange"
            )}

            {!isNodeCollapsed && (
              <div className="pt-3 mp-divider-t space-y-3">
                {(b.reflectionPrompt?.trim() || triggerQuestion?.trim()) && (
                  <p
                    id={`preview-node-${b.id}-subnode-prompt`}
                    className="text-[13px] font-medium leading-[1.6] mp-text-main"
                  >
                    {b.reflectionPrompt || triggerQuestion}
                  </p>
                )}

                {b.reflectionGuide && b.reflectionGuide.trim() !== "" && (
                  <div
                    id={`preview-node-${b.id}-subnode-guide`}
                    className="p-3 rounded-[14px] mp-card-sub text-[11.8px] leading-[1.54]"
                  >
                    {b.reflectionGuideLabel?.trim() && (
                      <strong className="mp-text-orange block mb-0.5 text-[10.5px] uppercase">
                        {b.reflectionGuideLabel}
                      </strong>
                    )}
                    <span className="mp-text-sub">{b.reflectionGuide}</span>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!simulatedReflectionInput.trim()) {
                      triggerDynamicIsland(
                        "Jawaban Refleksi Kosong",
                        "Ketik contoh jawaban refleksi terlebih dahulu.",
                        "info"
                      );
                      return;
                    }
                    setSimulatedReflectionSent(true);
                    triggerDynamicIsland(
                      "Contoh Refleksi Terkirim",
                      "Jawaban siswa nantinya akan masuk ke Ruang Koreksi Guru.",
                      "success"
                    );
                  }}
                  className="pl-3.5 pr-1.5 py-1.5 rounded-full mp-card-sub text-[12px] flex items-center justify-between gap-2"
                >
                  <input
                    type="text"
                    value={simulatedReflectionInput}
                    onChange={(e) => {
                      setSimulatedReflectionInput(e.target.value);
                      setSimulatedReflectionSent(false);
                    }}
                    placeholder="Ketik jawaban refleksi Anda..."
                    className="flex-1 bg-transparent outline-none text-[12px] mp-text-main"
                  />
                  <button
                    type="submit"
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer mp-pill-orange"
                    title="Uji Kirim Jawaban"
                  >
                    {simulatedReflectionSent ? (
                      <Check size={13} />
                    ) : (
                      <Send size={12} />
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* 16. ASESMEN FORMATIF (`quiz`) — Tombol Periksa Jawaban Rapi di Dalam Kartu */}
        {b.type === "quiz" && (
          <div className="rounded-[24px] p-4.5 mp-card">
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "azure"
            )}

            {!isNodeCollapsed && (
              <div className="mt-3 pt-3 mp-divider-t space-y-3">
                {b.question && b.question.trim() !== "" && (
                  <p
                    id={`preview-node-${b.id}-subnode-question`}
                    className="text-[12.8px] font-medium leading-[1.6] mp-text-main"
                  >
                    {b.question}
                  </p>
                )}

                <div className="space-y-2">
                  {(b.options || []).map((opt) => {
                    const chosen = previewQuizSelected[b.id] === opt.key;
                    const isChecked = Boolean(previewQuizChecked[b.id]);
                    const isCorrect = opt.key === b.correctOption;

                    return (
                      <button
                        key={opt.key}
                        id={`preview-node-${b.id}-subnode-opt-${opt.key}`}
                        type="button"
                        onClick={() => {
                          setPreviewQuizSelected({
                            ...previewQuizSelected,
                            [b.id]: opt.key,
                          });
                          setPreviewQuizChecked({
                            ...previewQuizChecked,
                            [b.id]: false,
                          });
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-[14px] text-[12px] cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                          chosen
                            ? isChecked
                              ? isCorrect
                                ? "mp-tag-emerald font-semibold"
                                : "mp-tag-rose font-semibold"
                              : "mp-tag-orange font-semibold"
                            : "mp-card-sub mp-text-body"
                        }`}
                      >
                        <span className="leading-snug">
                          <strong className="font-mono mr-1.5">
                            {opt.key}.
                          </strong>
                          {opt.text}
                        </span>
                        {chosen && <Check size={13} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewQuizChecked({
                        ...previewQuizChecked,
                        [b.id]: true,
                      })
                    }
                    className="px-4 py-2 rounded-full text-[11.5px] font-semibold cursor-pointer mp-pill-orange"
                  >
                    Periksa Jawaban
                  </button>
                  {previewQuizChecked[b.id] && (
                    <span className="px-2.5 py-1 text-[10.5px] font-mono font-semibold mp-tag-emerald">
                      Kunci: {b.correctOption}
                    </span>
                  )}
                </div>

                {previewQuizChecked[b.id] &&
                  b.explanation &&
                  b.explanation.trim() !== "" && (
                    <div
                      id={`preview-node-${b.id}-subnode-explanation`}
                      className="p-3 rounded-[14px] text-[11.8px] leading-[1.56] mp-card-sub mp-text-body"
                    >
                      {b.explanation}
                    </div>
                  )}
              </div>
            )}
          </div>
        )}

        {/* 17. GLOSARIUM (`glossary`) — Baris Bersih dengan Hairline Divider (Tanpa Kotak Dalam) */}
        {b.type === "glossary" && (
          <div className="rounded-[24px] p-4.5 mp-card">
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "azure",
              <span className="px-2 py-0.5 text-[9.5px] font-mono font-semibold mp-tag-orange">
                {(b.glossaryItems || []).length} Istilah
              </span>
            )}
            {!isNodeCollapsed && (
              <div className="mt-3 pt-1 mp-divider-t mp-divide-y">
                {(b.glossaryItems || [])
                  .filter((gi) => gi.term?.trim() || gi.definition?.trim())
                  .map((gi, gIdx) => (
                    <div
                      key={gIdx}
                      id={`preview-node-${b.id}-subnode-term-${gIdx}`}
                      className="py-2.5 text-[12.2px] leading-[1.54]"
                    >
                      <strong className="font-semibold block mp-text-orange">
                        {gi.term}
                      </strong>
                      <span className="mp-text-body">{gi.definition}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* 18. KOTAK LIPAT (`collapsible`) */}
        {b.type === "collapsible" && (
          <div
            className={
              isInsideContainer
                ? "space-y-2"
                : "rounded-[24px] p-4.5 mp-card space-y-2.5"
            }
          >
            {renderChapterCardHeader(
              b.id,
              b.headingCode,
              b.title,
              isNodeCollapsed,
              "orange"
            )}
            {!isNodeCollapsed && (
              <div className="pt-2 mp-divider-t mp-divide-y">
                {(b.collapsibleItems || []).map((ci, cIdx) => (
                  <div
                    key={cIdx}
                    id={`preview-node-${b.id}-subnode-item-${cIdx}`}
                    className="py-2 text-[12.2px]"
                  >
                    {ci.label && (
                      <strong className="font-semibold block mp-text-main">
                        {ci.label}
                      </strong>
                    )}
                    {ci.text && (
                      <span className="leading-[1.54] block mt-0.5 mp-text-body">
                        {ci.text}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 19. VIDEO PEMBELAJARAN (`video`) */}
        {b.type === "video" && b.videoUrl && (
          <div>
            {renderYouTubeAttachmentPreview(
              b.videoUrl,
              b.title || "",
              b.value || "",
              b.id
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // 9. BINGKAI UTAMA SIMULATOR HP (1:1 DENGAN FLUTTER TERBARU + BOTTOM DOCK)
  // ==========================================================================
  const renderStudioLivePreview = () => {
    const viewportClass =
      previewViewport === 440
        ? "materi-viewport-promax"
        : previewViewport === 393
        ? "materi-viewport-425"
        : previewViewport === 320
        ? "materi-viewport-320"
        : "materi-viewport-768";

    const totalAllCount = countTotalBlocksRecursive(contentBlocks);
    const chapterCount = Math.max(
      1,
      contentBlocks.filter((b) => b.type === "section_container").length
    );

    const handlePhoneScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const pct = Math.min(
        100,
        Math.max(0, Math.round((el.scrollTop / maxScroll) * 100))
      );
      setPhoneScrollPct(pct);
    };

    const pjokCategories = ["Semua", "Kebugaran", "TKJI", "Teknik", "FITT"];

    const phoneFilteredMaterials = materials.filter((mat) => {
      const titleLow = String(mat.unit_name || "").toLowerCase();
      if (phoneBrowseSearch.trim()) {
        if (!titleLow.includes(phoneBrowseSearch.toLowerCase())) return false;
      }
      if (phoneBrowseCategory === "Semua") return true;
      if (phoneBrowseCategory === "Kebugaran")
        return (
          titleLow.includes("kebugaran") ||
          titleLow.includes("daya tahan") ||
          titleLow.includes("konsep")
        );
      if (phoneBrowseCategory === "TKJI")
        return (
          titleLow.includes("tkji") ||
          titleLow.includes("imt") ||
          titleLow.includes("ukur") ||
          titleLow.includes("analisis")
        );
      if (phoneBrowseCategory === "Teknik")
        return (
          titleLow.includes("kekuatan") ||
          titleLow.includes("kelenturan") ||
          titleLow.includes("gerak") ||
          titleLow.includes("keterampilan")
        );
      if (phoneBrowseCategory === "FITT")
        return (
          titleLow.includes("fitt") ||
          titleLow.includes("strategi") ||
          titleLow.includes("program")
        );
      return true;
    });

    const videoCategories = Array.from(
      new Set([
        "Semua",
        ...practiceVideos
          .map((v) => String(v.category || "").trim())
          .filter(Boolean),
      ])
    );

    const phoneFilteredVideos = practiceVideos.filter((v) => {
      if (phoneVideoCategory === "Semua") return true;
      return String(v.category || "").trim() === phoneVideoCategory;
    });

    const granularFilterTabs: {
      key: GranularPreviewFilter;
      label: string;
    }[] = [
      { key: "all", label: `Semua (${contentBlocks.length})` },
      { key: "text", label: "Teks" },
      { key: "table", label: "Tabel" },
      { key: "image", label: "Gambar" },
      { key: "formula", label: "Rumus" },
      { key: "procedure", label: "Prosedur" },
      { key: "case_fitt", label: "Kasus" },
      { key: "evaluation", label: "Refleksi & Soal" },
      { key: "glossary", label: "Glosarium" },
    ];

    const hasAnyClosedChapters = Object.keys(previewCollapsedNodes).length > 0;

    return (
      <div className="w-full h-full flex flex-col rounded-[26px] overflow-hidden edufit-card-primary shadow-xl border border-hairline">
        {/* TOP BAR KENDALI SIMULATOR ADMIN */}
        <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 border-b border-hairline edufit-card-secondary shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPreviewStage("overview")}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                previewStage === "overview" ? "seg-btn-active" : "seg-btn-idle"
              }`}
            >
              Pustaka ({materials.length})
            </button>
            <button
              type="button"
              onClick={() => setPreviewStage("detail")}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                previewStage === "detail" ? "seg-btn-active" : "seg-btn-idle"
              }`}
            >
              Isi Materi
            </button>
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-xl edufit-surface-subtle">
            <button
              type="button"
              onClick={() => setPreviewPhoneDark(!previewPhoneDark)}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-bold flex items-center gap-1 cursor-pointer ${
                !previewPhoneDark ? "seg-btn-active" : "seg-btn-idle"
              }`}
              title="Ubah Tema Layar HP (Light / Dark)"
            >
              {previewPhoneDark ? <Moon size={10} /> : <Sun size={10} />}
              <span>{previewPhoneDark ? "Dark" : "Light"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setPreviewTextAlign(
                  previewTextAlign === "left" ? "justify" : "left"
                )
              }
              className={`px-2 py-1 rounded-lg text-[9.5px] font-bold flex items-center gap-1 cursor-pointer ${
                previewTextAlign === "justify"
                  ? "seg-btn-active"
                  : "seg-btn-idle"
              }`}
            >
              {previewTextAlign === "justify" ? (
                <AlignJustify size={10} />
              ) : (
                <AlignLeft size={10} />
              )}
              <span>{previewTextAlign === "justify" ? "Justify" : "Kiri"}</span>
            </button>

            <button
              type="button"
              onClick={() => setPreviewParagraphIndent(!previewParagraphIndent)}
              className={`px-2 py-1 rounded-lg text-[9.5px] font-bold flex items-center gap-1 cursor-pointer ${
                previewParagraphIndent ? "seg-btn-active" : "seg-btn-idle"
              }`}
            >
              <Indent size={10} />
              <span>Indent</span>
            </button>
          </div>

          <div className="flex items-center gap-0.5 p-0.5 rounded-xl edufit-surface-subtle">
            {(
              [
                { w: 440, label: "Pro Max" },
                { w: 393, label: "393" },
                { w: 320, label: "320" },
                { w: 768, label: "768" },
              ] as const
            ).map((bp) => (
              <button
                key={bp.w}
                type="button"
                onClick={() => setPreviewViewport(bp.w)}
                className={`py-1 px-2 rounded-lg text-[9px] font-bold font-mono cursor-pointer ${
                  previewViewport === bp.w ? "seg-btn-active" : "seg-btn-idle"
                }`}
              >
                {bp.label}
              </button>
            ))}
          </div>
        </div>

        {/* PANGGUNG LAYAR HP (1:1 FLUTTER MOBILE TERBARU) */}
        <div
          style={{ padding: "8px" }}
          className="flex-1 min-h-0 overflow-hidden flex items-stretch justify-center materi-device-stage relative"
        >
          <div
            style={{ height: "100%", maxHeight: "100%" }}
            className={`materi-device-viewport ${viewportClass} edufit-mobile-preview ${
              !previewPhoneDark ? "is-light" : ""
            } h-full max-h-full flex flex-col overflow-hidden isolate relative mp-canvas-surface`}
          >
            {/* STATUS BAR BERSIH (TANPA DYNAMIC ISLAND DUPLIKAT) */}
            <div className="shrink-0 w-full px-5 pt-2.5 pb-1 flex items-center justify-between z-20 select-none mp-bar">
              <span className="text-[11px] font-semibold font-mono tracking-tight mp-text-main">
                16.15
              </span>
              <div className="flex items-center gap-1.5 mp-text-main opacity-80">
                <Signal size={11} strokeWidth={2.2} />
                <Wifi size={11} strokeWidth={2.2} />
                <BatteryCharging size={13} strokeWidth={2.2} />
              </div>
            </div>

            {/* LAYAR 1: PUSTAKA MATERI (SELARAS DASHBOARD / PROFIL / RAPOR) */}
            {previewStage === "overview" ? (
              <>
                <div
                  ref={previewScrollContainerRef}
                  onScroll={handlePhoneScroll}
                  className="materi-phone-screen flex-1 min-h-0 overflow-y-auto pb-6 px-4.5 pt-2 space-y-5"
                >
                  {/* Top Header (Identik dengan Profil & Pengaturan) */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-[20px] font-semibold tracking-tight leading-tight mp-text-main">
                        Pustaka Materi
                      </h2>
                      <p className="text-[12px] font-light mp-text-muted mt-0.5">
                        Kelas {activeGrade} · PJOK Fase{" "}
                        {activeGrade === 10 ? "E" : "F"}
                      </p>
                    </div>
                    <span className="px-3 py-1 text-[11px] font-semibold mp-tag-orange shrink-0">
                      Fase {activeGrade === 10 ? "E" : "F"}
                    </span>
                  </div>

                  {/* Hero Metrik Ringkas Langsung di Kanvas (Identik Dashboard & Rapor) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] mp-text-sub">
                        Katalog Pembelajaran
                      </span>
                      <span className="text-[12px] font-medium mp-text-orange">
                        {materials.length} Unit Aktif
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[44px] font-light font-mono tracking-tight leading-none mp-text-main">
                        {materials.length}
                      </span>
                      <span className="text-[14px] font-light mp-text-sub">
                        unit · {practiceVideos.length} video praktik
                      </span>
                    </div>

                    {/* 2 Action Pills (Identik Materi | Rapor di Dashboard) */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setPhoneCatalogTab("units")}
                        className={`h-11 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          phoneCatalogTab === "units"
                            ? "mp-pill-orange"
                            : "mp-card mp-text-sub"
                        }`}
                      >
                        <BookOpen size={14} />
                        <span>Modul ({materials.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhoneCatalogTab("videos")}
                        className={`h-11 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          phoneCatalogTab === "videos"
                            ? "mp-pill-azure"
                            : "mp-card mp-text-sub"
                        }`}
                      >
                        <Play size={14} />
                        <span>Video ({practiceVideos.length})</span>
                      </button>
                    </div>
                  </div>

                  {phoneCatalogTab === "videos" ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {videoCategories.map((cat) => {
                          const active = phoneVideoCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setPhoneVideoCategory(cat)}
                              className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                                active
                                  ? "mp-pill-azure"
                                  : "mp-card mp-text-sub"
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>

                      {phoneFilteredVideos.length === 0 ? (
                        <div className="rounded-[24px] p-6 text-center mp-card">
                          <p className="text-xs mp-text-sub">
                            Belum ada video panduan pada kategori ini.
                          </p>
                        </div>
                      ) : (
                        phoneFilteredVideos.map((v) => (
                          <div
                            key={v.id}
                            className="rounded-[24px] p-4.5 space-y-2.5 mp-card"
                          >
                            <span className="inline-block px-2.5 py-0.5 text-[10px] font-semibold mp-tag-azure">
                              {v.category || "Umum"} ·{" "}
                              {v.duration_label || "3-5 Menit"}
                            </span>
                            <h4 className="text-[14px] font-semibold leading-snug mp-text-main">
                              {v.title}
                            </h4>
                            {v.technique_steps && (
                              <p className="text-[12px] leading-relaxed mp-text-body line-clamp-3">
                                {v.technique_steps}
                              </p>
                            )}
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              {v.video_url && (
                                <a
                                  href={v.video_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="py-2 rounded-full text-[11.5px] font-semibold flex items-center justify-center gap-1.5 mp-card-sub mp-text-main"
                                >
                                  <Play size={11} className="mp-text-azure" />
                                  Tonton
                                </a>
                              )}
                              <span
                                className={`py-2 rounded-full text-[11.5px] font-semibold flex items-center justify-center gap-1.5 mp-pill-orange ${
                                  !v.video_url ? "col-span-2" : ""
                                }`}
                              >
                                <Check size={11} /> Catat Jurnal
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Bilah Pencarian & Filter Kategori Ramping */}
                      <div className="space-y-2.5">
                        <div className="px-4 py-2.5 rounded-full flex items-center gap-2.5 mp-input-box">
                          <Search size={14} className="mp-text-muted shrink-0" />
                          <input
                            type="text"
                            value={phoneBrowseSearch}
                            onChange={(e) =>
                              setPhoneBrowseSearch(e.target.value)
                            }
                            placeholder={`Cari unit Kelas ${activeGrade}...`}
                            className="flex-1 bg-transparent text-[12.2px] outline-none mp-text-main"
                          />
                          {phoneBrowseSearch && (
                            <button
                              type="button"
                              onClick={() => setPhoneBrowseSearch("")}
                              className="mp-text-muted cursor-pointer"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                          {pjokCategories.map((cat) => {
                            const active = phoneBrowseCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setPhoneBrowseCategory(cat)}
                                className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-all ${
                                  active
                                    ? "mp-pill-orange font-semibold"
                                    : "mp-card mp-text-sub"
                                }`}
                              >
                                {cat === "TKJI" ? "TKJI & IMT" : cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Daftar Unit Bersih dalam 1 Kartu Putih Terpadu (Identik Profil & Pengaturan) */}
                      <div className="rounded-[26px] p-4.5 mp-card space-y-2">
                        <div className="flex items-center justify-between pb-1">
                          <span className="text-[14.5px] font-semibold mp-text-main">
                            Daftar Unit ({phoneFilteredMaterials.length})
                          </span>
                          {phoneBrowseCategory !== "Semua" && (
                            <button
                              type="button"
                              onClick={() => setPhoneBrowseCategory("Semua")}
                              className="text-[11px] font-semibold mp-text-orange cursor-pointer"
                            >
                              Semua
                            </button>
                          )}
                        </div>

                        {phoneFilteredMaterials.length === 0 ? (
                          <p className="py-6 text-center text-xs mp-text-muted">
                            Tidak ada unit materi yang cocok.
                          </p>
                        ) : (
                          <div className="mp-divide-y">
                            {phoneFilteredMaterials.map((mat, mIdx) => {
                              const isSelected =
                                activePreviewMaterialInList?.id === mat.id;
                              const cached = parsedMaterialsCache[mat.id] || {
                                totalParts: 4,
                                chapters: 2,
                              };
                              const readCnt =
                                completedProgressByMaterialMap[mat.id] || 0;

                              return (
                                <div
                                  key={mat.id}
                                  onClick={() =>
                                    handleSelectMaterialForLivePreview(
                                      mat,
                                      true
                                    )
                                  }
                                  className="py-3.5 flex items-center gap-3 cursor-pointer group"
                                >
                                  <div
                                    className={`w-12 h-12 rounded-[15px] flex items-center justify-center font-mono font-semibold text-xs overflow-hidden relative shrink-0 ${
                                      isSelected
                                        ? "mp-pill-orange"
                                        : "mp-tag-orange"
                                    }`}
                                  >
                                    {isValidMobileImageUrl(mat.image_url) && (
                                      <img
                                        src={mat.image_url}
                                        alt={mat.unit_name}
                                        onError={(e) => {
                                          (
                                            e.currentTarget as HTMLImageElement
                                          ).style.display = "none";
                                        }}
                                        className="w-full h-full object-cover absolute inset-0"
                                      />
                                    )}
                                    <span>U{mIdx + 1}</span>
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-[13px] font-semibold leading-snug line-clamp-2 mp-text-main">
                                      {mat.unit_name}
                                    </h4>
                                    <p className="text-[11px] mp-text-muted mt-0.5 truncate">
                                      {cached.chapters} Bab ·{" "}
                                      {cached.totalParts} Bagian · {readCnt}{" "}
                                      Siswa
                                    </p>
                                  </div>

                                  <ChevronRight
                                    size={16}
                                    className="mp-text-muted shrink-0 group-hover:translate-x-0.5 transition-transform"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* BOTTOM NAVIGATION BAR 1:1 MOBILE EDUFIT (Beranda | Belajar | Latihan | Profil) */}
                <div className="shrink-0 w-full px-3 pt-2 pb-2.5 rounded-t-[22px] mp-bottom-nav grid grid-cols-4 items-center text-center select-none">
                  {[
                    { label: "Beranda", icon: Home, active: false },
                    { label: "Belajar", icon: BookOpen, active: true },
                    { label: "Latihan", icon: Dumbbell, active: false },
                    { label: "Profil", icon: User, active: false },
                  ].map((nav) => {
                    const NavIcon = nav.icon;
                    return (
                      <div
                        key={nav.label}
                        className="flex flex-col items-center gap-0.5"
                      >
                        <div
                          className={`w-11 h-7 rounded-full flex items-center justify-center ${
                            nav.active
                              ? "mp-bottom-nav-pill"
                              : "mp-text-muted"
                          }`}
                        >
                          <NavIcon size={16} strokeWidth={2} />
                        </div>
                        <span
                          className={`text-[10px] font-medium ${
                            nav.active
                              ? "mp-bottom-nav-active-label font-semibold"
                              : "mp-text-muted"
                          }`}
                        >
                          {nav.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* LAYAR 2: RUANG BACA CLEAN EDITORIAL (1 BARIS HEADER + 1 GARIS PROGRES) */
              <>
                <div className="shrink-0 w-full px-4 pt-1 pb-2.5 flex items-center gap-2.5 z-20 mp-bar">
                  <button
                    type="button"
                    onClick={() => setPreviewStage("overview")}
                    className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0 mp-circle-btn"
                    title="Kembali ke Pustaka"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <span className="text-[13.5px] font-semibold truncate block mp-text-main leading-tight">
                      {unitName || "Isi Materi"}
                    </span>
                    <span className="text-[10.8px] mp-text-muted block mt-0.5 truncate">
                      Kelas {activeGrade} · {phoneScrollPct}% dibaca
                      {previewSectionFilter !== "all"
                        ? ` · Filter aktif`
                        : ""}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPhoneIslandExpanded(!phoneIslandExpanded)
                    }
                    className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0 ${
                      phoneIslandExpanded
                        ? "mp-pill-orange"
                        : "mp-circle-btn"
                    }`}
                    title="Pengaturan Baca & Lompat Bab"
                  >
                    {phoneIslandExpanded ? (
                      <X size={15} />
                    ) : (
                      <Sliders size={15} />
                    )}
                  </button>
                </div>

                {/* Single Clean 2.5px Progress Line */}
                <div className="shrink-0 w-full h-[2.5px] mp-track-bg">
                  <div
                    className="h-full bg-[#FF6B00] transition-all duration-150"
                    style={{ width: `${Math.max(4, phoneScrollPct)}%` }}
                  />
                </div>

                {/* Popover Pengaturan Baca, Filter, & Lompat Bab (Terbuka hanya saat diklik) */}
                {phoneIslandExpanded && (
                  <div className="mx-4 mt-2.5 mb-1 p-4 rounded-[22px] mp-card shadow-xl z-30 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold mp-text-main">
                        Pengaturan Baca &amp; Navigasi
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (hasAnyClosedChapters) {
                            setPreviewCollapsedNodes({});
                          } else {
                            const map: Record<string, boolean> = {};
                            contentBlocks.forEach((b) => {
                              map[b.id] = true;
                            });
                            setPreviewCollapsedNodes(map);
                          }
                        }}
                        className="text-[11px] font-semibold mp-text-orange cursor-pointer"
                      >
                        {hasAnyClosedChapters
                          ? "Buka Semua Bab"
                          : "Lipat Semua Bab"}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTextAlign(
                            previewTextAlign === "left" ? "justify" : "left"
                          )
                        }
                        className={`flex-1 py-2 rounded-full text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          previewTextAlign === "justify"
                            ? "mp-pill-azure"
                            : "mp-card-sub mp-text-sub"
                        }`}
                      >
                        {previewTextAlign === "justify" ? (
                          <AlignJustify size={12} />
                        ) : (
                          <AlignLeft size={12} />
                        )}
                        <span>
                          {previewTextAlign === "justify"
                            ? "Rata Kiri-Kanan"
                            : "Rata Kiri"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPreviewParagraphIndent(!previewParagraphIndent)
                        }
                        className={`flex-1 py-2 rounded-full text-[11px] font-semibold cursor-pointer ${
                          previewParagraphIndent
                            ? "mp-pill-azure"
                            : "mp-card-sub mp-text-sub"
                        }`}
                      >
                        Indentasi: {previewParagraphIndent ? "Aktif" : "Mati"}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider mp-text-muted block">
                        Lompat Bab ({contentBlocks.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {contentBlocks.map((blk, bIdx) => (
                          <button
                            key={blk.id}
                            type="button"
                            onClick={() => {
                              setPhoneIslandExpanded(false);
                              setPreviewSectionFilter("all");
                              scrollPreviewToBlock(
                                blk.id,
                                undefined,
                                false,
                                blk.headingCode || `#${bIdx + 1}`
                              );
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold font-mono cursor-pointer ${
                              activeFocusedBlockId === blk.id
                                ? "mp-pill-orange"
                                : "mp-card-sub mp-text-main"
                            }`}
                          >
                            {blk.headingCode || `#${bIdx + 1}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider mp-text-muted block">
                        Filter Konten
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {granularFilterTabs.map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => {
                              setPreviewSectionFilter(tab.key);
                              setPhoneIslandExpanded(false);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${
                              previewSectionFilter === tab.key
                                ? "mp-pill-orange"
                                : "mp-card-sub mp-text-sub"
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Konten Bacaan Editorial */}
                <div
                  ref={previewScrollContainerRef}
                  onScroll={handlePhoneScroll}
                  className="materi-phone-screen flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-10"
                >
                  <div
                    className={`${
                      isCompact320 ? "px-3" : "px-4"
                    } pt-3.5 space-y-3.5`}
                  >
                    {/* Hero Unit Adaptif (Putih Bersih di Light Mode, Obsidian di Dark Mode) */}
                    <div
                      id="preview-node-hero-cover"
                      className="rounded-[24px] overflow-hidden mp-hero-adaptive"
                    >
                      {isValidMobileImageUrl(imageUrl) && (
                        <div className="relative h-40 w-full mp-card-sub">
                          <img
                            src={imageUrl}
                            alt="Sampul"
                            onError={(e) => {
                              (
                                e.currentTarget as HTMLImageElement
                              ).style.display = "none";
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-4.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 text-[10px] font-semibold mp-tag-orange">
                            Fase {activeGrade === 10 ? "E" : "F"} · Kelas{" "}
                            {activeGrade}
                          </span>
                          <span className="text-[11px] font-mono mp-text-muted">
                            ~{estimatedReadMinutes} mnt baca
                          </span>
                        </div>
                        <h2 className="text-[16px] font-semibold leading-snug tracking-tight mp-text-main">
                          {unitName || "Judul Unit Pembelajaran"}
                        </h2>
                        <p className="text-[11.5px] mp-text-sub">
                          {chapterCount} Bab Utama · {totalAllCount} Bagian
                          Materi
                        </p>
                      </div>
                    </div>

                    {previewSectionFilter !== "all" && (
                      <div className="flex items-center justify-between px-3.5 py-2 rounded-full mp-tag-orange text-[11px] font-semibold">
                        <span>
                          Filter:{" "}
                          {granularFilterTabs.find(
                            (t) => t.key === previewSectionFilter
                          )?.label || previewSectionFilter}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewSectionFilter("all")}
                          className="underline cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                    )}

                    {mediaUrl && previewSectionFilter === "all" && (
                      <div>
                        {renderYouTubeAttachmentPreview(
                          mediaUrl,
                          "Video Pengantar Unit",
                          "",
                          "intro_hero_video"
                        )}
                      </div>
                    )}

                    {filteredPreviewBlocks.length === 0 ? (
                      <div className="rounded-[24px] p-6 text-center space-y-2.5 mp-card">
                        <p className="text-xs font-medium mp-text-main">
                          Belum ada bagian pada filter ini.
                        </p>
                        <button
                          type="button"
                          onClick={() => setPreviewSectionFilter("all")}
                          className="px-4 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer mp-pill-orange"
                        >
                          Tampilkan Semua
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3.5 pb-4">
                        {filteredPreviewBlocks.map((b, idx) =>
                          renderPreviewBlockNode(b, idx, false)
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* TOMBOL GULIR MANUAL & AUTO-SCROLL */}
          <div className="absolute right-3 bottom-5 z-40 flex flex-col items-center gap-1.5 p-1.5 rounded-full bg-[#18181b]/90 text-white shadow-xl backdrop-blur-md border border-white/15">
            <button
              type="button"
              onClick={() => handleManualPhoneScroll("top")}
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              title="Ke Paling Atas"
            >
              <ChevronsUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleManualPhoneScroll("up")}
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              title="Gulir Naik"
            >
              <ChevronUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => setAutoSyncPreviewScroll(!autoSyncPreviewScroll)}
              className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-[8px] font-mono font-bold ${
                autoSyncPreviewScroll
                  ? "bg-gradient-to-br from-[#FF831F] to-[#FF6B00] text-white"
                  : "bg-white/15 text-white/60"
              }`}
              title={
                autoSyncPreviewScroll
                  ? "Gulir Otomatis Aktif (Klik untuk Matikan)"
                  : "Gulir Otomatis Mati (Klik untuk Aktifkan)"
              }
            >
              AUTO
            </button>
            <button
              type="button"
              onClick={() => handleManualPhoneScroll("down")}
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              title="Gulir Turun"
            >
              <ChevronDown size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleManualPhoneScroll("bottom")}
              className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              title="Ke Paling Bawah"
            >
              <ChevronsDown size={14} />
            </button>
          </div>
        </div>

        {/* LIGHTBOX PERBESAR GAMBAR */}
        <AnimatePresence>
          {zoomedImageUrl && (
            <div
              onClick={() => setZoomedImageUrl(null)}
              className="fixed inset-0 z-[140] bg-black/88 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
            >
              <div className="relative max-w-3xl w-full">
                <button
                  type="button"
                  onClick={() => setZoomedImageUrl(null)}
                  className="absolute -top-11 right-0 px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer bg-gradient-to-br from-[#FF831F] to-[#FF6B00] text-white shadow-lg"
                >
                  <X size={14} /> Tutup Gambar
                </button>
                <img
                  src={zoomedImageUrl}
                  alt="Perbesar Gambar"
                  className="w-full max-h-[82vh] object-contain rounded-2xl bg-[#161619] p-2"
                />
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // ==========================================================================
  // 10. EDITOR UNIVERSAL BLOCK TREE (ADMIN COOL ARCHITECTURAL EMERALD)
  // ==========================================================================
  const renderPointStyleSelector = (
    currentStyle: SubPointStyle | undefined,
    onSelectStyle: (style: SubPointStyle) => void
  ) => {
    const activeStyle = currentStyle || "alpha_lower";
    return (
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl edufit-surface-subtle">
        <span className="text-[10px] font-bold uppercase opacity-60 px-2">
          Penomoran:
        </span>
        {POINT_STYLE_OPTIONS.map((opt) => {
          const active = activeStyle === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectStyle(opt.key);
              }}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono cursor-pointer ${
                active ? "seg-btn-active shadow-2xs" : "seg-btn-idle"
              }`}
              title={opt.label}
            >
              {opt.sample}
            </button>
          );
        })}
      </div>
    );
  };

  const renderBulkConverterBox = (
    helperKey: string,
    buttonText: string,
    helperTitle: string,
    placeholderText: string,
    onApplyBulkText: (rawText: string) => void
  ) => {
    const isOpen = openBulkHelperKey === helperKey;
    const bufferVal = bulkPasteBuffer[helperKey] || "";

    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenBulkHelperKey(isOpen ? null : helperKey);
          }}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ${
            isOpen ? "btn-role-primary" : "badge-tint-role"
          }`}
        >
          <ClipboardPaste size={12} />
          <span>{isOpen ? `Tutup ${buttonText}` : buttonText}</span>
        </button>

        {isOpen && (
          <div className="p-3.5 rounded-2xl border border-hairline edufit-card-secondary space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase text-role-accent">
                {helperTitle}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!bufferVal.trim()) {
                    triggerDynamicIsland(
                      "Kotak Teks Kosong",
                      "Tempelkan teks terlebih dahulu sebelum menerapkan.",
                      "error"
                    );
                    return;
                  }
                  onApplyBulkText(bufferVal);
                  setBulkPasteBuffer({
                    ...bulkPasteBuffer,
                    [helperKey]: "",
                  });
                  setOpenBulkHelperKey(null);
                }}
                className="px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase cursor-pointer btn-role-primary"
              >
                Terapkan Sekarang
              </button>
            </div>
            <textarea
              rows={3}
              value={bufferVal}
              onChange={(e) =>
                setBulkPasteBuffer({
                  ...bulkPasteBuffer,
                  [helperKey]: e.target.value,
                })
              }
              placeholder={placeholderText}
              className="w-full p-2.5 rounded-xl text-xs font-mono leading-relaxed outline-none edufit-card-primary"
            />
          </div>
        )}
      </div>
    );
  };

  const renderUniversalInsertPicker = (
    pickerId: string,
    buttonLabel: string,
    onSelect: (item: (typeof UNIVERSAL_INSERT_CATALOG)[number]) => void
  ) => {
    const isOpen = openUniversalPickerId === pickerId;
    return (
      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {UNIVERSAL_INSERT_CATALOG.slice(0, 8).map((item) => {
            const IconComp = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(item);
                }}
                className={`px-3 py-1.5 rounded-xl text-[10.5px] font-bold flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-[1.02] ${item.badgeClass}`}
              >
                <IconComp size={12} />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenUniversalPickerId(isOpen ? null : pickerId);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
              isOpen ? "btn-role-primary" : "edufit-card-primary !rounded-xl"
            }`}
          >
            <Plus size={12} />
            <span>{isOpen ? "Tutup Pilihan" : buttonLabel}</span>
          </button>
        </div>

        {isOpen && (
          <div className="p-3 rounded-2xl border border-hairline edufit-card-secondary grid grid-cols-2 sm:grid-cols-4 gap-2">
            {UNIVERSAL_INSERT_CATALOG.map((item) => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(item);
                  }}
                  className="p-2.5 rounded-xl text-left flex items-center gap-2 text-[11px] font-bold cursor-pointer edufit-card-primary !rounded-xl hover:opacity-85"
                >
                  <IconComp size={13} className="text-role-accent shrink-0" />
                  <span className="truncate">
                    {item.shortLabel.replace("+ ", "")}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderUnifiedBlockHeaderInputs = (
    block: ContentBlock,
    codeLabel = "Kode / Nomor (Opsional)",
    codePlaceholder = "B / 1 / K",
    titleLabel = "Judul Bagian (Opsional)",
    titlePlaceholder = "Ketik judul bagian...",
    useTableTitleField = false
  ) => {
    const currentCode =
      block.type === "procedure"
        ? block.headingCode ?? block.procCode ?? ""
        : block.headingCode ?? "";
    const currentTitle = useTableTitleField
      ? block.tableTitle ?? block.title ?? ""
      : block.type === "tempo_simulator"
      ? block.simulatorTitle ?? block.title ?? ""
      : block.title ?? "";

    return (
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
        <div className="sm:col-span-3">
          <label className="text-[10px] font-bold uppercase opacity-60 block mb-1">
            {codeLabel}
          </label>
          <input
            type="text"
            value={currentCode}
            onFocus={() =>
              scrollPreviewToBlock(
                block.id,
                block.id,
                false,
                getBlockSummaryPreview(block)
              )
            }
            onChange={(e) => {
              const val = e.target.value;
              if (block.type === "procedure") {
                updateBlock(
                  block.id,
                  { headingCode: val, procCode: val },
                  val || "Prosedur"
                );
              } else {
                updateBlock(
                  block.id,
                  { headingCode: val },
                  val || getBlockTypeMeta(block.type).zoneLabel
                );
              }
            }}
            placeholder={codePlaceholder}
            className="w-full p-2.5 rounded-xl text-xs font-bold font-mono text-center outline-none edufit-surface-subtle"
          />
        </div>
        <div className="sm:col-span-9">
          <label className="text-[10px] font-bold uppercase opacity-60 block mb-1">
            {titleLabel}
          </label>
          <input
            type="text"
            value={currentTitle}
            onFocus={() =>
              scrollPreviewToBlock(
                block.id,
                block.id,
                false,
                getBlockSummaryPreview(block)
              )
            }
            onChange={(e) => {
              const val = e.target.value;
              if (useTableTitleField) {
                updateBlock(
                  block.id,
                  { tableTitle: val, title: val },
                  val || "Tabel Data"
                );
              } else if (block.type === "tempo_simulator") {
                updateBlock(
                  block.id,
                  { simulatorTitle: val, title: val },
                  val || "Grafik"
                );
              } else {
                updateBlock(
                  block.id,
                  { title: val },
                  val || getBlockTypeMeta(block.type).zoneLabel
                );
              }
            }}
            placeholder={titlePlaceholder}
            className="w-full p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
          />
        </div>
      </div>
    );
  };

  function renderBlockFieldsEditor(
    block: ContentBlock,
    idx: number,
    isChildBlock = false
  ) {
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          scrollPreviewToBlock(
            block.id,
            block.id,
            false,
            getBlockSummaryPreview(block)
          );
        }}
        className="space-y-4 pt-3 border-t border-hairline"
      >
        {/* 1. IDENTITAS & TUJUAN PEMBELAJARAN (`cp_tp`) */}
        {block.type === "cp_tp" && (
          <div className="space-y-3.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Huruf",
              "A",
              "Judul Identitas",
              "Identitas dan Tujuan Pembelajaran"
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl space-y-1.5 edufit-surface-subtle">
                <input
                  type="text"
                  value={block.cpMainLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-cpmain`,
                      block.id,
                      false,
                      "CP Utama"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { cpMainLabel: e.target.value },
                      "CP Utama",
                      `${block.id}-subnode-cpmain`
                    )
                  }
                  placeholder="Judul Label 1..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
                />
                <input
                  type="text"
                  value={block.cpMain ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-cpmain`,
                      block.id,
                      false,
                      "CP Utama"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { cpMain: e.target.value },
                      "CP Utama",
                      `${block.id}-subnode-cpmain`
                    )
                  }
                  placeholder="Isi Elemen CP Utama..."
                  className="w-full p-2 rounded-xl text-xs font-bold outline-none edufit-card-primary !rounded-xl"
                />
              </div>
              <div className="p-3 rounded-2xl space-y-1.5 edufit-surface-subtle">
                <input
                  type="text"
                  value={block.cpSupportLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-cpsupport`,
                      block.id,
                      false,
                      "CP Pendukung"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { cpSupportLabel: e.target.value },
                      "CP Pendukung",
                      `${block.id}-subnode-cpsupport`
                    )
                  }
                  placeholder="Judul Label 2..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-sky-accent outline-none"
                />
                <input
                  type="text"
                  value={block.cpSupport ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-cpsupport`,
                      block.id,
                      false,
                      "CP Pendukung"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { cpSupport: e.target.value },
                      "CP Pendukung",
                      `${block.id}-subnode-cpsupport`
                    )
                  }
                  placeholder="Isi Elemen Pendukung..."
                  className="w-full p-2 rounded-xl text-xs font-bold outline-none edufit-card-primary !rounded-xl"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl space-y-1.5 edufit-surface-subtle">
              <input
                type="text"
                value={block.learningFocusLabel ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-focus`,
                    block.id,
                    false,
                    "Fokus Pembelajaran"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { learningFocusLabel: e.target.value },
                    "Fokus Pembelajaran",
                    `${block.id}-subnode-focus`
                  )
                }
                placeholder="Judul Fokus Pembelajaran..."
                className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.learningFocus ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-focus`,
                    block.id,
                    false,
                    "Fokus Pembelajaran"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { learningFocus: e.target.value },
                    "Fokus Pembelajaran",
                    `${block.id}-subnode-focus`
                  )
                }
                placeholder="Isi fokus pembelajaran unit ini..."
                className="w-full p-2.5 rounded-xl text-xs outline-none edufit-card-primary !rounded-xl"
              />
            </div>

            <div className="p-3.5 rounded-2xl space-y-2.5 edufit-surface-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={block.objectivesHeader ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-objheader`,
                      block.id,
                      false,
                      "Tujuan Pembelajaran"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { objectivesHeader: e.target.value },
                      "Tujuan Pembelajaran",
                      `${block.id}-subnode-objheader`
                    )
                  }
                  placeholder="Kalimat Pengantar Tujuan Pembelajaran..."
                  className="flex-1 bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none min-w-[180px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (block.objectivesList || []).length;
                    updateBlock(
                      block.id,
                      {
                        objectivesList: [...(block.objectivesList || []), ""],
                      },
                      `Tujuan #${nextIdx + 1}`,
                      `${block.id}-subnode-obj-${nextIdx}`
                    );
                  }}
                  className="px-3 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer btn-role-primary shrink-0"
                >
                  + Tambah Tujuan
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {renderPointStyleSelector(block.objectivesStyle, (st) =>
                  updateBlock(
                    block.id,
                    { objectivesStyle: st },
                    "Tujuan Pembelajaran",
                    `${block.id}-subnode-objheader`
                  )
                )}
                {renderBulkConverterBox(
                  `tp_bulk_${block.id}`,
                  "Tempel Poin",
                  "Tempel Daftar Tujuan Pembelajaran dari Word/PDF (1 Baris = 1 Poin):",
                  "a. Menjelaskan pengertian kebugaran jasmani...\nb. Membedakan komponen kebugaran...",
                  (raw) => {
                    const pts = parseTextToStringPoints(raw);
                    if (pts.length > 0) {
                      updateBlock(
                        block.id,
                        { objectivesList: pts },
                        "Tujuan Pembelajaran",
                        `${block.id}-subnode-obj-0`
                      );
                      triggerDynamicIsland(
                        "Tujuan Pembelajaran Dibuat",
                        `${pts.length} butir tujuan berhasil dimasukkan.`,
                        "success"
                      );
                    }
                  }
                )}
              </div>

              {(block.objectivesList || []).map((obj, oIdx) => {
                const badgeTxt = formatPointBadge(
                  block.objectivesStyle || "alpha_lower",
                  oIdx
                );
                return (
                  <div key={oIdx} className="flex items-center gap-2">
                    {badgeTxt !== "" && (
                      <span className="w-7 h-7 rounded-xl text-xs font-bold font-mono flex items-center justify-center shrink-0 telemetry-bar-primary">
                        {badgeTxt}
                      </span>
                    )}
                    <input
                      type="text"
                      value={obj}
                      onFocus={() =>
                        scrollPreviewToBlock(
                          `${block.id}-subnode-obj-${oIdx}`,
                          block.id,
                          false,
                          `Tujuan ${badgeTxt || oIdx + 1}`
                        )
                      }
                      onChange={(e) => {
                        const next = [...(block.objectivesList || [])];
                        next[oIdx] = e.target.value;
                        updateBlock(
                          block.id,
                          { objectivesList: next },
                          `Tujuan ${badgeTxt || oIdx + 1}`,
                          `${block.id}-subnode-obj-${oIdx}`
                        );
                      }}
                      placeholder={`Butir Tujuan Pembelajaran #${oIdx + 1}...`}
                      className="flex-1 p-2 rounded-xl text-xs outline-none edufit-card-primary !rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(block.id, {
                          objectivesList: (block.objectivesList || []).filter(
                            (_, i) => i !== oIdx
                          ),
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-500 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}

              <input
                type="text"
                value={block.operationalNote ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-note`,
                    block.id,
                    false,
                    "Catatan Kurikulum"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { operationalNote: e.target.value },
                    "Catatan Kurikulum",
                    `${block.id}-subnode-note`
                  )
                }
                placeholder="Catatan kaki tambahan (Opsional)..."
                className="w-full p-2 rounded-xl text-[11px] italic outline-none edufit-card-primary !rounded-xl"
              />
            </div>
          </div>
        )}

        {/* 2. BAB UTAMA (`section_container`) & SUB-BAB (`topic_section`) */}
        {(block.type === "section_container" ||
          block.type === "topic_section") && (
          <div className="space-y-4">
            {renderUnifiedBlockHeaderInputs(
              block,
              block.type === "section_container" ? "Kode Bab" : "Nomor Sub-Bab",
              block.type === "section_container" ? "B / C / D" : "1 / 2 / 3",
              block.type === "section_container"
                ? "Judul Bab Materi"
                : "Judul Sub-Bab Pembahasan",
              block.type === "section_container"
                ? "Contoh: Pengertian dan Tujuan Analisis Kebugaran"
                : "Contoh: Tujuan Analisis Kondisi Kebugaran Awal"
            )}

            {block.type === "section_container" && (
              <input
                type="text"
                value={block.sectionSummary ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-summary`,
                    block.id,
                    false,
                    "Ringkasan Bab"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { sectionSummary: e.target.value },
                    "Ringkasan Bab",
                    `${block.id}-subnode-summary`
                  )
                }
                placeholder="Ringkasan singkat bab (Opsional)..."
                className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
              />
            )}

            <div className="space-y-3 pt-1">
              {(block.children || []).map((child, cIdx) => {
                const childMeta = getBlockTypeMeta(child.type);
                const isChildCollapsed = Boolean(collapsedBlocks[child.id]);

                return (
                  <div
                    key={child.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollPreviewToBlock(
                        child.id,
                        block.id,
                        false,
                        getBlockSummaryPreview(child)
                      );
                    }}
                    className={`p-3.5 sm:p-4 rounded-2xl edufit-card-secondary border-l-4 border-l-[var(--role-accent)] space-y-3 ${
                      activeFocusedBlockId === child.id
                        ? "bento-showcase-selected"
                        : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleEditorCollapse(child.id);
                          scrollPreviewToBlock(
                            child.id,
                            block.id,
                            false,
                            getBlockSummaryPreview(child)
                          );
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold telemetry-bar-primary shrink-0">
                          {child.headingCode && child.headingCode.trim() !== ""
                            ? child.headingCode
                            : `${cIdx + 1}`}
                        </span>
                        <span className="text-xs font-bold truncate">
                          {getBlockSummaryPreview(child)} ({childMeta.badge})
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            moveChildInContainer(block.id, cIdx, "up")
                          }
                          disabled={cIdx === 0}
                          className="p-1.5 rounded-lg edufit-card-primary !rounded-lg disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            moveChildInContainer(block.id, cIdx, "down")
                          }
                          disabled={cIdx === (block.children || []).length - 1}
                          className="p-1.5 rounded-lg edufit-card-primary !rounded-lg disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            duplicateChildInContainer(block.id, cIdx)
                          }
                          className="p-1.5 rounded-lg edufit-card-primary !rounded-lg cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            removeChildFromContainer(block.id, child.id)
                          }
                          className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleEditorCollapse(child.id);
                          }}
                          className="p-1.5 rounded-lg edufit-card-primary !rounded-lg cursor-pointer"
                        >
                          {isChildCollapsed ? (
                            <ChevronDown size={13} />
                          ) : (
                            <ChevronUp size={13} />
                          )}
                        </button>
                      </div>
                    </div>

                    {!isChildCollapsed &&
                      renderBlockFieldsEditor(child, cIdx, true)}
                  </div>
                );
              })}

              <div className="p-3 rounded-2xl border border-dashed border-hairline edufit-card-primary !rounded-2xl">
                <span className="text-[10px] font-bold uppercase tracking-wider text-role-accent block mb-1.5">
                  + Tambahkan Isi ke Dalam{" "}
                  {block.type === "section_container" ? "Bab" : "Sub-Bab"}{" "}
                  {block.headingCode || ""}:
                </span>
                {renderUniversalInsertPicker(
                  `cont_${block.id}`,
                  "Semua Komponen",
                  (item) => handleUniversalInsertToContainer(block.id, item)
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. PARAGRAF BACAAN (`paragraph`) */}
        {block.type === "paragraph" && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={block.title ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-title`,
                  block.id,
                  false,
                  block.title || "Subjudul Paragraf"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { title: e.target.value },
                  e.target.value || "Subjudul Paragraf",
                  `${block.id}-subnode-title`
                )
              }
              placeholder="Subjudul Paragraf (Opsional)..."
              className="w-full p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
            />
            <textarea
              rows={4}
              value={block.value ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-body`,
                  block.id,
                  false,
                  "Isi Paragraf"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { value: e.target.value },
                  "Isi Paragraf",
                  `${block.id}-subnode-body`
                )
              }
              placeholder="Ketik isi paragraf bacaan di sini (pisahkan antar-paragraf dengan Enter)..."
              className="w-full p-3 rounded-xl text-xs leading-relaxed outline-none edufit-surface-subtle"
            />
          </div>
        )}

        {/* 4. DAFTAR POIN & RANGKUMAN TERPADU (`list`) */}
        {block.type === "list" &&
          (() => {
            const normList = ensureUnifiedListBlock(block);
            const sps = normList.subPoints || [];

            return (
              <div className="space-y-3">
                {renderUnifiedBlockHeaderInputs(
                  block,
                  "Kode Bagian",
                  "K / 1",
                  "Judul Daftar Poin / Rangkuman",
                  "Contoh: Rangkuman / Tujuan Analisis"
                )}

                <input
                  type="text"
                  value={normList.introText ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-intro`,
                      block.id,
                      false,
                      "Pengantar Poin"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { introText: e.target.value },
                      "Pengantar Poin",
                      `${block.id}-subnode-intro`
                    )
                  }
                  placeholder="Kalimat pengantar di atas daftar poin (Opsional)..."
                  className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {renderPointStyleSelector(
                    normList.subPointStyle,
                    (newStyle) => {
                      const updatedSps = sps.map((spItem, spI) => ({
                        ...spItem,
                        code: formatPointBadge(newStyle, spI),
                      }));
                      updateBlock(block.id, {
                        listStyle: newStyle,
                        subPointStyle: newStyle,
                        subPoints: updatedSps,
                      });
                    }
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderBulkConverterBox(
                      `list_bulk_${block.id}`,
                      "Tempel Poin",
                      "Tempel Baris Teks dari Word/PDF (1 Baris = 1 Poin):",
                      "a. Mengetahui gambaran kemampuan fisik sebelum latihan.\nb. Mengidentifikasi kemampuan yang relatif baik.",
                      (raw) => {
                        const parsedItems = parseTextToSubPointItems(
                          raw,
                          normList.subPointStyle || "alpha_lower"
                        );
                        if (parsedItems.length > 0) {
                          updateBlock(
                            block.id,
                            { subPoints: parsedItems },
                            "Daftar Poin",
                            parsedItems[0].id
                          );
                          triggerDynamicIsland(
                            "Daftar Poin Dibuat",
                            `${parsedItems.length} butir poin berhasil disusun.`,
                            "success"
                          );
                        }
                      }
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const nextSp: SubPointItem = {
                          id: generateId(),
                          code: formatPointBadge(
                            normList.subPointStyle || "alpha_lower",
                            sps.length
                          ),
                          title: "",
                          text: "",
                          extraParagraph: "",
                          nestedPointStyle: "paren_number",
                          nestedPoints: [],
                          attachedBlocks: [],
                        };
                        updateBlock(
                          block.id,
                          { subPoints: [...sps, nextSp] },
                          `Poin ${nextSp.code}`,
                          nextSp.id
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer btn-role-primary"
                    >
                      + Tambah Poin
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {sps.map((sp, spIdx) => {
                    const isSpDetailOpen = Boolean(collapsedBlocks[sp.id]);
                    return (
                      <div
                        key={sp.id || spIdx}
                        onClick={(e) => {
                          e.stopPropagation();
                          scrollPreviewToBlock(
                            sp.id,
                            block.id,
                            false,
                            `Poin ${sp.code || spIdx + 1}`
                          );
                        }}
                        className="p-3 rounded-2xl edufit-surface-subtle space-y-2"
                      >
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <input
                            type="text"
                            value={sp.code ?? ""}
                            onFocus={() =>
                              scrollPreviewToBlock(
                                sp.id,
                                block.id,
                                false,
                                `Poin ${sp.code || spIdx + 1}`
                              )
                            }
                            onChange={(e) => {
                              const nextSps = [...sps];
                              nextSps[spIdx] = { ...sp, code: e.target.value };
                              updateBlock(
                                block.id,
                                { subPoints: nextSps },
                                `Poin ${e.target.value}`,
                                sp.id
                              );
                            }}
                            placeholder="No"
                            className="w-11 p-1.5 rounded-lg text-xs font-mono font-bold text-center outline-none edufit-card-primary !rounded-lg"
                          />
                          <input
                            type="text"
                            value={sp.title ?? ""}
                            onFocus={() =>
                              scrollPreviewToBlock(
                                sp.id,
                                block.id,
                                false,
                                sp.title || `Poin ${sp.code || spIdx + 1}`
                              )
                            }
                            onChange={(e) => {
                              const nextSps = [...sps];
                              nextSps[spIdx] = { ...sp, title: e.target.value };
                              updateBlock(
                                block.id,
                                { subPoints: nextSps },
                                e.target.value || `Poin ${sp.code}`,
                                sp.id
                              );
                            }}
                            placeholder="Subjudul (Opsional)..."
                            className="w-32 sm:w-36 p-1.5 rounded-lg text-xs font-bold outline-none edufit-card-primary !rounded-lg"
                          />
                          <input
                            type="text"
                            value={sp.text ?? ""}
                            onFocus={() =>
                              scrollPreviewToBlock(
                                sp.id,
                                block.id,
                                false,
                                `Poin ${sp.code || spIdx + 1}`
                              )
                            }
                            onChange={(e) => {
                              const nextSps = [...sps];
                              nextSps[spIdx] = { ...sp, text: e.target.value };
                              updateBlock(
                                block.id,
                                { subPoints: nextSps },
                                `Poin ${sp.code || spIdx + 1}`,
                                sp.id
                              );
                            }}
                            placeholder={`Isi butir poin #${spIdx + 1}...`}
                            className="flex-1 min-w-[140px] p-1.5 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleEditorCollapse(sp.id);
                              scrollPreviewToBlock(
                                sp.id,
                                block.id,
                                false,
                                `Rincian Poin ${sp.code || spIdx + 1}`
                              );
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                              isSpDetailOpen
                                ? "btn-role-primary"
                                : "edufit-card-primary !rounded-lg"
                            }`}
                          >
                            {isSpDetailOpen ? "Tutup" : "+ Rincian"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextSps = sps.filter(
                                (_, idxSp) => idxSp !== spIdx
                              );
                              updateBlock(block.id, { subPoints: nextSps });
                            }}
                            className="p-1 text-rose-500 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {isSpDetailOpen && (
                          <div className="p-3 rounded-xl edufit-card-primary !rounded-xl space-y-2.5 border border-hairline">
                            <input
                              type="text"
                              value={sp.extraParagraph ?? ""}
                              onFocus={() =>
                                scrollPreviewToBlock(
                                  `${sp.id}-subnode-extra`,
                                  sp.id,
                                  false,
                                  `Keterangan Poin ${sp.code || ""}`
                                )
                              }
                              onChange={(e) => {
                                const nextSps = [...sps];
                                nextSps[spIdx] = {
                                  ...sp,
                                  extraParagraph: e.target.value,
                                };
                                updateBlock(
                                  block.id,
                                  { subPoints: nextSps },
                                  `Keterangan Poin ${sp.code || ""}`,
                                  `${sp.id}-subnode-extra`
                                );
                              }}
                              placeholder="Kalimat keterangan tambahan di bawah poin ini (opsional)..."
                              className="w-full p-2 rounded-lg text-xs outline-none edufit-surface-subtle"
                            />

                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase opacity-70">
                                  Sub-Poin di Dalam Poin {sp.code || ""}:
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {renderPointStyleSelector(
                                    sp.nestedPointStyle || "paren_number",
                                    (nStyle) => {
                                      const nextNested = (
                                        sp.nestedPoints || []
                                      ).map((npItem, npI) => ({
                                        ...npItem,
                                        code: formatPointBadge(nStyle, npI),
                                      }));
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPointStyle: nStyle,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        `Sub-Poin ${sp.code || ""}`,
                                        sp.id
                                      );
                                    }
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentNested =
                                        sp.nestedPoints || [];
                                      const style =
                                        sp.nestedPointStyle || "paren_number";
                                      const newNpId = generateId();
                                      const nextNested = [
                                        ...currentNested,
                                        {
                                          id: newNpId,
                                          code: formatPointBadge(
                                            style,
                                            currentNested.length
                                          ),
                                          title: "",
                                          text: "",
                                        },
                                      ];
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        "Sub-Poin Baru",
                                        newNpId
                                      );
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold btn-role-primary cursor-pointer"
                                  >
                                    + Sub-Poin
                                  </button>
                                </div>
                              </div>

                              {(sp.nestedPoints || []).map((np, npIdx) => (
                                <div
                                  key={np.id || npIdx}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="text"
                                    value={np.code ?? ""}
                                    onFocus={() =>
                                      scrollPreviewToBlock(
                                        np.id,
                                        sp.id,
                                        false,
                                        `Sub-Poin ${np.code || npIdx + 1}`
                                      )
                                    }
                                    onChange={(e) => {
                                      const nextNested = [
                                        ...(sp.nestedPoints || []),
                                      ];
                                      nextNested[npIdx] = {
                                        ...np,
                                        code: e.target.value,
                                      };
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        `Sub-Poin ${e.target.value}`,
                                        np.id
                                      );
                                    }}
                                    className="w-10 p-1.5 rounded-lg text-[11px] font-mono font-bold text-center outline-none edufit-surface-subtle"
                                  />
                                  <input
                                    type="text"
                                    value={np.title ?? ""}
                                    onFocus={() =>
                                      scrollPreviewToBlock(
                                        np.id,
                                        sp.id,
                                        false,
                                        np.title ||
                                          `Sub-Poin ${np.code || npIdx + 1}`
                                      )
                                    }
                                    onChange={(e) => {
                                      const nextNested = [
                                        ...(sp.nestedPoints || []),
                                      ];
                                      nextNested[npIdx] = {
                                        ...np,
                                        title: e.target.value,
                                      };
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        e.target.value || "Sub-Poin",
                                        np.id
                                      );
                                    }}
                                    placeholder="Subjudul..."
                                    className="w-28 p-1.5 rounded-lg text-[11px] font-bold outline-none edufit-surface-subtle"
                                  />
                                  <input
                                    type="text"
                                    value={np.text ?? ""}
                                    onFocus={() =>
                                      scrollPreviewToBlock(
                                        np.id,
                                        sp.id,
                                        false,
                                        `Sub-Poin ${np.code || npIdx + 1}`
                                      )
                                    }
                                    onChange={(e) => {
                                      const nextNested = [
                                        ...(sp.nestedPoints || []),
                                      ];
                                      nextNested[npIdx] = {
                                        ...np,
                                        text: e.target.value,
                                      };
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        `Sub-Poin ${np.code || npIdx + 1}`,
                                        np.id
                                      );
                                    }}
                                    placeholder="Isi sub-poin..."
                                    className="flex-1 p-1.5 rounded-lg text-[11px] outline-none edufit-surface-subtle"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextNested = (
                                        sp.nestedPoints || []
                                      ).filter((_, i) => i !== npIdx);
                                      const nextSps = [...sps];
                                      nextSps[spIdx] = {
                                        ...sp,
                                        nestedPoints: nextNested,
                                      };
                                      updateBlock(
                                        block.id,
                                        { subPoints: nextSps },
                                        "Sub-Poin",
                                        sp.id
                                      );
                                    }}
                                    className="p-1 text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {renderCleanImageUploader(
                              `sp_img_${sp.id}`,
                              sp.imageUrl,
                              (newUrl) => {
                                const nextSps = [...sps];
                                nextSps[spIdx] = { ...sp, imageUrl: newUrl };
                                updateBlock(
                                  block.id,
                                  { subPoints: nextSps },
                                  "Gambar Poin",
                                  `${sp.id}-subnode-img`
                                );
                              },
                              (file) =>
                                handleSubPointImageUpload(block, sp.id, file),
                              uploadingBlockId === `${block.id}_${sp.id}`,
                              `Gambar Khusus Poin ${sp.code || ""}`
                            )}

                            {Array.isArray(sp.attachedBlocks) &&
                              sp.attachedBlocks.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-hairline">
                                  {sp.attachedBlocks.map((attBlk, attIdx) => (
                                    <div
                                      key={attBlk.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        scrollPreviewToBlock(
                                          attBlk.id,
                                          sp.id,
                                          false,
                                          getBlockSummaryPreview(attBlk)
                                        );
                                      }}
                                      className="p-3 rounded-xl edufit-surface-subtle space-y-2"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-role-accent">
                                          Sisipan Poin {sp.code || ""} #
                                          {attIdx + 1} ·{" "}
                                          {getBlockTypeMeta(attBlk.type).badge}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextSps = [...sps];
                                            nextSps[spIdx] = {
                                              ...sp,
                                              attachedBlocks: (
                                                sp.attachedBlocks || []
                                              ).filter(
                                                (ab) => ab.id !== attBlk.id
                                              ),
                                            };
                                            updateBlock(block.id, {
                                              subPoints: nextSps,
                                            });
                                          }}
                                          className="p-1 text-rose-500 cursor-pointer"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                      {renderBlockFieldsEditor(
                                        attBlk,
                                        attIdx,
                                        true
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                            <div className="pt-1">
                              <span className="text-[9.5px] font-bold uppercase opacity-65 block mb-1">
                                + Sisipkan Tabel / Rumus / Catatan di Bawah Poin{" "}
                                {sp.code || ""}:
                              </span>
                              {renderUniversalInsertPicker(
                                `sp_att_${sp.id}`,
                                "Semua Komponen",
                                (item) =>
                                  handleUniversalInsertToPointItem(
                                    block,
                                    sp.id,
                                    item
                                  )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={normList.listFooterNote ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-footer`,
                      block.id,
                      false,
                      "Inti Pembelajaran"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { listFooterNote: e.target.value },
                      "Inti Pembelajaran",
                      `${block.id}-subnode-footer`
                    )
                  }
                  placeholder="Kalimat penutup / Inti Pembelajaran di bawah daftar poin (Opsional)..."
                  className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
                />
              </div>
            );
          })()}

        {/* 5. KOTAK SOROTAN 4 TIPE (`callout`) */}
        {block.type === "callout" &&
          (() => {
            const normCall = ensureUnifiedCalloutBlock(block);
            const pts = normCall.highlightPoints || [];

            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { k: "pemantik", l: "Pemantik" },
                      { k: "tips", l: "Tips EduFit" },
                      { k: "peringatan", l: "Catatan Penting" },
                      { k: "kesimpulan", l: "Kesimpulan" },
                    ] as const
                  ).map((ht) => (
                    <button
                      key={ht.k}
                      type="button"
                      onClick={() =>
                        updateBlock(
                          block.id,
                          {
                            highlightType: ht.k,
                            highlightCustomLabel: ht.l,
                            title: ht.l,
                          },
                          ht.l,
                          `${block.id}-subnode-label`
                        )
                      }
                      className={`py-2 px-2.5 rounded-xl text-[10.5px] font-bold cursor-pointer ${
                        (normCall.highlightType || "pemantik") === ht.k
                          ? "seg-btn-active"
                          : "edufit-surface-subtle"
                      }`}
                    >
                      {ht.l}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={normCall.highlightCustomLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-label`,
                      block.id,
                      false,
                      normCall.highlightCustomLabel || "Judul Kotak"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      {
                        highlightCustomLabel: e.target.value,
                        title: e.target.value,
                      },
                      e.target.value || "Judul Kotak",
                      `${block.id}-subnode-label`
                    )
                  }
                  placeholder="Judul Lencana Kotak (Opsional)..."
                  className="w-full p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
                />

                <textarea
                  rows={2}
                  value={normCall.value ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-body`,
                      block.id,
                      false,
                      "Isi Kotak Catatan"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      {
                        value: e.target.value,
                        conclusionText: e.target.value,
                      },
                      "Isi Kotak Catatan",
                      `${block.id}-subnode-body`
                    )
                  }
                  placeholder="Isi kalimat utama di dalam kotak..."
                  className="w-full p-2.5 rounded-xl text-xs leading-relaxed outline-none edufit-surface-subtle"
                />

                <div className="p-3 rounded-2xl edufit-surface-subtle space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase opacity-70">
                      Daftar Poin di Dalam Kotak ({pts.length}):
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {renderPointStyleSelector(
                        normCall.highlightPointStyle || "bullet",
                        (st) =>
                          updateBlock(block.id, { highlightPointStyle: st })
                      )}
                      {renderBulkConverterBox(
                        `call_bulk_${block.id}`,
                        "Tempel Poin",
                        "Tempel Poin Pemantik / Catatan dari Word/PDF:",
                        "• Mengapa hasil tes kebugaran perlu dianalisis?\n• Apakah dua siswa dengan skor sama harus latihan sama?",
                        (raw) => {
                          const parsed = parseTextToStringPoints(raw);
                          if (parsed.length > 0) {
                            updateBlock(
                              block.id,
                              { highlightPoints: parsed },
                              "Poin Kotak",
                              `${block.id}-subnode-pt-0`
                            );
                            triggerDynamicIsland(
                              "Poin Kotak Ditambahkan",
                              `${parsed.length} poin dimasukkan ke dalam kotak.`,
                              "success"
                            );
                          }
                        }
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(
                            block.id,
                            { highlightPoints: [...pts, ""] },
                            `Poin Kotak #${pts.length + 1}`,
                            `${block.id}-subnode-pt-${pts.length}`
                          )
                        }
                        className="px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer btn-role-primary"
                      >
                        + Poin
                      </button>
                    </div>
                  </div>

                  {pts.map((ptItem, pIdx) => (
                    <div key={pIdx} className="flex items-center gap-2">
                      <span className="w-6 text-center font-mono text-xs font-bold opacity-65">
                        {formatPointBadge(
                          normCall.highlightPointStyle || "bullet",
                          pIdx
                        )}
                      </span>
                      <input
                        type="text"
                        value={ptItem}
                        onFocus={() =>
                          scrollPreviewToBlock(
                            `${block.id}-subnode-pt-${pIdx}`,
                            block.id,
                            false,
                            `Poin Kotak #${pIdx + 1}`
                          )
                        }
                        onChange={(e) => {
                          const next = [...pts];
                          next[pIdx] = e.target.value;
                          updateBlock(
                            block.id,
                            { highlightPoints: next },
                            `Poin Kotak #${pIdx + 1}`,
                            `${block.id}-subnode-pt-${pIdx}`
                          );
                        }}
                        placeholder={`Isi poin #${pIdx + 1}...`}
                        className="flex-1 p-2 rounded-xl text-xs outline-none edufit-card-primary !rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(block.id, {
                            highlightPoints: pts.filter((_, i) => i !== pIdx),
                          })
                        }
                        className="p-1 text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={normCall.highlightFooterText ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-footer`,
                      block.id,
                      false,
                      "Kalimat Lanjutan"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { highlightFooterText: e.target.value },
                      "Kalimat Lanjutan",
                      `${block.id}-subnode-footer`
                    )
                  }
                  placeholder="Kalimat pengantar lanjutan di bawah kotak (Opsional)..."
                  className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
                />
              </div>
            );
          })()}

        {/* 6. GAMBAR / POSTER INFOGRAFIS (`figure`) */}
        {block.type === "figure" && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={block.title ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-title`,
                  block.id,
                  false,
                  block.title || "Judul Gambar"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { title: e.target.value },
                  e.target.value || "Judul Gambar",
                  `${block.id}-subnode-title`
                )
              }
              placeholder="Judul Gambar (Opsional)..."
              className="w-full p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
            />

            {renderCleanImageUploader(
              `fig_${block.id}`,
              block.imageUrl,
              (newUrl) => updateBlock(block.id, { imageUrl: newUrl }),
              (file) => handleBlockFigureUpload(block.id, file),
              uploadingBlockId === block.id,
              "Unggah Gambar / Poster Infografis"
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={block.caption ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-caption`,
                    block.id,
                    false,
                    "Keterangan Gambar"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { caption: e.target.value },
                    "Keterangan Gambar",
                    `${block.id}-subnode-caption`
                  )
                }
                placeholder="Keterangan gambar (opsional)..."
                className="p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.imageSource ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-caption`,
                    block.id,
                    false,
                    "Sumber Gambar"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { imageSource: e.target.value },
                    "Sumber Gambar",
                    `${block.id}-subnode-caption`
                  )
                }
                placeholder="Sumber gambar (opsional)..."
                className="p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
              />
            </div>
            <textarea
              rows={2}
              value={block.conclusionText ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-conclusion`,
                  block.id,
                  false,
                  "Penjelasan Gambar"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { conclusionText: e.target.value },
                  "Penjelasan Gambar",
                  `${block.id}-subnode-conclusion`
                )
              }
              placeholder="Paragraf penjelasan setelah gambar (opsional)..."
              className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
            />
          </div>
        )}

        {/* 7. VIDEO PEMBELAJARAN YOUTUBE */}
        {block.type === "video" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "V",
              "Judul Video",
              "Contoh: Video Demonstrasi Lari 60 Meter"
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={block.videoUrl ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(block.id, block.id, false, "Video")
                }
                onChange={(e) =>
                  updateBlock(block.id, { videoUrl: e.target.value }, "Video")
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="p-2.5 rounded-xl text-xs font-mono outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.value ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(block.id, block.id, false, "Video")
                }
                onChange={(e) =>
                  updateBlock(block.id, { value: e.target.value }, "Video")
                }
                placeholder="Keterangan singkat video (opsional)..."
                className="p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
              />
            </div>
          </div>
        )}

        {/* 8. TABEL DATA & NORMA (`table` — TEMA EMERALD ADMIN & MULTI-TAB VARIAN) */}
        {block.type === "table" &&
          (() => {
            const variants = block.tableVariants || [];
            const activeVarIdx = Math.min(
              Math.max(0, previewSelectedVariant[block.id] || 0),
              Math.max(0, variants.length - 1)
            );
            const currentVar = variants[activeVarIdx] || variants[0];

            return (
              <div className="space-y-3.5">
                {renderUnifiedBlockHeaderInputs(
                  block,
                  "Kode / Nomor",
                  "2 / E",
                  "Judul Tabel",
                  "Contoh: Norma Penilaian TKJI Usia 16–19 Tahun",
                  true
                )}

                {/* Kendali Tab Varian (Putra/Putri) + Tempel Tabel */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {variants.map((v, vIdx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          setPreviewSelectedVariant({
                            ...previewSelectedVariant,
                            [block.id]: vIdx,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                          activeVarIdx === vIdx
                            ? "seg-btn-active"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {v.label || `Tab ${vIdx + 1}`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const newVar: TableVariant = {
                          id: generateId(),
                          label:
                            variants.length === 1
                              ? "Putri"
                              : `Tab ${variants.length + 1}`,
                          headers: currentVar
                            ? [...currentVar.headers]
                            : ["Kolom 1", "Kolom 2"],
                          rows: [
                            Array(currentVar?.headers.length || 2).fill(""),
                          ],
                          summaryText: "",
                          summaryBadge: "",
                        };
                        const nextVars = [...variants, newVar];
                        updateBlock(block.id, {
                          hasCategoryFilter: true,
                          tableVariants: nextVars,
                        });
                        setPreviewSelectedVariant({
                          ...previewSelectedVariant,
                          [block.id]: nextVars.length - 1,
                        });
                      }}
                      className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer badge-tint-role"
                    >
                      + Tab Varian
                    </button>
                  </div>

                  {renderBulkConverterBox(
                    `tbl_bulk_${block.id}`,
                    "Tempel Tabel",
                    "Tempel Teks Tabel dari Word/PDF (Pisahkan Kolom dengan Tab atau | ):",
                    "Istilah | Pengertian | Contoh\nAktivitas Fisik | Gerakan tubuh oleh otot rangka | Berjalan, bersepeda",
                    (raw) => {
                      const parsed = parseBulkTableFromText(raw);
                      if (!parsed) {
                        triggerDynamicIsland(
                          "Format Tabel Belum Valid",
                          "Pastikan minimal 2 baris dan antar-kolom dipisahkan Tab atau tanda |.",
                          "error"
                        );
                        return;
                      }
                      const nextVars = [...variants];
                      if (nextVars.length === 0) {
                        nextVars.push({
                          id: generateId(),
                          label: "Data 1",
                          headers: parsed.headers,
                          rows: parsed.rows,
                        });
                      } else {
                        nextVars[activeVarIdx] = {
                          ...nextVars[activeVarIdx],
                          headers: parsed.headers,
                          rows: parsed.rows,
                        };
                      }
                      updateBlock(
                        block.id,
                        { tableVariants: nextVars },
                        "Tabel Data",
                        `${block.id}-subnode-row-0`
                      );
                      triggerDynamicIsland(
                        "Tabel Berhasil Dibuat",
                        `${parsed.rows.length} baris dan ${parsed.headers.length} kolom siap digunakan.`,
                        "success"
                      );
                    }
                  )}
                </div>

                {currentVar && (
                  <div className="p-3 rounded-2xl edufit-surface-subtle space-y-2.5 overflow-x-auto no-scrollbar">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase opacity-65">
                          Label Tab:
                        </span>
                        <input
                          type="text"
                          value={currentVar.label || ""}
                          onChange={(e) => {
                            const nextVars = [...variants];
                            nextVars[activeVarIdx] = {
                              ...currentVar,
                              label: e.target.value,
                            };
                            updateBlock(block.id, { tableVariants: nextVars });
                          }}
                          className="w-28 px-2.5 py-1 rounded-lg text-xs font-bold outline-none edufit-card-primary !rounded-lg"
                          placeholder="Putra / Tabel 1"
                        />
                        {variants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextVars = variants.filter(
                                (_, i) => i !== activeVarIdx
                              );
                              updateBlock(block.id, {
                                hasCategoryFilter: nextVars.length > 1,
                                tableVariants: nextVars,
                              });
                              setPreviewSelectedVariant({
                                ...previewSelectedVariant,
                                [block.id]: 0,
                              });
                            }}
                            className="p-1 text-rose-500 cursor-pointer"
                            title="Hapus Tab Varian Ini"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextVars = [...variants];
                            const colLen = currentVar.headers.length;
                            const nextRowIdx = currentVar.rows.length;
                            nextVars[activeVarIdx] = {
                              ...currentVar,
                              rows: [...currentVar.rows, Array(colLen).fill("")],
                            };
                            updateBlock(
                              block.id,
                              { tableVariants: nextVars },
                              `Baris Tabel #${nextRowIdx + 1}`,
                              `${block.id}-subnode-row-${nextRowIdx}`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer btn-role-primary"
                        >
                          + Baris
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVars = [...variants];
                            nextVars[activeVarIdx] = {
                              ...currentVar,
                              headers: [
                                ...currentVar.headers,
                                `Kolom ${currentVar.headers.length + 1}`,
                              ],
                              rows: currentVar.rows.map((r) => [...r, ""]),
                            };
                            updateBlock(
                              block.id,
                              { tableVariants: nextVars },
                              "Kolom Tabel",
                              `${block.id}-subnode-headers`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer edufit-card-primary !rounded-lg"
                        >
                          + Kolom
                        </button>
                      </div>
                    </div>

                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr>
                          {currentVar.headers.map((h, hIdx) => (
                            <th key={hIdx} className="p-1 min-w-[100px]">
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={h}
                                  onFocus={() =>
                                    scrollPreviewToBlock(
                                      `${block.id}-subnode-headers`,
                                      block.id,
                                      false,
                                      `Header Kolom ${hIdx + 1}`
                                    )
                                  }
                                  onChange={(e) => {
                                    const nextVars = [...variants];
                                    const nextHeaders = [...currentVar.headers];
                                    nextHeaders[hIdx] = e.target.value;
                                    nextVars[activeVarIdx] = {
                                      ...currentVar,
                                      headers: nextHeaders,
                                    };
                                    updateBlock(
                                      block.id,
                                      { tableVariants: nextVars },
                                      `Kolom ${e.target.value}`,
                                      `${block.id}-subnode-headers`
                                    );
                                  }}
                                  className="w-full p-1.5 rounded-lg font-bold bg-[var(--role-panel-bg)] text-[var(--role-panel-accent)] outline-none"
                                />
                                {currentVar.headers.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextVars = [...variants];
                                      nextVars[activeVarIdx] = {
                                        ...currentVar,
                                        headers: currentVar.headers.filter(
                                          (_, i) => i !== hIdx
                                        ),
                                        rows: currentVar.rows.map((r) =>
                                          r.filter((_, i) => i !== hIdx)
                                        ),
                                      };
                                      updateBlock(block.id, {
                                        tableVariants: nextVars,
                                      });
                                    }}
                                    className="p-1 text-rose-500 cursor-pointer"
                                    title="Hapus Kolom"
                                  >
                                    <X size={12} />
                                  </button>
                                )}
                              </div>
                            </th>
                          ))}
                          <th className="w-7" />
                        </tr>
                      </thead>
                      <tbody>
                        {currentVar.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="p-1">
                                <input
                                  type="text"
                                  value={cell}
                                  onFocus={() =>
                                    scrollPreviewToBlock(
                                      `${block.id}-subnode-row-${rIdx}`,
                                      block.id,
                                      false,
                                      `Baris Tabel #${rIdx + 1}`
                                    )
                                  }
                                  onChange={(e) => {
                                    const nextVars = [...variants];
                                    const nextRows = currentVar.rows.map(
                                      (r, ri) =>
                                        ri === rIdx
                                          ? r.map((c, ci) =>
                                              ci === cIdx ? e.target.value : c
                                            )
                                          : r
                                    );
                                    nextVars[activeVarIdx] = {
                                      ...currentVar,
                                      rows: nextRows,
                                    };
                                    updateBlock(
                                      block.id,
                                      { tableVariants: nextVars },
                                      `Baris Tabel #${rIdx + 1}`,
                                      `${block.id}-subnode-row-${rIdx}`
                                    );
                                  }}
                                  className="w-full p-1.5 rounded-lg outline-none edufit-card-primary !rounded-lg"
                                />
                              </td>
                            ))}
                            <td className="p-1 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVars = [...variants];
                                  nextVars[activeVarIdx] = {
                                    ...currentVar,
                                    rows: currentVar.rows.filter(
                                      (_, i) => i !== rIdx
                                    ),
                                  };
                                  updateBlock(block.id, {
                                    tableVariants: nextVars,
                                  });
                                }}
                                className="p-1 text-rose-500 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                      <input
                        type="text"
                        value={currentVar.summaryText ?? ""}
                        onFocus={() =>
                          scrollPreviewToBlock(
                            `${block.id}-subnode-summary`,
                            block.id,
                            false,
                            "Catatan Tabel"
                          )
                        }
                        onChange={(e) => {
                          const nextVars = [...variants];
                          nextVars[activeVarIdx] = {
                            ...currentVar,
                            summaryText: e.target.value,
                          };
                          updateBlock(
                            block.id,
                            { tableVariants: nextVars },
                            "Catatan Tabel",
                            `${block.id}-subnode-summary`
                          );
                        }}
                        placeholder="Catatan bawah tabel..."
                        className="p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                      />
                      <input
                        type="text"
                        value={currentVar.summaryBadge ?? ""}
                        onFocus={() =>
                          scrollPreviewToBlock(
                            `${block.id}-subnode-summary`,
                            block.id,
                            false,
                            "Label Tabel"
                          )
                        }
                        onChange={(e) => {
                          const nextVars = [...variants];
                          nextVars[activeVarIdx] = {
                            ...currentVar,
                            summaryBadge: e.target.value,
                          };
                          updateBlock(
                            block.id,
                            { tableVariants: nextVars },
                            "Label Tabel",
                            `${block.id}-subnode-summary`
                          );
                        }}
                        placeholder="Label kanan bawah..."
                        className="p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                      />
                      <input
                        type="text"
                        value={block.tableSource ?? ""}
                        onFocus={() =>
                          scrollPreviewToBlock(
                            `${block.id}-subnode-source`,
                            block.id,
                            false,
                            "Sumber Tabel"
                          )
                        }
                        onChange={(e) =>
                          updateBlock(
                            block.id,
                            { tableSource: e.target.value },
                            "Sumber Tabel",
                            `${block.id}-subnode-source`
                          )
                        }
                        placeholder="Sumber tabel..."
                        className="p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        {/* 9. RUMUS & KALKULATOR OTOMATIS (`formula`) */}
        {block.type === "formula" && (
          <div className="space-y-3">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode / Nomor",
              "4 / F",
              "Judul Rumus / Kalkulator",
              "Contoh: Menghitung Skor Total TKJI / Rumus IMT"
            )}

            <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl edufit-surface-subtle">
              {(
                [
                  { k: "fraction", l: "Rumus Pecahan" },
                  { k: "linear", l: "Rumus 1 Baris" },
                  { k: "imt_calc", l: "Kalkulator IMT" },
                  { k: "tkji_calc", l: "Simulasi Skor TKJI" },
                ] as const
              ).map((fm) => (
                <button
                  key={fm.k}
                  type="button"
                  onClick={() =>
                    updateBlock(
                      block.id,
                      { formulaMode: fm.k as any },
                      fm.l,
                      `${block.id}-subnode-expr`
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    (block.formulaMode || "fraction") === fm.k
                      ? "seg-btn-active"
                      : "seg-btn-idle"
                  }`}
                >
                  {fm.l}
                </button>
              ))}
            </div>

            {block.formulaMode === "linear" && (
              <input
                type="text"
                value={block.formulaLinearExpr ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-expr`,
                    block.id,
                    false,
                    "Rumus 1 Baris"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { formulaLinearExpr: e.target.value },
                    "Rumus 1 Baris",
                    `${block.id}-subnode-expr`
                  )
                }
                placeholder="Contoh: Skor Total TKJI = N1 + N2 + N3 + N4 + N5"
                className="w-full p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
              />
            )}

            {(block.formulaMode || "fraction") === "fraction" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={block.formulaLeft ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-expr`,
                      block.id,
                      false,
                      "Rumus Pecahan"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { formulaLeft: e.target.value },
                      "Rumus Pecahan",
                      `${block.id}-subnode-expr`
                    )
                  }
                  placeholder="Sisi Kiri (IMT)"
                  className="p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={block.formulaNumerator ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-expr`,
                      block.id,
                      false,
                      "Pembilang"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { formulaNumerator: e.target.value },
                      "Pembilang",
                      `${block.id}-subnode-expr`
                    )
                  }
                  placeholder="Pembilang"
                  className="p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={block.formulaDenominator ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-expr`,
                      block.id,
                      false,
                      "Penyebut"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { formulaDenominator: e.target.value },
                      "Penyebut",
                      `${block.id}-subnode-expr`
                    )
                  }
                  placeholder="Penyebut"
                  className="p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
                />
              </div>
            )}

            <div className="p-3 rounded-2xl edufit-surface-subtle space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={block.formulaCaseTitle ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-casetitle`,
                      block.id,
                      false,
                      "Langkah Hitungan"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { formulaCaseTitle: e.target.value },
                      "Langkah Hitungan",
                      `${block.id}-subnode-casetitle`
                    )
                  }
                  placeholder="Judul Langkah Hitungan (Opsional)..."
                  className="flex-1 bg-transparent text-xs font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (block.formulaSteps || []).length;
                    updateBlock(
                      block.id,
                      {
                        formulaSteps: [
                          ...(block.formulaSteps || []),
                          { label: `Langkah ${nextIdx + 1}`, expression: "" },
                        ],
                      },
                      `Langkah ${nextIdx + 1}`,
                      `${block.id}-subnode-step-${nextIdx}`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer btn-role-primary"
                >
                  + Langkah
                </button>
              </div>

              {(block.formulaSteps || []).map((st, stIdx) => (
                <div key={stIdx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={st.label}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-step-${stIdx}`,
                        block.id,
                        false,
                        st.label || `Langkah ${stIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.formulaSteps || [])];
                      next[stIdx] = { ...st, label: e.target.value };
                      updateBlock(
                        block.id,
                        { formulaSteps: next },
                        e.target.value || `Langkah ${stIdx + 1}`,
                        `${block.id}-subnode-step-${stIdx}`
                      );
                    }}
                    placeholder="Nama Langkah..."
                    className="w-32 sm:w-36 p-2 rounded-lg text-xs font-bold outline-none edufit-card-primary !rounded-lg"
                  />
                  <input
                    type="text"
                    value={st.expression}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-step-${stIdx}`,
                        block.id,
                        false,
                        st.label || `Langkah ${stIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.formulaSteps || [])];
                      next[stIdx] = { ...st, expression: e.target.value };
                      updateBlock(
                        block.id,
                        { formulaSteps: next },
                        st.label || `Langkah ${stIdx + 1}`,
                        `${block.id}-subnode-step-${stIdx}`
                      );
                    }}
                    placeholder="Isi Hitungan..."
                    className="flex-1 p-2 rounded-lg text-xs font-mono outline-none edufit-card-primary !rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(block.id, {
                        formulaSteps: (block.formulaSteps || []).filter(
                          (_, i) => i !== stIdx
                        ),
                      })
                    }
                    className="p-1 text-rose-500 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={block.formulaResultLabel ?? "Hasil Akhir:"}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-result`,
                    block.id,
                    false,
                    "Hasil Akhir"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { formulaResultLabel: e.target.value },
                    "Hasil Akhir",
                    `${block.id}-subnode-result`
                  )
                }
                placeholder="Label Hasil..."
                className="p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.formulaResult ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-result`,
                    block.id,
                    false,
                    "Hasil Akhir"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { formulaResult: e.target.value },
                    "Hasil Akhir",
                    `${block.id}-subnode-result`
                  )
                }
                placeholder="Nilai Hasil..."
                className="p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.formulaCategoryBadge ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    block.id,
                    block.id,
                    false,
                    "Status Kategori"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { formulaCategoryBadge: e.target.value },
                    "Status Kategori",
                    block.id
                  )
                }
                placeholder="Lencana Kanan Atas..."
                className="p-2.5 rounded-xl text-xs font-mono font-bold outline-none edufit-surface-subtle"
              />
            </div>
          </div>
        )}

        {/* 10. PANDUAN GERAKAN / PROSEDUR TES TKJI (`procedure`) */}
        {block.type === "procedure" && (
          <div className="space-y-3">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Nomor / Kode",
              "1 / a",
              "Nama Gerakan / Prosedur Tes",
              "Contoh: Tes Gantung Angkat Tubuh (Pull-Up)"
            )}

            {renderCleanImageUploader(
              `proc_${block.id}`,
              block.imageUrl,
              (newUrl) =>
                updateBlock(
                  block.id,
                  { imageUrl: newUrl },
                  "Gambar Prosedur",
                  `${block.id}-subnode-img`
                ),
              (file) => handleBlockFigureUpload(block.id, file),
              uploadingBlockId === block.id,
              "Unggah Gambar Ilustrasi Prosedur / Gerakan"
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <input
                  type="text"
                  value={block.procPurposeLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-purpose`,
                      block.id,
                      false,
                      "Tujuan Prosedur"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procPurposeLabel: e.target.value },
                      "Tujuan Prosedur",
                      `${block.id}-subnode-purpose`
                    )
                  }
                  placeholder="Judul Tujuan..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.procPurpose ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-purpose`,
                      block.id,
                      false,
                      "Tujuan Prosedur"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procPurpose: e.target.value },
                      "Tujuan Prosedur",
                      `${block.id}-subnode-purpose`
                    )
                  }
                  placeholder="Isi tujuan gerakan / otot yang bekerja..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>

              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <input
                  type="text"
                  value={block.procToolsLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-tools`,
                      block.id,
                      false,
                      "Alat & Fasilitas"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procToolsLabel: e.target.value },
                      "Alat & Fasilitas",
                      `${block.id}-subnode-tools`
                    )
                  }
                  placeholder="Judul Alat..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-sky-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.procTools ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-tools`,
                      block.id,
                      false,
                      "Alat & Fasilitas"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procTools: e.target.value },
                      "Alat & Fasilitas",
                      `${block.id}-subnode-tools`
                    )
                  }
                  placeholder="Alat & fasilitas yang digunakan..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl edufit-surface-subtle space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={block.procStepsHeader ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-stepsheader`,
                      block.id,
                      false,
                      "Langkah Pelaksanaan"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procStepsHeader: e.target.value },
                      "Langkah Pelaksanaan",
                      `${block.id}-subnode-stepsheader`
                    )
                  }
                  placeholder="Judul Langkah Pelaksanaan..."
                  className="flex-1 bg-transparent text-xs font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (block.procSteps || []).length;
                    updateBlock(
                      block.id,
                      {
                        procSteps: [
                          ...(block.procSteps || []),
                          { label: `${nextIdx + 1}. `, text: "" },
                        ],
                      },
                      `Langkah ${nextIdx + 1}`,
                      `${block.id}-subnode-step-${nextIdx}`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer btn-role-primary"
                >
                  + Langkah
                </button>
              </div>

              {(block.procSteps || []).map((st, sIdx) => (
                <div key={sIdx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={st.label}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-step-${sIdx}`,
                        block.id,
                        false,
                        st.label || `Tahap ${sIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.procSteps || [])];
                      next[sIdx] = { ...st, label: e.target.value };
                      updateBlock(
                        block.id,
                        { procSteps: next },
                        e.target.value || `Tahap ${sIdx + 1}`,
                        `${block.id}-subnode-step-${sIdx}`
                      );
                    }}
                    placeholder="Tahap..."
                    className="w-32 sm:w-36 p-2 rounded-lg text-xs font-bold outline-none edufit-card-primary !rounded-lg"
                  />
                  <input
                    type="text"
                    value={st.text}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-step-${sIdx}`,
                        block.id,
                        false,
                        st.label || `Tahap ${sIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.procSteps || [])];
                      next[sIdx] = { ...st, text: e.target.value };
                      updateBlock(
                        block.id,
                        { procSteps: next },
                        st.label || `Tahap ${sIdx + 1}`,
                        `${block.id}-subnode-step-${sIdx}`
                      );
                    }}
                    placeholder="Penjelasan pelaksanaan..."
                    className="flex-1 p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(block.id, {
                        procSteps: (block.procSteps || []).filter(
                          (_, i) => i !== sIdx
                        ),
                      })
                    }
                    className="p-1 text-rose-500 cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <input
                  type="text"
                  value={block.procMistakesLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-mistakes`,
                      block.id,
                      false,
                      "Kesalahan Umum"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procMistakesLabel: e.target.value },
                      "Kesalahan Umum",
                      `${block.id}-subnode-mistakes`
                    )
                  }
                  placeholder="Judul Kesalahan..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-rose-500 outline-none"
                />
                <textarea
                  rows={2}
                  value={block.procMistakes ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-mistakes`,
                      block.id,
                      false,
                      "Kesalahan Umum"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procMistakes: e.target.value },
                      "Kesalahan Umum",
                      `${block.id}-subnode-mistakes`
                    )
                  }
                  placeholder="Kesalahan yang perlu dihindari..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>

              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <input
                  type="text"
                  value={block.procVariationsLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-variations`,
                      block.id,
                      false,
                      "Variasi Pemula"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procVariationsLabel: e.target.value },
                      "Variasi Pemula",
                      `${block.id}-subnode-variations`
                    )
                  }
                  placeholder="Judul Variasi Pemula..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.procBeginnerVariations ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-variations`,
                      block.id,
                      false,
                      "Variasi Pemula"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { procBeginnerVariations: e.target.value },
                      "Variasi Pemula",
                      `${block.id}-subnode-variations`
                    )
                  }
                  placeholder="Variasi untuk siswa pemula..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* 11. STUDI KASUS PERBANDINGAN (`case_study`) */}
        {block.type === "case_study" && (
          <div className="space-y-3">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "H / 1",
              "Judul Studi Kasus",
              "Contoh: Studi Kasus: Skor Sama, Kebutuhan Latihan Berbeda"
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={block.caseSubjectALabel ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-headers`,
                    block.id,
                    false,
                    "Subjek Kasus 1"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { caseSubjectALabel: e.target.value },
                    "Subjek Kasus 1",
                    `${block.id}-subnode-headers`
                  )
                }
                placeholder="Nama Kolom 1 (Siswa A)"
                className="p-2 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.caseSubjectBLabel ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-headers`,
                    block.id,
                    false,
                    "Subjek Kasus 2"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { caseSubjectBLabel: e.target.value },
                    "Subjek Kasus 2",
                    `${block.id}-subnode-headers`
                  )
                }
                placeholder="Nama Kolom 2 (Siswa B)"
                className="p-2 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
              />
            </div>

            <div className="p-3 rounded-2xl edufit-surface-subtle space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase opacity-65">
                  Baris Perbandingan Kasus:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (block.caseRows || []).length;
                    updateBlock(
                      block.id,
                      {
                        caseRows: [
                          ...(block.caseRows || []),
                          { aspect: "", subjectA: "", subjectB: "" },
                        ],
                      },
                      `Baris Kasus #${nextIdx + 1}`,
                      `${block.id}-subnode-row-${nextIdx}`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer btn-role-primary"
                >
                  + Baris
                </button>
              </div>
              {(block.caseRows || []).map((cr, crIdx) => (
                <div
                  key={crIdx}
                  className="grid grid-cols-12 gap-1.5 items-center"
                >
                  <input
                    type="text"
                    value={cr.aspect}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-row-${crIdx}`,
                        block.id,
                        false,
                        cr.aspect || `Baris Kasus #${crIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.caseRows || [])];
                      next[crIdx] = { ...cr, aspect: e.target.value };
                      updateBlock(
                        block.id,
                        { caseRows: next },
                        e.target.value || `Baris Kasus #${crIdx + 1}`,
                        `${block.id}-subnode-row-${crIdx}`
                      );
                    }}
                    placeholder="Aspek..."
                    className="col-span-4 p-2 rounded-lg text-xs font-bold outline-none edufit-card-primary !rounded-lg"
                  />
                  <input
                    type="text"
                    value={cr.subjectA}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-row-${crIdx}`,
                        block.id,
                        false,
                        `Baris Kasus #${crIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.caseRows || [])];
                      next[crIdx] = { ...cr, subjectA: e.target.value };
                      updateBlock(
                        block.id,
                        { caseRows: next },
                        `Baris Kasus #${crIdx + 1}`,
                        `${block.id}-subnode-row-${crIdx}`
                      );
                    }}
                    placeholder="Kondisi 1..."
                    className="col-span-4 p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                  />
                  <input
                    type="text"
                    value={cr.subjectB}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-row-${crIdx}`,
                        block.id,
                        false,
                        `Baris Kasus #${crIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.caseRows || [])];
                      next[crIdx] = { ...cr, subjectB: e.target.value };
                      updateBlock(
                        block.id,
                        { caseRows: next },
                        `Baris Kasus #${crIdx + 1}`,
                        `${block.id}-subnode-row-${crIdx}`
                      );
                    }}
                    placeholder="Kondisi 2..."
                    className="col-span-3 p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(block.id, {
                        caseRows: (block.caseRows || []).filter(
                          (_, i) => i !== crIdx
                        ),
                      })
                    }
                    className="col-span-1 p-1 text-rose-500 flex justify-center cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <input
                type="text"
                value={block.caseKeyTakeawayLabel ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-takeaway`,
                    block.id,
                    false,
                    "Kesimpulan Kasus"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { caseKeyTakeawayLabel: e.target.value },
                    "Kesimpulan Kasus",
                    `${block.id}-subnode-takeaway`
                  )
                }
                placeholder="Judul Kesimpulan Studi Kasus..."
                className="w-full p-2 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
              />
              <textarea
                rows={2}
                value={block.caseKeyTakeaway ?? ""}
                onFocus={() =>
                  scrollPreviewToBlock(
                    `${block.id}-subnode-takeaway`,
                    block.id,
                    false,
                    "Kesimpulan Kasus"
                  )
                }
                onChange={(e) =>
                  updateBlock(
                    block.id,
                    { caseKeyTakeaway: e.target.value },
                    "Kesimpulan Kasus",
                    `${block.id}-subnode-takeaway`
                  )
                }
                placeholder="Isi kesimpulan studi kasus..."
                className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
              />
            </div>
          </div>
        )}

        {/* 12. AKTIVITAS PEMBELAJARAN A/B (`learning_activity`) */}
        {block.type === "learning_activity" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "H / I",
              "Judul Aktivitas Pembelajaran",
              "Contoh: Aktivitas Pembelajaran EduFit"
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1.5">
                <input
                  type="text"
                  value={block.activityOptionATitle ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-optA`,
                      block.id,
                      false,
                      "Pilihan A"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { activityOptionATitle: e.target.value },
                      "Pilihan A",
                      `${block.id}-subnode-optA`
                    )
                  }
                  placeholder="Judul Pilihan A..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-sky-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.activityOptionAText ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-optA`,
                      block.id,
                      false,
                      "Pilihan A"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { activityOptionAText: e.target.value },
                      "Pilihan A",
                      `${block.id}-subnode-optA`
                    )
                  }
                  placeholder="Instruksi kegiatan Pilihan A..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>

              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1.5">
                <input
                  type="text"
                  value={block.activityOptionBTitle ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-optB`,
                      block.id,
                      false,
                      "Pilihan B"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { activityOptionBTitle: e.target.value },
                      "Pilihan B",
                      `${block.id}-subnode-optB`
                    )
                  }
                  placeholder="Judul Pilihan B..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.activityOptionBText ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-optB`,
                      block.id,
                      false,
                      "Pilihan B"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { activityOptionBText: e.target.value },
                      "Pilihan B",
                      `${block.id}-subnode-optB`
                    )
                  }
                  placeholder="Instruksi kegiatan Pilihan B..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>
            </div>

            <input
              type="text"
              value={block.activityNote ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-note`,
                  block.id,
                  false,
                  "Catatan Aktivitas"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { activityNote: e.target.value },
                  "Catatan Aktivitas",
                  `${block.id}-subnode-note`
                )
              }
              placeholder="Catatan tambahan aktivitas (Opsional)..."
              className="w-full p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
            />
          </div>
        )}

        {/* 13. SIMULASI FITT & GRAFIK PROGRESI */}
        {block.type === "fitt_simulator" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "I",
              "Judul Simulasi FITT",
              "Contoh: Simulasi Menyusun Strategi FITT"
            )}
          </div>
        )}

        {block.type === "tempo_simulator" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "F",
              "Judul Grafik Peningkatan",
              "Contoh: Grafik Progresi Durasi Aktivitas (Minggu 1–4)"
            )}
            <input
              type="text"
              value={block.simulatorFootnote ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-footnote`,
                  block.id,
                  false,
                  "Catatan Grafik"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { simulatorFootnote: e.target.value },
                  "Catatan Grafik",
                  `${block.id}-subnode-footnote`
                )
              }
              placeholder="Catatan bawah grafik (Opsional)..."
              className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle"
            />
          </div>
        )}

        {/* 14. KOTAK LIPAT (`collapsible`) */}
        {block.type === "collapsible" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "1",
              "Judul Kotak Lipat",
              "Contoh: Rincian Tahapan Pelaksanaan"
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.collapsibleItems || []).length;
                  updateBlock(
                    block.id,
                    {
                      collapsibleItems: [
                        ...(block.collapsibleItems || []),
                        { label: `Tahap ${nextIdx + 1}`, text: "" },
                      ],
                    },
                    `Tahap ${nextIdx + 1}`,
                    `${block.id}-subnode-item-${nextIdx}`
                  );
                }}
                className="px-3 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer btn-role-primary"
              >
                + Tambah Baris Lipat
              </button>
            </div>
            {(block.collapsibleItems || []).map((ci, cIdx) => (
              <div key={cIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={ci.label}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-item-${cIdx}`,
                      block.id,
                      false,
                      ci.label || `Tahap ${cIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.collapsibleItems || [])];
                    next[cIdx] = { ...ci, label: e.target.value };
                    updateBlock(
                      block.id,
                      { collapsibleItems: next },
                      e.target.value || `Tahap ${cIdx + 1}`,
                      `${block.id}-subnode-item-${cIdx}`
                    );
                  }}
                  placeholder="Subjudul..."
                  className="w-28 sm:w-32 p-2 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={ci.text}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-item-${cIdx}`,
                      block.id,
                      false,
                      ci.label || `Tahap ${cIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.collapsibleItems || [])];
                    next[cIdx] = { ...ci, text: e.target.value };
                    updateBlock(
                      block.id,
                      { collapsibleItems: next },
                      ci.label || `Tahap ${cIdx + 1}`,
                      `${block.id}-subnode-item-${cIdx}`
                    );
                  }}
                  placeholder="Isi penjelasan..."
                  className="flex-1 p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      collapsibleItems: (block.collapsibleItems || []).filter(
                        (_, i) => i !== cIdx
                      ),
                    })
                  }
                  className="p-1 text-rose-500 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 15. REFLEKSI PEMAHAMAN (`reflection`) */}
        {block.type === "reflection" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "I / J",
              "Judul Bagian Refleksi",
              "Refleksi Pemahaman"
            )}

            <textarea
              rows={2}
              value={block.reflectionPrompt || triggerQuestion || ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-prompt`,
                  block.id,
                  false,
                  "Pertanyaan Refleksi"
                )
              }
              onChange={(e) => {
                setTriggerQuestion(e.target.value);
                updateBlock(
                  block.id,
                  { reflectionPrompt: e.target.value },
                  "Pertanyaan Refleksi",
                  `${block.id}-subnode-prompt`
                );
              }}
              placeholder="Pertanyaan refleksi pemahaman untuk siswa..."
              className="w-full p-3 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <input
                  type="text"
                  value={block.reflectionGuideLabel ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-guide`,
                      block.id,
                      false,
                      "Panduan Refleksi"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { reflectionGuideLabel: e.target.value },
                      "Panduan Refleksi",
                      `${block.id}-subnode-guide`
                    )
                  }
                  placeholder="Judul Panduan..."
                  className="w-full bg-transparent text-[10px] font-bold uppercase text-role-accent outline-none"
                />
                <textarea
                  rows={2}
                  value={block.reflectionGuide ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      `${block.id}-subnode-guide`,
                      block.id,
                      false,
                      "Panduan Refleksi"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { reflectionGuide: e.target.value },
                      "Panduan Refleksi",
                      `${block.id}-subnode-guide`
                    )
                  }
                  placeholder="Panduan menjawab bagi siswa (Opsional)..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>
              <div className="p-2.5 rounded-xl edufit-surface-subtle space-y-1">
                <span className="text-[10px] font-bold uppercase text-sky-accent block">
                  Acuan Kunci Jawaban untuk Guru:
                </span>
                <textarea
                  rows={2}
                  value={block.reflectionSampleAnswer ?? ""}
                  onFocus={() =>
                    scrollPreviewToBlock(
                      block.id,
                      block.id,
                      false,
                      "Acuan Jawaban Guru"
                    )
                  }
                  onChange={(e) =>
                    updateBlock(
                      block.id,
                      { reflectionSampleAnswer: e.target.value },
                      "Acuan Jawaban Guru",
                      block.id
                    )
                  }
                  placeholder="Contoh jawaban yang diharapkan..."
                  className="w-full p-2 rounded-lg text-xs outline-none edufit-card-primary !rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* 16. ASESMEN FORMATIF (`quiz`) */}
        {block.type === "quiz" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "J / K",
              "Judul Latihan Soal",
              "Asesmen Formatif"
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const currOpts = block.options || [];
                  const nextKey = String.fromCharCode(65 + currOpts.length);
                  updateBlock(
                    block.id,
                    { options: [...currOpts, { key: nextKey, text: "" }] },
                    `Opsi ${nextKey}`,
                    `${block.id}-subnode-opt-${nextKey}`
                  );
                }}
                className="py-1.5 px-3.5 rounded-xl text-[10.5px] font-bold cursor-pointer btn-role-primary"
              >
                + Tambah Opsi (
                {String.fromCharCode(65 + (block.options || []).length)})
              </button>
            </div>

            <textarea
              rows={2}
              value={block.question ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-question`,
                  block.id,
                  false,
                  "Pertanyaan Formatif"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { question: e.target.value },
                  "Pertanyaan Formatif",
                  `${block.id}-subnode-question`
                )
              }
              placeholder="Pertanyaan soal pilihan ganda..."
              className="w-full p-2.5 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(block.options || []).map((opt, oIdx) => (
                <div key={opt.key} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(
                        block.id,
                        { correctOption: opt.key },
                        `Kunci: ${opt.key}`,
                        `${block.id}-subnode-opt-${opt.key}`
                      )
                    }
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-bold cursor-pointer shrink-0 ${
                      block.correctOption === opt.key
                        ? "btn-role-primary"
                        : "edufit-surface-subtle"
                    }`}
                    title="Klik untuk Jadikan Kunci Jawaban"
                  >
                    {opt.key}
                  </button>
                  <input
                    type="text"
                    value={opt.text}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-opt-${opt.key}`,
                        block.id,
                        false,
                        `Opsi ${opt.key}`
                      )
                    }
                    onChange={(e) => {
                      const nextOpts = [...(block.options || [])];
                      nextOpts[oIdx] = { ...opt, text: e.target.value };
                      updateBlock(
                        block.id,
                        { options: nextOpts },
                        `Opsi ${opt.key}`,
                        `${block.id}-subnode-opt-${opt.key}`
                      );
                    }}
                    placeholder={`Pilihan ${opt.key}...`}
                    className="flex-1 p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
                  />
                  {(block.options || []).length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = (block.options || [])
                          .filter((_, i) => i !== oIdx)
                          .map((item, idxNew) => ({
                            ...item,
                            key: String.fromCharCode(65 + idxNew),
                          }));
                        updateBlock(block.id, { options: filtered });
                      }}
                      className="p-1 text-rose-500 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <input
              type="text"
              value={block.explanation ?? ""}
              onFocus={() =>
                scrollPreviewToBlock(
                  `${block.id}-subnode-explanation`,
                  block.id,
                  false,
                  "Pembahasan Soal"
                )
              }
              onChange={(e) =>
                updateBlock(
                  block.id,
                  { explanation: e.target.value },
                  "Pembahasan Soal",
                  `${block.id}-subnode-explanation`
                )
              }
              placeholder="Penjelasan kunci jawaban (muncul saat siswa menekan Periksa Jawaban)..."
              className="w-full p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
            />
          </div>
        )}

        {/* 17. GLOSARIUM (`glossary`) */}
        {block.type === "glossary" && (
          <div className="space-y-2.5">
            {renderUnifiedBlockHeaderInputs(
              block,
              "Kode Bagian",
              "L / O",
              "Judul Glosarium",
              "Glosarium"
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              {renderBulkConverterBox(
                `gloss_bulk_${block.id}`,
                "Tempel Istilah",
                "Tempel Daftar Glosarium dari Word/PDF (Istilah | Pengertian):",
                "Kebugaran jasmani | Sekumpulan kemampuan fisik mendukung aktivitas\nKelenturan | Kemampuan sendi bergerak melalui rentang gerak tertentu",
                (raw) => {
                  const parsed = parseBulkGlossaryFromText(raw);
                  if (parsed.length > 0) {
                    updateBlock(
                      block.id,
                      { glossaryItems: parsed },
                      "Glosarium",
                      `${block.id}-subnode-term-0`
                    );
                    triggerDynamicIsland(
                      "Glosarium Diperbarui",
                      `${parsed.length} istilah berhasil disusun.`,
                      "success"
                    );
                  }
                }
              )}

              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.glossaryItems || []).length;
                  updateBlock(
                    block.id,
                    {
                      glossaryItems: [
                        ...(block.glossaryItems || []),
                        { term: "", definition: "" },
                      ],
                    },
                    `Istilah #${nextIdx + 1}`,
                    `${block.id}-subnode-term-${nextIdx}`
                  );
                }}
                className="py-1.5 px-3.5 rounded-xl text-xs font-bold cursor-pointer btn-role-primary"
              >
                + Tambah Istilah
              </button>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto no-scrollbar">
              {(block.glossaryItems || []).map((gi, gIdx) => (
                <div
                  key={gIdx}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={gi.term}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-term-${gIdx}`,
                        block.id,
                        false,
                        gi.term || `Istilah #${gIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.glossaryItems || [])];
                      next[gIdx] = { ...gi, term: e.target.value };
                      updateBlock(
                        block.id,
                        { glossaryItems: next },
                        e.target.value || `Istilah #${gIdx + 1}`,
                        `${block.id}-subnode-term-${gIdx}`
                      );
                    }}
                    placeholder="Istilah..."
                    className="col-span-4 p-2 rounded-xl text-xs font-bold outline-none edufit-surface-subtle"
                  />
                  <input
                    type="text"
                    value={gi.definition}
                    onFocus={() =>
                      scrollPreviewToBlock(
                        `${block.id}-subnode-term-${gIdx}`,
                        block.id,
                        false,
                        gi.term || `Istilah #${gIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.glossaryItems || [])];
                      next[gIdx] = { ...gi, definition: e.target.value };
                      updateBlock(
                        block.id,
                        { glossaryItems: next },
                        gi.term || `Istilah #${gIdx + 1}`,
                        `${block.id}-subnode-term-${gIdx}`
                      );
                    }}
                    placeholder="Pengertian..."
                    className="col-span-7 p-2 rounded-xl text-xs outline-none edufit-surface-subtle"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(block.id, {
                        glossaryItems: (block.glossaryItems || []).filter(
                          (_, i) => i !== gIdx
                        ),
                      })
                    }
                    className="col-span-1 p-1.5 text-rose-500 flex justify-center cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleApplyStructuredDocumentImport = (
    payload: DocumentImportAppliedPayload
  ) => {
    if (viewMode === "list") {
      setEditingId(null);
      setMediaUrl("");
    }
    if (payload.detectedGrade) {
      setActiveGrade(payload.detectedGrade);
    }
    if (payload.unitName) {
      setUnitName(payload.unitName);
    }
    if (payload.triggerQuestion) {
      setTriggerQuestion(payload.triggerQuestion);
    }
    if (payload.coverImageUrl) {
      setImageUrl(payload.coverImageUrl);
    }

    const normalized = ensureMandatoryReflectionBlock(
      payload.blocks,
      payload.triggerQuestion || triggerQuestion
    );

    setContentBlocks(normalized);
    setCollapsedBlocks({});
    setPreviewCollapsedNodes({});
    setOpenUniversalPickerId(null);
    setPreviewSectionFilter("all");
    setPreviewStage("detail");
    setViewMode("form");
    setIsWordImporterOpen(false);

    if (normalized[0]) {
      scrollPreviewToBlock(
        normalized[0].id,
        undefined,
        true,
        payload.unitName.split("—")[0]?.trim() || "Hasil Impor"
      );
    }

    triggerDynamicIsland(
      `Dokumen ${payload.sourceFormat.toUpperCase()} Berhasil Diimpor`,
      payload.uploadedImageCount > 0
        ? `${normalized.length} bab/blok & ${payload.uploadedImageCount} gambar HTTPS siap direvisi di Editor.`
        : `${normalized.length} bab/blok berhasil disusun otomatis. Silakan tinjau di pratinjau HP.`,
      "success"
    );
  };

  // ==========================================================================
  // 11. VIEW 1: MODE PENYUSUNAN MATERI (EDITOR KIRI + LIVE PHONE KANAN)
  // ==========================================================================
  if (viewMode === "form") {
    const activeGroup =
      BLOCK_CATALOG_GROUPS.find((g) => g.groupId === activePickerGroup) ||
      BLOCK_CATALOG_GROUPS[0];
    const hasCollapsedAny = Object.values(collapsedBlocks).some(Boolean);

    return (
      <div className="edufit-admin-theme w-full pt-2 pb-20 relative">
        <DynamicIsland
          alert={islandAlert}
          onDismiss={dismissDynamicIsland}
          role="admin"
        />

        {/* BAR AKSI EDITOR */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 pb-5 mb-5 border-b border-hairline">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPreviewStage("overview");
                setViewMode("list");
              }}
              className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer edufit-card-primary !rounded-xl"
            >
              <ArrowLeft size={14} /> Daftar Materi
            </button>
            <span className="px-3.5 py-2 rounded-xl text-xs font-bold font-mono badge-tint-role">
              Kelas {activeGrade} · {contentBlocks.length} Bab/Blok
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsWordImporterOpen(true)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer badge-tint-role"
            >
              <FileText size={14} className="text-role-accent" /> Impor Word / PDF
            </button>

            <div className="flex p-1 rounded-xl edufit-surface-subtle">
              {(
                [
                  { k: "split", l: "Split" },
                  { k: "editor", l: "Editor" },
                  { k: "preview", l: "HP" },
                ] as const
              ).map((ly) => (
                <button
                  key={ly.k}
                  type="button"
                  onClick={() => setWorkspaceLayout(ly.k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    workspaceLayout === ly.k ? "seg-btn-active" : "seg-btn-idle"
                  }`}
                >
                  {ly.l}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer shadow-md disabled:opacity-50 btn-role-primary"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Materi"}
            </button>
          </div>
        </div>

        {/* BAR CONTOH PRESET PER JENJANG */}
        <div className="mb-6 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 edufit-card-secondary">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Sparkles size={15} className="text-role-accent shrink-0" />
            <span>Template Awal Kurikulum PJOK (Semua Teks Bisa Diubah):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { g: 10, label: "Template Kelas 10" },
                { g: 11, label: "Template Kelas 11" },
                { g: 12, label: "Template Kelas 12" },
              ] as const
            ).map((pr) => (
              <button
                key={pr.g}
                type="button"
                onClick={() => applySingleClassPreset(pr.g)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer edufit-card-primary !rounded-xl hover:opacity-85"
              >
                {pr.label}
              </button>
            ))}
          </div>
        </div>

        {/* GRID EDITOR + FLOATING PHONE PREVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {workspaceLayout !== "preview" && (
            <div
              className={`${
                workspaceLayout === "editor"
                  ? "lg:col-span-12"
                  : "lg:col-span-7"
              } space-y-5 min-w-0`}
            >
              {/* KARTU IDENTITAS UNIT & SAMPUL */}
              <div
                ref={leftColumnTriggerRef}
                onClick={() =>
                  scrollPreviewToBlock(
                    "hero-cover",
                    undefined,
                    true,
                    "Sampul & Judul"
                  )
                }
                className="p-5 sm:p-6 rounded-2xl space-y-4 edufit-card-primary"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-role-accent">
                    Identitas &amp; Sampul Unit Materi
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-xl edufit-surface-subtle">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveGrade(g);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold font-mono cursor-pointer ${
                          activeGrade === g ? "seg-btn-active" : "seg-btn-idle"
                        }`}
                      >
                        Kls {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider opacity-60 block mb-1.5">
                    Judul Unit Pembelajaran *
                  </label>
                  <input
                    type="text"
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    placeholder="Contoh: Unit 1: Konsep Dasar Kebugaran Jasmani"
                    className="w-full px-4 py-3 rounded-xl text-sm font-bold outline-none edufit-surface-subtle"
                  />
                </div>

                {renderCleanImageUploader(
                  "hero_cover_uploader",
                  imageUrl,
                  (newUrl) => setImageUrl(newUrl),
                  (file) => handleHeroImageFile(file),
                  isUploadingHero,
                  "Unggah Sampul Unit Materi *"
                )}

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider opacity-60 block mb-1.5">
                    Tautan Video Pengantar YouTube (Opsional)
                  </label>
                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-4 py-2.5 rounded-xl text-xs font-mono outline-none edufit-surface-subtle"
                  />
                </div>
              </div>

              {/* HEADER SUSUNAN BLOK */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-role-accent block">
                    Susunan Universal Block Tree
                  </span>
                  <h3 className="text-xl sm:text-2xl font-light tracking-tight">
                    Isi Modul ({contentBlocks.length} Bagian)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCollapseAllBlocks(!hasCollapsedAny)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer edufit-surface-subtle"
                >
                  {hasCollapsedAny ? "Buka Semua Blok" : "Lipat Semua Blok"}
                </button>
              </div>

              {/* DAFTAR ROOT BLOK */}
              <div className="space-y-4">
                {contentBlocks.map((block, idx) => {
                  const meta = getBlockTypeMeta(block.type);
                  const isCollapsed = Boolean(collapsedBlocks[block.id]);

                  return (
                    <div
                      key={block.id}
                      onClick={() =>
                        scrollPreviewToBlock(
                          block.id,
                          block.id,
                          false,
                          getBlockSummaryPreview(block)
                        )
                      }
                      className={`p-4 sm:p-5 rounded-2xl edufit-card-primary space-y-2 ${
                        activeFocusedBlockId === block.id
                          ? "bento-showcase-selected"
                          : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleEditorCollapse(block.id);
                            scrollPreviewToBlock(
                              block.id,
                              block.id,
                              false,
                              getBlockSummaryPreview(block)
                            );
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold telemetry-bar-primary shrink-0">
                            {block.headingCode && block.headingCode.trim() !== ""
                              ? block.headingCode
                              : `#${idx + 1}`}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs sm:text-sm font-bold block truncate">
                              {getBlockSummaryPreview(block)}
                            </span>
                            <span className="text-[10px] font-mono uppercase opacity-55">
                              {meta.label}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBlock(idx, "up");
                            }}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg edufit-surface-subtle disabled:opacity-30 cursor-pointer"
                            title="Geser Naik"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBlock(idx, "down");
                            }}
                            disabled={idx === contentBlocks.length - 1}
                            className="p-1.5 rounded-lg edufit-surface-subtle disabled:opacity-30 cursor-pointer"
                            title="Geser Turun"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateBlock(idx);
                            }}
                            className="p-1.5 rounded-lg edufit-surface-subtle cursor-pointer"
                            title="Duplikasi Blok"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeBlock(block.id);
                            }}
                            className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                            title="Hapus Blok"
                          >
                            <Trash2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleEditorCollapse(block.id);
                            }}
                            className="p-1.5 rounded-lg edufit-surface-subtle cursor-pointer"
                            title={isCollapsed ? "Buka Blok" : "Lipat Blok"}
                          >
                            {isCollapsed ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronUp size={14} />
                            )}
                          </button>
                        </div>
                      </div>

                      {!isCollapsed &&
                        renderBlockFieldsEditor(block, idx, false)}
                    </div>
                  );
                })}
              </div>

              {/* KATALOG TAMBAH BLOK BARU */}
              <div className="p-5 sm:p-6 rounded-2xl space-y-4 edufit-card-secondary">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-role-accent block">
                      Tambah Blok Baru ke Modul
                    </span>
                    <h4 className="text-lg font-semibold tracking-tight">
                      Pilih Jenis Bagian Materi
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1 p-1 rounded-xl edufit-card-primary !rounded-xl">
                    {BLOCK_CATALOG_GROUPS.map((grp) => (
                      <button
                        key={grp.groupId}
                        type="button"
                        onClick={() => setActivePickerGroup(grp.groupId)}
                        className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                          activePickerGroup === grp.groupId
                            ? "seg-btn-active"
                            : "seg-btn-idle"
                        }`}
                      >
                        {grp.groupLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeGroup.items.map((item) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => addBlock(item.type)}
                        className="p-3.5 rounded-2xl text-left flex items-start gap-3 transition-transform hover:-translate-y-0.5 cursor-pointer edufit-card-primary !rounded-2xl"
                      >
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 badge-tint-role">
                          <IconComp size={16} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold block leading-snug">
                            {item.label}
                          </span>
                          <span className="text-[10.5px] opacity-60 block mt-0.5 leading-snug">
                            {item.shortDesc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TOMBOL SIMPAN AKHIR */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewStage("overview");
                    setViewMode("list");
                  }}
                  className="px-5 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider cursor-pointer edufit-surface-subtle"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  disabled={isSubmitting}
                  className="px-7 py-3.5 text-xs font-bold uppercase tracking-widest cursor-pointer shadow-md disabled:opacity-50 btn-role-primary"
                >
                  {isSubmitting
                    ? "Menyimpan ke Database..."
                    : "Simpan & Publikasikan Materi"}
                </button>
              </div>
            </div>
          )}

          {/* SIMULATOR HP KANAN (FLOATING DI DESKTOP) */}
          {workspaceLayout !== "editor" && (
            <div
              ref={previewColumnSlotRef}
              className={`${
                workspaceLayout === "preview"
                  ? "lg:col-span-12 max-w-2xl mx-auto w-full"
                  : "lg:col-span-5"
              } min-w-0`}
            >
              <div
                style={
                  workspaceLayout === "split" && floatingPreview.isFloating
                    ? {
                        position: "fixed",
                        top: `${floatingPreview.top}px`,
                        left: `${floatingPreview.left}px`,
                        width: `${floatingPreview.width}px`,
                        height: `${floatingPreview.height}px`,
                        zIndex: 30,
                      }
                    : { height: "min(860px, calc(100vh - 36px))" }
                }
              >
                {renderStudioLivePreview()}
              </div>
            </div>
          )}
        </div>

        {/* MODAL IMPOR DOKUMEN WORD (.docx) & PDF (.pdf) TERPADU */}
        <DocumentImportModal
          isOpen={isWordImporterOpen}
          defaultGrade={activeGrade}
          onClose={() => setIsWordImporterOpen(false)}
          onApplyImport={handleApplyStructuredDocumentImport}
          onNotify={triggerDynamicIsland}
          onApplyLegacyRawText={(rawText) => {
            setRawWordDocumentText(rawText);
            handleSmartWordDocumentImport(rawText);
          }}
        />
      </div>
    );
  }

  // ==========================================================================
  // 12. VIEW 2: DAFTAR PUSTAKA MATERI ADMIN + LIVE SIMULATOR HP 1:1 MOBILE
  // ==========================================================================
  const validCoverCount = materials.filter((m) =>
    isValidMobileImageUrl(m.image_url)
  ).length;
  const coverReadyPct =
    materials.length > 0
      ? Math.round((validCoverCount / materials.length) * 100)
      : 0;

  return (
    <div className="edufit-admin-theme w-full pt-2 pb-16 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        role="admin"
      />

      {/* ZONA 1: HERO HEADER & 3 KPI UTAMA */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 xl:gap-10 pb-7 sm:pb-10 mb-7 sm:mb-10 border-b border-hairline relative z-10">
        <div className="max-w-3xl min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest mb-3 sm:mb-4 opacity-70">
            <span className="text-role-accent">Studio Bacaan Siswa</span>
            <span className="opacity-45">—</span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={14} className="text-role-accent shrink-0" />
              <span>
                Kelas {activeGrade} (Fase {activeGrade === 10 ? "E" : "F"}) ·
                Preview 1:1 Mobile
              </span>
            </span>
            <span className="opacity-45">—</span>
            <button
              type="button"
              onClick={() => fetchMaterials(true)}
              className="font-mono text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw
                size={12}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>SYNC {lastSyncTime || "LIVE"}</span>
            </button>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-light tracking-tighter leading-[1.06] break-words">
            Modul Materi <br />
            <span className="font-semibold">Kelas {activeGrade}</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:gap-10 md:gap-14 xl:gap-16 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-6xl md:text-7xl xl:text-8xl font-light font-mono tracking-tighter leading-none">
              {isLoading ? "—" : materials.length}
            </div>
            <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-55 mt-2 sm:mt-4 leading-snug">
              Unit Kls {activeGrade}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-6xl md:text-7xl xl:text-8xl font-light font-mono tracking-tighter leading-none text-role-accent">
              {isLoading ? "—" : allMaterials.length}
            </div>
            <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-65 mt-2 sm:mt-4 leading-snug">
              Total Modul
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-6xl md:text-7xl xl:text-8xl font-light font-mono tracking-tighter leading-none">
              {isLoading ? "—" : `${reflectionStats.pct}%`}
            </div>
            <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-55 mt-2 sm:mt-4 leading-snug">
              Refleksi
            </div>
          </div>
        </div>
      </div>

      {/* ZONA 2: 4 BAR TELEMETRI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 sm:gap-4 items-end mb-7 sm:mb-10 relative z-10">
        <div className="lg:col-span-3 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-60 px-1">
            <span className="truncate">Jenjang Aktif</span>
            <span className="font-mono text-role-accent shrink-0">
              FASE {activeGrade === 10 ? "E" : "F"}
            </span>
          </div>
          <div className="min-h-14 py-3 px-4 sm:px-5 flex flex-wrap items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-xl sm:text-2xl font-light font-mono tracking-tight">
              Kelas {activeGrade}
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold font-mono uppercase tracking-wider text-emerald-300">
              {materials.length} Unit
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-60 px-1">
            <span className="truncate">Sampul HTTPS Mobile</span>
            <span className="font-mono text-role-accent shrink-0">
              {validCoverCount}/{materials.length} VALID
            </span>
          </div>
          <div className="min-h-14 py-3 px-4 sm:px-5 flex flex-wrap items-center justify-between gap-2 telemetry-bar-accent">
            <span className="text-xl sm:text-2xl font-semibold font-mono tracking-tight">
              {isLoading ? "—" : `${coverReadyPct}%`}
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-90">
              Siap Mobile
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-60 px-1">
            <span className="truncate">Penilaian Refleksi Guru</span>
            <span className="font-mono text-sky-accent shrink-0">
              {reflectionStats.graded}/{reflectionStats.total} DINILAI
            </span>
          </div>
          <div className="min-h-14 py-3 px-4 sm:px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-xl sm:text-2xl font-light font-mono tracking-tight relative z-10">
              {isLoading ? "—" : `${reflectionStats.pct}%`}
            </span>
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase relative z-10 badge-tint-role whitespace-nowrap">
              {practiceVideos.length} Video Praktik
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="lg:col-span-2 space-y-1.5 sm:space-y-2 text-left cursor-pointer group min-w-0"
        >
          <div className="flex justify-between items-center gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest opacity-60 px-1">
            <span className="truncate">Aksi Cepat</span>
            <span className="font-mono text-role-accent shrink-0">BARU</span>
          </div>
          <div className="min-h-14 py-3 px-4 sm:px-5 flex items-center justify-between gap-2 transition-transform group-hover:scale-[1.02] btn-role-primary !rounded-[1.25rem]">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider truncate">
              Buat Unit
            </span>
            <Plus size={16} strokeWidth={2.5} className="shrink-0" />
          </div>
        </button>
      </div>

      {/* ZONA 3: SPLIT LIST VIEW (KIRI DAFTAR UNIT + KANAN FLOATING PREVIEW HP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10">
        {/* KOLOM KIRI: KENDALI JENJANG + DAFTAR KARTU UNIT MATERI */}
        <div
          ref={leftColumnTriggerRef}
          className="lg:col-span-7 space-y-5 min-w-0"
        >
          {/* BAR FILTER KELAS, SEARCH, & EKSPOR */}
          <div className="p-4 sm:p-6 rounded-2xl space-y-4 edufit-card-primary">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl edufit-surface-subtle w-full sm:w-auto">
                {[10, 11, 12].map((g) => {
                  const active = activeGrade === g;
                  const gCount = allMaterials.filter(
                    (m) => Number(m.grade_level) === g
                  ).length;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setActiveGrade(g);
                        setSelectedListMaterialId(null);
                        setPreviewStage("overview");
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        active ? "seg-btn-active shadow-sm" : "seg-btn-idle"
                      }`}
                    >
                      Kelas {g} ({gCount})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsWordImporterOpen(true)}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer badge-tint-role"
                >
                  <FileText size={13} /> Impor Word / PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportMateriCSV}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer edufit-surface-subtle"
                >
                  <Download size={13} /> CSV
                </button>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-sm btn-role-primary"
                >
                  <Plus size={14} strokeWidth={2.5} /> Unit Baru
                </button>
              </div>
            </div>

            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
              <input
                type="text"
                value={studioSearchQuery}
                onChange={(e) => setStudioSearchQuery(e.target.value)}
                placeholder={`Cari unit materi atau pertanyaan pemantik Kelas ${activeGrade}...`}
                className="w-full pl-10 pr-8 py-3 rounded-2xl text-xs font-semibold outline-none edufit-surface-subtle"
              />
              {studioSearchQuery && (
                <button
                  type="button"
                  onClick={() => setStudioSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* DAFTAR UNIT MATERI */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-[22px] animate-pulse edufit-surface-subtle"
                />
              ))}
            </div>
          ) : materials.length === 0 ? (
            <div className="p-10 sm:p-14 text-center rounded-[22px] sm:rounded-[2rem] border border-dashed border-hairline opacity-70 space-y-3">
              <BookOpen className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-base sm:text-xl font-light">
                Belum ada modul materi untuk Kelas {activeGrade}.
              </p>
              <button
                type="button"
                onClick={openAddForm}
                className="px-5 py-3 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer btn-role-primary"
              >
                <Plus size={14} /> Susun Unit Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {materials.map((mat, index) => {
                const showcaseClass =
                  BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];
                const isSelected = activePreviewMaterialInList?.id === mat.id;
                const cached = parsedMaterialsCache[mat.id] || {
                  totalParts: 2,
                  chapters: 1,
                };
                const readCount = completedProgressByMaterialMap[mat.id] || 0;
                const refStat = reflectionsByUnitMap[mat.unit_name] || {
                  total: 0,
                  graded: 0,
                };
                const hasValidHttpsCover = isValidMobileImageUrl(mat.image_url);

                return (
                  <motion.div
                    key={mat.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(index * 0.04, 0.2),
                    }}
                    onClick={() =>
                      handleSelectMaterialForLivePreview(mat, true)
                    }
                    className={`p-5 sm:p-6 rounded-[22px] sm:rounded-[1.75rem] shadow-sm transition-transform duration-200 hover:-translate-y-0.5 relative overflow-hidden cursor-pointer ${showcaseClass} ${
                      isSelected ? "bento-showcase-selected" : ""
                    }`}
                  >
                    <div className="absolute inset-0 pointer-events-none pattern-polkadot" />

                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 relative z-10">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[var(--role-panel-bg)] text-[var(--role-panel-accent)] flex items-center justify-center shrink-0 font-mono font-bold text-sm">
                          {hasValidHttpsCover ? (
                            <img
                              src={mat.image_url}
                              alt={mat.unit_name}
                              onError={(e) => {
                                (
                                  e.currentTarget as HTMLImageElement
                                ).style.display = "none";
                              }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>U{index + 1}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase badge-tint-role">
                              Unit {index + 1} · {cached.chapters} Bab ·{" "}
                              {cached.totalParts} Bagian
                            </span>
                            {!hasValidHttpsCover && (
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold badge-tint-rose">
                                Sampul Perlu Unggah
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg sm:text-xl font-semibold tracking-tight leading-snug break-words">
                            {mat.unit_name}
                          </h3>
                          {mat.trigger_question && (
                            <p className="text-xs opacity-70 line-clamp-2 leading-relaxed">
                              Pemantik: &ldquo;{mat.trigger_question}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectMaterialForLivePreview(mat, true);
                          }}
                          className="px-3 py-2 rounded-xl text-[10.5px] font-bold uppercase tracking-wider bg-black/5 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/15 inline-flex items-center gap-1 cursor-pointer"
                          title="Pratinjau di Layar HP"
                        >
                          <Eye size={13} /> Pratinjau
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditForm(mat);
                          }}
                          className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-black/15 dark:hover:bg-white/15 cursor-pointer"
                          title="Edit Unit Materi"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) =>
                            handleRequestDelete(mat.id, mat.unit_name, e)
                          }
                          className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80"
                          title="Hapus Unit Materi"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono relative z-10">
                      <span className="opacity-70 inline-flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-role-accent" />
                        {readCount} Siswa Selesai Membaca
                      </span>
                      <span className="font-bold text-role-accent inline-flex items-center gap-1">
                        Refleksi {refStat.graded}/{refStat.total} Dinilai
                        <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* KOLOM KANAN: SIMULATOR HP LIVE 1:1 `materi_screen.dart` */}
        <div ref={previewColumnSlotRef} className="lg:col-span-5 min-w-0">
          <div
            style={
              floatingPreview.isFloating
                ? {
                    position: "fixed",
                    top: `${floatingPreview.top}px`,
                    left: `${floatingPreview.left}px`,
                    width: `${floatingPreview.width}px`,
                    height: `${floatingPreview.height}px`,
                    zIndex: 30,
                  }
                : { height: "min(860px, calc(100vh - 36px))" }
            }
          >
            {renderStudioLivePreview()}
          </div>
        </div>
      </div>

      {/* MODAL KONFIRMASI HAPUS UNIT MATERI (BEBAS SONNER) */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => !isDeleting && setDeleteTarget(null)}
            />
            <motion.div
              initial={{ scale: 0.95, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 16, opacity: 0 }}
              className="w-full max-w-md p-5 sm:p-7 relative z-10 shadow-2xl space-y-5 edufit-card-primary"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center badge-tint-rose shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer edufit-surface-subtle"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-rose-500 block">
                  Konfirmasi Hapus Kurikulum · Kelas {activeGrade}
                </span>
                <h3 className="text-xl sm:text-2xl font-light tracking-tight">
                  Hapus <span className="font-semibold">Unit Materi?</span>
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed break-words">
                  Unit &quot;{deleteTarget.name}&quot; akan dihapus permanen
                  dari pustaka materi web dan aplikasi mobile siswa.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="py-3 rounded-2xl text-xs font-bold uppercase tracking-wider cursor-pointer edufit-surface-subtle"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="py-3 rounded-2xl text-xs font-bold uppercase tracking-wider cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50"
                >
                  {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL IMPOR DOKUMEN LANGSUNG DARI DAFTAR PUSTAKA */}
      <DocumentImportModal
        isOpen={isWordImporterOpen}
        defaultGrade={activeGrade}
        onClose={() => setIsWordImporterOpen(false)}
        onApplyImport={handleApplyStructuredDocumentImport}
        onNotify={triggerDynamicIsland}
        onApplyLegacyRawText={(rawText) => {
          setRawWordDocumentText(rawText);
          handleSmartWordDocumentImport(rawText);
        }}
      />
    </div>
  );
}