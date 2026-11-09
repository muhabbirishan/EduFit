// @ts-nocheck
"use client";

import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  ClipboardCheck,
  ClipboardPaste,
  Columns,
  Compass,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  FolderOpen,
  GitCompare,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutList,
  ListOrdered,
  Maximize2,
  MessageSquareText,
  MessageSquareWarning,
  Minimize2,
  Play,
  Plus,
  Search,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Table as TableIcon,
  Target,
  Trash2,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

export type BlockType =
  | "cp_tp"
  | "section_container"
  | "topic_section"
  | "heading"
  | "paragraph"
  | "list"
  | "collapsible"
  | "figure"
  | "procedure"
  | "table"
  | "formula"
  | "case_study"
  | "learning_activity"
  | "fitt_simulator"
  | "tempo_simulator"
  | "video"
  | "callout"
  | "reflection"
  | "quiz"
  | "glossary";

export type SubPointStyle = "alpha" | "number" | "paren" | "bullet" | "none";

export type HighlightBoxType = "pemantik" | "tips" | "kesimpulan" | "peringatan";

export type TopicSegmentType =
  | "paragraph"
  | "subpoints"
  | "image"
  | "highlight"
  | "embedded_block";

export interface SubPointItem {
  id: string;
  code?: string;
  title: string;
  text: string;
  steps?: string[];
  imageUrl?: string;
  note?: string;
  attachedBlocks?: ContentBlock[];
}

export interface TableVariant {
  id: string;
  label: string;
  unitSubtitle?: string;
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

export interface TopicSegment {
  id: string;
  type: TopicSegmentType;
  text?: string;
  subPointStyle?: SubPointStyle;
  subPoints?: SubPointItem[];
  imageUrl?: string;
  caption?: string;
  highlightType?: HighlightBoxType;
  highlightCustomLabel?: string;
  conclusionText?: string;
  blockData?: ContentBlock;
}

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  subtitle?: string;
  value: string;
  headingLevel?: "section" | "sub" | "point";
  headingCode?: string;
  isAttachment?: boolean;
  children?: ContentBlock[];
  sectionSummary?: string;
  subPointStyle?: SubPointStyle;
  subPoints?: SubPointItem[];
  highlightType?: HighlightBoxType;
  highlightCustomLabel?: string;
  cpMainLabel?: string;
  cpMain?: string;
  cpSupportLabel?: string;
  cpSupport?: string;
  learningFocusLabel?: string;
  learningFocus?: string;
  objectivesHeader?: string;
  objectivesList?: string[];
  operationalNote?: string;
  listStyle?: "bullet" | "number" | "alpha";
  items?: string[];
  collapsibleMode?: "text" | "steps";
  collapsibleItems?: { label: string; text: string }[];
  overline?: string;
  imageUrl?: string;
  caption?: string;
  conclusionText?: string;
  figureTheme?: "green" | "blue" | "neutral";
  procMode?: "tkji_test" | "exercise_tech";
  procCode?: string;
  procPurposeLabel?: string;
  procPurpose?: string;
  procToolsLabel?: string;
  procTools?: string;
  procMusclesLabel?: string;
  procMuscles?: string;
  procStepsHeader?: string;
  procSteps?: { label: string; text: string }[];
  procMistakesLabel?: string;
  procMistakes?: string;
  procVariationsLabel?: string;
  procBeginnerVariations?: string;
  procHighlightNote?: string;
  tableTitle?: string;
  tableDescription?: string;
  tableFootnote?: string;
  hasCategoryFilter?: boolean;
  tableVariants?: TableVariant[];
  formulaMode?: "fraction" | "linear";
  formulaLeft?: string;
  formulaNumerator?: string;
  formulaDenominator?: string;
  formulaLinearExpr?: string;
  formulaNote?: string;
  formulaCaseTitle?: string;
  formulaSteps?: FormulaStep[];
  formulaResult?: string;
  formulaCategoryBadge?: string;
  caseSubjectALabel?: string;
  caseSubjectBLabel?: string;
  caseRows?: CaseStudyRow[];
  caseAnalysisTitle?: string;
  caseAnalysisPoints?: string[];
  caseConclusionTitle?: string;
  caseConclusions?: string[];
  caseKeyTakeaway?: string;
  activityOptionATitle?: string;
  activityOptionAText?: string;
  activityOptionBTitle?: string;
  activityOptionBText?: string;
  activityNote?: string;
  fittFrequencies?: number[];
  fittIntensities?: string[];
  fittDurations?: number[];
  fittTypes?: string[];
  fittDisclaimer?: string;
  reflectionPrompt?: string;
  reflectionGuide?: string;
  reflectionSampleAnswer?: string;
  reflectionNote?: string;
  simulatorTitle?: string;
  simulatorFootnote?: string;
  tempoMethods?: TempoMethod[];
  videoUrl?: string;
  videoButtonLabel?: string;
  videoSource?: string;
  observationPoints?: string[];
  calloutTone?: "amber" | "emerald" | "sky" | "rose";
  question?: string;
  options?: { key: string; text: string }[];
  correctOption?: string;
  explanation?: string;
  glossaryItems?: GlossaryItem[];
  topicSegments?: TopicSegment[];
}

export const TOPIC_EMBEDDABLE_BLOCKS: {
  type: BlockType;
  label: string;
  icon: any;
  badgeClass: string;
}[] = [
  { type: "table", label: "+ Tabel Data", icon: TableIcon, badgeClass: "badge-tint-sky" },
  { type: "formula", label: "+ Rumus Hitung", icon: Calculator, badgeClass: "badge-tint-emerald" },
  { type: "procedure", label: "+ Prosedur / Teknik", icon: ClipboardCheck, badgeClass: "badge-tint-amber" },
  { type: "list", label: "+ Daftar Urutan", icon: ListOrdered, badgeClass: "edufit-surface-subtle" },
  { type: "collapsible", label: "+ Kotak Lipat", icon: FolderOpen, badgeClass: "edufit-surface-subtle" },
  { type: "callout", label: "+ Kotak Catatan", icon: MessageSquareWarning, badgeClass: "badge-tint-rose" },
  { type: "fitt_simulator", label: "+ Simulator FITT", icon: Sliders, badgeClass: "badge-tint-emerald" },
  { type: "tempo_simulator", label: "+ Grafik Progresi", icon: Activity, badgeClass: "badge-tint-sky" },
  { type: "case_study", label: "+ Studi Kasus", icon: GitCompare, badgeClass: "badge-tint-amber" },
  { type: "learning_activity", label: "+ Aktivitas A/B", icon: Compass, badgeClass: "edufit-surface-subtle" },
  { type: "video", label: "+ Video YouTube", icon: Video, badgeClass: "badge-tint-rose" },
  { type: "quiz", label: "+ Kuis Formatif", icon: HelpCircle, badgeClass: "badge-tint-emerald" },
  { type: "glossary", label: "+ Glosarium", icon: BookMarked, badgeClass: "edufit-surface-subtle" },
];

interface IslandNotification {
  id: number;
  message: string;
  subtitle?: string;
  type: "success" | "error" | "info";
}

type PreviewViewportSize = 320 | 375 | 425 | 768;

const BENTO_SHOWCASE_CLASSES = [
  "bento-showcase-0",
  "bento-showcase-1",
  "bento-showcase-2",
  "bento-showcase-3",
];

const SECTION_CHILD_COMPONENTS: {
  type: BlockType;
  label: string;
  shortDesc: string;
  icon: any;
  roleBadge: string;
}[] = [
  {
    type: "topic_section",
    label: "Sub-Topik Materi (Narasi + Sub-Poin + Infografis)",
    shortDesc: "Kartu sub-bab fleksibel dengan sub-poin, tabel, rumus, rincian langkah, & gambar",
    icon: LayoutList,
    roleBadge: "SUB-BAB",
  },
  {
    type: "procedure",
    label: "Prosedur Tes TKJI / Teknik Gerakan Latihan",
    shortDesc: "Kartu tata cara gerakan olahraga (Unit 3) atau prosedur pengukuran TKJI & Antropometri (Unit 4)",
    icon: ClipboardCheck,
    roleBadge: "PROSEDUR",
  },
  {
    type: "table",
    label: "Tabel Data / Norma Penilaian (Mendukung Paste Word)",
    shortDesc: "Tabel perbandingan aspek atau Tabel Norma Putra & Putri (mendukung tambah/hapus baris & kolom)",
    icon: TableIcon,
    roleBadge: "TABEL",
  },
  {
    type: "formula",
    label: "Rumus & Simulasi Perhitungan Matematika",
    shortDesc: "Rumus Pecahan atau Satu Baris (seluruh kata, label, dan langkah simulasi bebas diatur/dikosongkan)",
    icon: Calculator,
    roleBadge: "RUMUS",
  },
  {
    type: "fitt_simulator",
    label: "Simulator Interaktif Strategi FITT",
    shortDesc: "Kalkulator interaktif frekuensi, intensitas, durasi & jenis latihan",
    icon: Sliders,
    roleBadge: "SIMULATOR",
  },
  {
    type: "tempo_simulator",
    label: "Grafik Progresi Mingguan (Minggu 1–4)",
    shortDesc: "Visualisasi grafik batang peningkatan durasi/intensitas bertahap",
    icon: Activity,
    roleBadge: "GRAFIK",
  },
  {
    type: "callout",
    label: "Kotak Pertanyaan Pemantik / Peringatan Keselamatan",
    shortDesc: "Kotak sorotan khusus untuk pertanyaan pemantik, tips, atau perhatian medis",
    icon: MessageSquareWarning,
    roleBadge: "SOROTAN",
  },
  {
    type: "list",
    label: "Daftar Poin / Urutan di Dalam Bab",
    shortDesc: "Daftar butir bernomor, abjad, atau poin (mendukung tempel sekaligus dari Word)",
    icon: ListOrdered,
    roleBadge: "DAFTAR",
  },
  {
    type: "paragraph",
    label: "Paragraf Teks Bebas",
    shortDesc: "Paragraf narasi tambahan di sela-sela sub-bab",
    icon: AlignLeft,
    roleBadge: "TEKS",
  },
  {
    type: "figure",
    label: "Poster / Gambar Ilustrasi Mandiri",
    shortDesc: "Kartu khusus gambar/infografis dengan judul dan keterangan sumber",
    icon: ImageIcon,
    roleBadge: "GAMBAR",
  },
  {
    type: "collapsible",
    label: "Kotak Lipat (Accordion) Rincian Materi",
    shortDesc: "Kotak lipat interaktif berisi tahapan atau penjelasan tambahan",
    icon: FolderOpen,
    roleBadge: "ACCORDION",
  },
  {
    type: "video",
    label: "Video Demonstrasi YouTube",
    shortDesc: "Sematkan pemutar video gerakan di dalam bab ini",
    icon: Video,
    roleBadge: "VIDEO",
  },
];

const BLOCK_CATALOG_GROUPS: {
  groupId: string;
  groupLabel: string;
  description: string;
  items: { type: BlockType; label: string; shortDesc: string; icon: any }[];
}[] = [
  {
    groupId: "identitas_dan_bab",
    groupLabel: "1. Blok A (Identitas CP/TP) & Wadah Bab",
    description:
      "Diawali Blok A sebagai Identitas & Tujuan Pembelajaran (CP/TP), diikuti Wadah Bab Utama yang fleksibel.",
    items: [
      {
        type: "cp_tp",
        label: "Blok A: Identitas & Tujuan Pembelajaran (CP/TP)",
        shortDesc: "Blok utama pembuka unit: Elemen CP Utama, Pendukung, Fokus & Tujuan Pembelajaran (a, b, c...)",
        icon: Target,
      },
      {
        type: "section_container",
        label: "Wadah Bab Pembahasan (Container Fleksibel)",
        shortDesc: "Wadah bab (B, C, D...) yang di dalamnya bebas ditambah/digeser sub-bab, tabel, rumus, atau gambar",
        icon: Layers,
      },
      {
        type: "topic_section",
        label: "Sub-Topik Materi Mandiri (Tanpa Wadah Bab)",
        shortDesc: "Kartu pembahasan langsung berisi teks, sub-poin, gambar, dan kotak sorotan",
        icon: LayoutList,
      },
      {
        type: "procedure",
        label: "Prosedur Tes / Teknik Gerakan Mandiri",
        shortDesc: "Kartu prosedur langkah demi langkah di level utama",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    groupId: "kasus_aktivitas",
    groupLabel: "2. Studi Kasus, Rumus, Tabel & Aktivitas",
    description:
      "Zona analisis perbandingan siswa, tabel data, simulasi rumus matematika, dan Aktivitas Pilihan A & B.",
    items: [
      {
        type: "case_study",
        label: "Zona Studi Kasus Komparasi Siswa",
        shortDesc: "Tabel perbandingan 2 siswa, poin analisis, kesimpulan & pelajaran utama",
        icon: GitCompare,
      },
      {
        type: "learning_activity",
        label: "Zona Aktivitas Pembelajaran (Pilihan A & B)",
        shortDesc: "Pilihan A (Praktik Opsional) & Pilihan B (Analisis Kasus / Data Simulasi)",
        icon: Compass,
      },
      {
        type: "formula",
        label: "Blok Rumus & Simulasi Perhitungan (100% Custom)",
        shortDesc: "Rumus pecahan atau satu baris yang seluruh kata dan langkahnya bebas diatur/dikosongkan",
        icon: Calculator,
      },
      {
        type: "table",
        label: "Blok Tabel Data & Norma Penilaian",
        shortDesc: "Tabel data interaktif (mendukung tab Putra/Putri dan tempel dari Word)",
        icon: TableIcon,
      },
    ],
  },
  {
    groupId: "evaluasi_penutup",
    groupLabel: "3. Refleksi, Formatif, Rangkuman & Glosarium",
    description:
      "Zona penutup unit pembelajaran yang terhubung ke penilaian Guru dan kamus istilah siswa.",
    items: [
      {
        type: "reflection",
        label: "Zona Refleksi Pemahaman Siswa (Wajib · Dinilai Guru)",
        shortDesc: "Pertanyaan refleksi wajib beserta panduan dan acuan jawaban guru",
        icon: MessageSquareText,
      },
      {
        type: "quiz",
        label: "Zona Soal Formatif Pilihan Ganda",
        shortDesc: "Checkpoint pemahaman 1 soal pilihan ganda + kunci pembahasan",
        icon: HelpCircle,
      },
      {
        type: "list",
        label: "Zona Rangkuman Unit Pembelajaran",
        shortDesc: "Mendukung Tempel Sekaligus (Bulk Paste) seluruh poin rangkuman dari Word",
        icon: ListOrdered,
      },
      {
        type: "glossary",
        label: "Zona Glosarium / Kamus Istilah Unit",
        shortDesc: "Mendukung Tempel Sekaligus (Bulk Paste) tabel Istilah | Pengertian dari Word",
        icon: BookMarked,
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
    try {
      return typeof window !== "undefined"
        ? window.btoa(unescape(encodeURIComponent(str)))
        : "";
    } catch {
      return "";
    }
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
    return decodeURIComponent(escape(window.atob(base64)));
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

function stripMarkerFromHtml(htmlString: string): string {
  if (!htmlString) return "";
  const startIdx = htmlString.indexOf(EDUFIT_BLOCKS_MARKER_START);
  return startIdx !== -1
    ? htmlString.substring(0, startIdx).trim()
    : htmlString;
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

function compressImageToDataUrl(
  file: File,
  maxWidth = 1200,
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

export function formatSubPointLabel(
  style: SubPointStyle | undefined,
  idx: number
): string {
  const mode = style || "alpha";
  if (mode === "none") return "";
  if (mode === "alpha") return `${String.fromCharCode(97 + (idx % 26))}.`;
  if (mode === "number") return `${idx + 1}.`;
  if (mode === "paren") return `${idx + 1})`;
  return "•";
}

export function getHighlightTypeMeta(
  type?: HighlightBoxType,
  customLabel?: string
): {
  badgeLabel: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
} {
  switch (type) {
    case "pemantik":
      return {
        badgeLabel:
          customLabel !== undefined ? customLabel : "PERTANYAAN PEMANTIK",
        bgClass: "bg-[#fff7ed]",
        borderClass: "border-[#fed7aa]",
        textClass: "text-[#c2410c]",
      };
    case "kesimpulan":
      return {
        badgeLabel:
          customLabel !== undefined ? customLabel : "KESIMPULAN MATERI",
        bgClass: "bg-[#eff6ff]",
        borderClass: "border-[#bfdbfe]",
        textClass: "text-[#1d4ed8]",
      };
    case "peringatan":
      return {
        badgeLabel:
          customLabel !== undefined ? customLabel : "PERHATIAN & KESELAMATAN",
        bgClass: "bg-[#fff1f2]",
        borderClass: "border-[#fecdd3]",
        textClass: "text-[#be123c]",
      };
    case "tips":
    default:
      return {
        badgeLabel: customLabel !== undefined ? customLabel : "TIPS EDUFIT",
        bgClass: "bg-[#ecfdf5]",
        borderClass: "border-[#a7f3d0]",
        textClass: "text-[#065f46]",
      };
  }
}

function parseBulkListFromText(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) =>
      line.replace(/^(\d+[\.\)]\s*|[a-zA-Z][\.\)]\s*|[-•*]\s*)/, "").trim()
    )
    .filter(Boolean);
}

function parseBulkSubPointsFromText(
  rawText: string,
  style: SubPointStyle = "alpha"
): SubPointItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const items: SubPointItem[] = [];

  lines.forEach((line, idx) => {
    const prefixMatch = line.match(/^(\d+[\.\)]|[a-zA-Z][\.\)]|[-•*])\s+(.*)$/);
    const detectedCode = prefixMatch
      ? prefixMatch[1]
      : formatSubPointLabel(style, idx);
    const cleaned = prefixMatch ? prefixMatch[2].trim() : line;
    if (!cleaned) return;

    const colonIdx = cleaned.indexOf(":");
    const dashIdx = cleaned.indexOf(" — ");
    if (colonIdx > 0 && colonIdx < 55) {
      items.push({
        id: generateId(),
        code: detectedCode,
        title: cleaned.slice(0, colonIdx).trim(),
        text: cleaned.slice(colonIdx + 1).trim(),
        steps: [],
        attachedBlocks: [],
      });
    } else if (dashIdx > 0 && dashIdx < 55) {
      items.push({
        id: generateId(),
        code: detectedCode,
        title: cleaned.slice(0, dashIdx).trim(),
        text: cleaned.slice(dashIdx + 3).trim(),
        steps: [],
        attachedBlocks: [],
      });
    } else {
      items.push({
        id: generateId(),
        code: detectedCode,
        title: "",
        text: cleaned,
        steps: [],
        attachedBlocks: [],
      });
    }
  });

  return items;
}

function parseBulkGlossaryFromText(rawText: string): GlossaryItem[] {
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
      low === "istilah" ||
      low === "pengertian"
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
    } else if (
      cleanNumbered.includes(" : ") ||
      cleanNumbered.includes(" — ") ||
      cleanNumbered.includes(" - ")
    ) {
      const sep = cleanNumbered.includes(" : ")
        ? " : "
        : cleanNumbered.includes(" — ")
        ? " — "
        : " - ";
      const parts = cleanNumbered.split(sep);
      const term = parts[0].trim();
      const def = parts.slice(1).join(sep).trim();
      if (term && def) items.push({ term, definition: def });
    } else if (i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const term = cleanNumbered;
      const def = lines[i + 1].replace(/^\|\s*/, "").trim();
      if (term && def) {
        items.push({ term, definition: def });
        i++;
      }
    }
  }
  return items;
}

function parseBulkTableFromText(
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

function getBlockTypeMeta(type: BlockType): {
  label: string;
  badge: string;
  zoneLabel: string;
} {
  switch (type) {
    case "cp_tp":
      return {
        label: "Blok A: Identitas & Tujuan Pembelajaran (CP/TP)",
        badge: "BLOK A · IDENTITAS CP/TP",
        zoneLabel: "Identitas",
      };
    case "section_container":
      return {
        label: "Wadah Bab Pembahasan (Container Fleksibel)",
        badge: "WADAH BAB",
        zoneLabel: "Bab Materi",
      };
    case "topic_section":
      return {
        label: "Sub-Topik Materi, Sub-Poin & Infografis",
        badge: "SUB-BAB MATERI",
        zoneLabel: "Isi Bab",
      };
    case "heading":
      return { label: "Judul Sub-Bagian", badge: "SUB-JUDUL", zoneLabel: "Isi Bab" };
    case "paragraph":
      return { label: "Paragraf Penjelasan", badge: "PARAGRAF", zoneLabel: "Isi Bab" };
    case "list":
      return {
        label: "Daftar Poin / Rangkuman Unit",
        badge: "RANGKUMAN / DAFTAR",
        zoneLabel: "Penutup / Isi",
      };
    case "collapsible":
      return { label: "Kotak Lipat Rincian", badge: "ACCORDION", zoneLabel: "Isi Bab" };
    case "figure":
      return { label: "Gambar / Poster Ilustrasi", badge: "POSTER", zoneLabel: "Isi Bab" };
    case "procedure":
      return {
        label: "Prosedur Tes TKJI / Teknik Gerakan",
        badge: "PROSEDUR & TEKNIK",
        zoneLabel: "Isi Bab",
      };
    case "table":
      return { label: "Tabel Data & Norma Penilaian", badge: "TABEL DATA", zoneLabel: "Isi Bab" };
    case "formula":
      return {
        label: "Rumus & Simulasi Perhitungan",
        badge: "RUMUS HITUNG",
        zoneLabel: "Isi Bab",
      };
    case "case_study":
      return {
        label: "Studi Kasus Komparasi Siswa",
        badge: "STUDI KASUS",
        zoneLabel: "Studi Kasus",
      };
    case "learning_activity":
      return {
        label: "Aktivitas Pembelajaran (Pilihan A & B)",
        badge: "AKTIVITAS",
        zoneLabel: "Aktivitas",
      };
    case "fitt_simulator":
      return {
        label: "Simulator Interaktif Strategi FITT",
        badge: "SIMULATOR FITT",
        zoneLabel: "Interaktif",
      };
    case "tempo_simulator":
      return {
        label: "Grafik Progresi & Intensitas",
        badge: "GRAFIK PROGRESI",
        zoneLabel: "Interaktif",
      };
    case "video":
      return { label: "Video Demonstrasi YouTube", badge: "VIDEO", zoneLabel: "Media" };
    case "callout":
      return {
        label: "Kotak Pertanyaan Pemantik / Catatan",
        badge: "PEMANTIK / CATATAN",
        zoneLabel: "Sorotan",
      };
    case "reflection":
      return {
        label: "Refleksi Pemahaman Siswa (Wajib · Dinilai Guru)",
        badge: "REFLEKSI WAJIB",
        zoneLabel: "Refleksi",
      };
    case "quiz":
      return {
        label: "Soal Formatif Pilihan Ganda",
        badge: "FORMATIF",
        zoneLabel: "Formatif",
      };
    case "glossary":
      return {
        label: "Glosarium / Kamus Istilah",
        badge: "GLOSARIUM",
        zoneLabel: "Glosarium",
      };
  }
}

function getBlockSummaryPreview(b: ContentBlock): string {
  switch (b.type) {
    case "cp_tp":
      return `${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || "Identitas & Tujuan Pembelajaran"
      } (${(b.objectivesList || []).filter(Boolean).length} Tujuan)`;
    case "section_container": {
      const children = b.children || [];
      return `${b.headingCode ? `Bab ${b.headingCode}: ` : ""}${
        b.title || "Judul Bab Utama"
      } — Berisi ${children.length} Bagian`;
    }
    case "topic_section": {
      const segLen = Array.isArray(b.topicSegments) ? b.topicSegments.length : 0;
      const spCount = (b.subPoints || []).length;
      return `${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || "Sub-Materi"
      }${segLen > 0 ? ` · (${segLen} Elemen)` : spCount > 0 ? ` · (${spCount} Sub-Poin)` : ""}`;
    }
    case "heading":
      return `${b.headingCode ? `[${b.headingCode}] ` : ""}${
        b.title || b.value || "Judul Bagian"
      }`;
    case "paragraph":
      return b.value
        ? b.value.slice(0, 85) + (b.value.length > 85 ? "..." : "")
        : "Paragraf kosong...";
    case "list":
      return `${b.title || "Daftar Poin / Rangkuman"} (${
        (b.items || []).filter(Boolean).length
      } butir)`;
    case "procedure":
      return `${b.procCode ? `${b.procCode}. ` : ""}${
        b.title || "Prosedur / Teknik"
      }`;
    case "table":
      return `${b.tableTitle || "Tabel Data"} (${
        b.hasCategoryFilter
          ? "Tab Kategori"
          : `${b.tableVariants?.[0]?.rows?.length || 0} baris`
      })`;
    case "formula":
      return `${b.title || "Rumus Perhitungan"} ${
        b.formulaMode === "linear"
          ? b.formulaLinearExpr
            ? `— ${b.formulaLinearExpr}`
            : ""
          : b.formulaLeft || b.formulaNumerator
          ? `— ${b.formulaLeft || ""} = ${b.formulaNumerator || ""} / ${
              b.formulaDenominator || ""
            }`
          : ""
      }`;
    case "case_study":
      return `${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || "Studi Kasus Komparasi"
      }`;
    case "learning_activity":
      return `${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || "Aktivitas Pembelajaran"
      }`;
    case "fitt_simulator":
      return `${b.title || "Simulasi Interaktif Menyusun Strategi FITT"}`;
    case "reflection":
      return `${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.reflectionPrompt || b.value || "Pertanyaan refleksi..."
      }`;
    case "figure":
      return `${b.title || "Gambar Ilustrasi"} ${
        b.imageUrl ? "— Terpasang" : "— Belum Ada Gambar"
      }`;
    case "callout":
      return `${b.title || "Catatan"}: ${(b.value || "").slice(0, 65)}`;
    case "quiz":
      return `${b.title || "Formatif"}: ${b.question || "Pertanyaan formatif"}`;
    case "glossary":
      return `${b.title || "Glosarium"} (${
        (b.glossaryItems || []).length
      } istilah)`;
    default:
      return b.title || b.value || "Bagian Materi";
  }
}

function countTotalBlocksRecursive(blocks: ContentBlock[]): number {
  let count = 0;
  blocks.forEach((b) => {
    count += 1;
    if (b.type === "section_container" && Array.isArray(b.children)) {
      count += b.children.length;
    }
  });
  return count;
}

export default function MateriPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [allMaterials, setAllMaterials] = useState<any[]>([]);
  const [allReflections, setAllReflections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [viewMode, setViewMode] = useState<"list" | "form">("list");
  const [gaugeMode, setGaugeMode] = useState<"graded" | "blocks" | "units">(
    "graded"
  );

  const [islandAlert, setIslandAlert] = useState<IslandNotification | null>(
    null
  );
  const islandTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerDynamicIsland = useCallback(
    (
      message: string,
      subtitle?: string,
      type: "success" | "error" | "info" = "info"
    ) => {
      if (islandTimerRef.current) clearTimeout(islandTimerRef.current);
      setIslandAlert({ id: Date.now(), message, subtitle, type });
      islandTimerRef.current = setTimeout(() => setIslandAlert(null), 3400);
    },
    []
  );

  const [isQuickJumpOpen, setIsQuickJumpOpen] = useState(false);
  const quickJumpRef = useRef<HTMLDivElement>(null);

  const [workspaceLayout, setWorkspaceLayout] = useState<
    "split" | "editor" | "preview"
  >("split");
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewportSize>(375);
  const [previewStage, setPreviewStage] = useState<"detail" | "overview">(
    "detail"
  );
  const [previewSectionFilter, setPreviewSectionFilter] = useState<
    "all" | "materi" | "media" | "interaktif"
  >("all");
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [glossarySearch, setGlossarySearch] = useState<Record<string, string>>(
    {}
  );

  const [activeFocusedBlockId, setActiveFocusedBlockId] = useState<
    string | null
  >(null);
  const [autoSyncPreviewScroll, setAutoSyncPreviewScroll] =
    useState<boolean>(true);
  const previewScrollContainerRef = useRef<HTMLDivElement>(null);

  const [isWordImporterOpen, setIsWordImporterOpen] = useState(false);
  const [rawWordDocumentText, setRawWordDocumentText] = useState("");

  const [collapsedBlocks, setCollapsedBlocks] = useState<
    Record<string, boolean>
  >({});
  const [singleFocusMode, setSingleFocusMode] = useState<boolean>(false);
  const [insertMenuAtIndex, setInsertMenuAtIndex] = useState<number | null>(
    null
  );
  const [insertChildMenuTarget, setInsertChildMenuTarget] = useState<{
    containerId: string;
    atIndex: number;
  } | null>(null);

  const [openSegmentPickerKey, setOpenSegmentPickerKey] = useState<
    string | null
  >(null);
  const [collapsedSegments, setCollapsedSegments] = useState<
    Record<string, boolean>
  >({});

  const [activePickerGroup, setActivePickerGroup] =
    useState<string>("identitas_dan_bab");
  const [bulkPasteBuffer, setBulkPasteBuffer] = useState<
    Record<string, string>
  >({});

  const [previewFittSelection, setPreviewFittSelection] = useState<
    Record<
      string,
      { freq: number; intensity: string; duration: number; type: string }
    >
  >({});

  const identitasCardRef = useRef<HTMLDivElement>(null);
  const previewColumnSlotRef = useRef<HTMLDivElement>(null);
  const [floatingPreview, setFloatingPreview] = useState<{
    isFloating: boolean;
    top: number;
    left: number;
    width: number;
    height: number;
  }>({ isFloating: false, top: 14, left: 0, width: 0, height: 700 });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalUnitName, setOriginalUnitName] = useState<string>("");
  const [unitName, setUnitName] = useState("");
  const [triggerQuestion, setTriggerQuestion] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [uploadingBlockId, setUploadingBlockId] = useState<string | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);

  const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>([]);

  const [previewSelectedVariant, setPreviewSelectedVariant] = useState<
    Record<string, number>
  >({});
  const [previewTempoTab, setPreviewTempoTab] = useState<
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

  // Scroll sinkronisasi presisi ke dalam layar HP tanpa memotong Hero Card di bagian atas
  const scrollPreviewToBlock = useCallback(
    (
      targetNodeId: string,
      fallbackBlockId?: string,
      scrollToTopEdge = false
    ) => {
      setActiveFocusedBlockId(targetNodeId);
      if (!autoSyncPreviewScroll) return;
      if (previewStage !== "detail") setPreviewStage("detail");
      if (previewSectionFilter !== "all") setPreviewSectionFilter("all");

      setTimeout(() => {
        requestAnimationFrame(() => {
          const container = previewScrollContainerRef.current;
          if (!container) return;

          if (scrollToTopEdge) {
            container.scrollTo({ top: 0, behavior: "smooth" });
            return;
          }

          const targetEl =
            document.getElementById(`preview-node-${targetNodeId}`) ||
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
              currentScrollTop + offsetInsideContainer - 16
            );
            container.scrollTo({
              top: desiredScrollTop,
              behavior: "smooth",
            });
          }
        });
      }, 35);
    },
    [autoSyncPreviewScroll, previewStage, previewSectionFilter]
  );

  useEffect(() => {
    if (viewMode !== "form" || workspaceLayout !== "split") {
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
      const triggerEl = identitasCardRef.current;
      const slotEl = previewColumnSlotRef.current;
      if (!triggerEl || !slotEl) return;

      const navEl = document.getElementById("edufit-top-navbar");
      const navBottom = navEl
        ? Math.max(0, navEl.getBoundingClientRect().bottom)
        : 0;
      const safeTop = Math.max(12, Math.min(84, navBottom + 10));
      const availableHeight = Math.max(540, window.innerHeight - safeTop - 14);

      const triggerRect = triggerEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const shouldFloat = triggerRect.top <= safeTop + 12;

      setFloatingPreview({
        isFloating: shouldFloat,
        top: safeTop,
        left: slotRect.left,
        width: slotRect.width,
        height: availableHeight,
      });
    };

    updateFloatingPosition();
    window.addEventListener("scroll", updateFloatingPosition, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", updateFloatingPosition, {
      passive: true,
    });
    return () => {
      window.removeEventListener("scroll", updateFloatingPosition, {
        capture: true,
      });
      window.removeEventListener("resize", updateFloatingPosition);
    };
  }, [viewMode, workspaceLayout, contentBlocks.length]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        quickJumpRef.current &&
        !quickJumpRef.current.contains(e.target as Node)
      ) {
        setIsQuickJumpOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchMaterials = async () => {
    setIsLoading(true);
    try {
      const [matRes, refRes] = await Promise.all([
        supabase
          .from("master_materials")
          .select("*")
          .order("grade_level", { ascending: true })
          .order("order_index", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("student_reflections")
          .select("id, unit_name, score, grade, material_id"),
      ]);
      if (matRes.error) throw matRes.error;
      setAllMaterials(matRes.data || []);
      setAllReflections(refRes.data || []);
    } catch (error: any) {
      toast.error("Gagal menarik data materi: " + (error?.message || ""));
      triggerDynamicIsland(
        "Gagal Memuat Modul Materi",
        error?.message,
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === "list") fetchMaterials();
  }, [viewMode]);

  const materials = useMemo(() => {
    const arr = allMaterials.filter(
      (m) => Number(m.grade_level) === Number(activeGrade)
    );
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
  }, [allMaterials, activeGrade]);

  const createDefaultBlock = (type: BlockType): ContentBlock => {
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
            "4. Tujuan Pembelajaran — Peserta didik diharapkan mampu:",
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
          subtitle: "",
          value: "",
          sectionSummary: "",
          children: [
            {
              id: generateId(),
              type: "topic_section",
              headingCode: "1",
              title: "",
              value: "",
              subPointStyle: "alpha",
              subPoints: [],
              highlightType: "tips",
              highlightCustomLabel: "TIPS EDUFIT",
              imageUrl: "",
              caption: "",
              conclusionText: "",
              figureTheme: "green",
            },
          ],
        };
      case "topic_section":
        return {
          id,
          type: "topic_section",
          headingCode: "",
          title: "",
          value: "",
          subPointStyle: "alpha",
          subPoints: [],
          highlightType: "tips",
          highlightCustomLabel: "TIPS EDUFIT",
          imageUrl: "",
          caption: "",
          conclusionText: "",
          figureTheme: "green",
        };
      case "heading":
        return {
          id,
          type: "heading",
          headingLevel: "sub",
          headingCode: "",
          title: "",
          value: "",
        };
      case "paragraph":
        return { id, type: "paragraph", value: "" };
      case "list":
        return {
          id,
          type: "list",
          headingCode: "K",
          title: "Rangkuman Unit Pembelajaran",
          listStyle: "number",
          value: "",
          items: ["", ""],
        };
      case "collapsible":
        return {
          id,
          type: "collapsible",
          title: "",
          collapsibleMode: "steps",
          value: "",
          collapsibleItems: [{ label: "Tahap 1", text: "" }],
        };
      case "figure":
        return {
          id,
          type: "figure",
          overline: "",
          title: "",
          imageUrl: "",
          caption: "",
          figureTheme: "green",
          value: "",
        };
      case "procedure":
        return {
          id,
          type: "procedure",
          procMode: "tkji_test",
          procCode: "1",
          title: "",
          imageUrl: "",
          caption: "",
          procPurposeLabel: "a. Tujuan Pengukuran",
          procPurpose: "",
          procToolsLabel: "b. Alat & Petugas",
          procTools: "",
          procMusclesLabel: "Kelompok Otot Utama yang Bekerja",
          procMuscles: "",
          procStepsHeader: "Tahapan Pelaksanaan:",
          procSteps: [
            { label: "1. Persiapan", text: "" },
            { label: "2. Pelaksanaan", text: "" },
          ],
          procMistakesLabel: "c. Kesalahan yang Perlu Dihindari:",
          procMistakes: "",
          procVariationsLabel: "Variasi untuk Pemula:",
          procBeginnerVariations: "",
          procHighlightNote: "",
          value: "",
        };
      case "table":
        return {
          id,
          type: "table",
          tableTitle: "",
          tableDescription: "",
          tableFootnote: "",
          hasCategoryFilter: false,
          value: "",
          tableVariants: [
            {
              id: generateId(),
              label: "Umum",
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
          overline: "RUMUS & SIMULASI PERHITUNGAN",
          title: "",
          formulaMode: "fraction",
          formulaLeft: "",
          formulaNumerator: "",
          formulaDenominator: "",
          formulaLinearExpr: "",
          formulaNote: "",
          formulaCaseTitle: "",
          formulaSteps: [],
          formulaResult: "",
          formulaCategoryBadge: "",
          value: "",
        };
      case "case_study":
        return {
          id,
          type: "case_study",
          headingCode: "G",
          title: "",
          subtitle: "",
          caseSubjectALabel: "Siswa A",
          caseSubjectBLabel: "Siswa B",
          caseRows: [
            { aspect: "", subjectA: "", subjectB: "" },
            { aspect: "", subjectA: "", subjectB: "" },
          ],
          caseAnalysisTitle: "1. Analisis Data",
          caseAnalysisPoints: [],
          caseConclusionTitle: "2. Kesimpulan",
          caseConclusions: [],
          caseKeyTakeaway: "",
          value: "",
        };
      case "learning_activity":
        return {
          id,
          type: "learning_activity",
          headingCode: "H",
          title: "Aktivitas Pembelajaran",
          activityOptionATitle: "Pilihan A — Praktik Opsional",
          activityOptionAText: "",
          activityOptionBTitle: "Pilihan B — Analisis Kasus / Data Simulasi",
          activityOptionBText: "",
          activityNote: "",
          value: "",
        };
      case "fitt_simulator":
        return {
          id,
          type: "fitt_simulator",
          headingCode: "",
          overline: "SIMULASI INTERAKTIF PRINSIP FITT",
          title: "Simulasi Menyusun Strategi FITT",
          subtitle: "",
          fittFrequencies: [2, 3, 4],
          fittIntensities: ["Ringan", "Sedang", "Berat"],
          fittDurations: [10, 15, 20],
          fittTypes: ["Jalan cepat", "Jogging ringan", "Bersepeda"],
          fittDisclaimer: "",
          value: "",
        };
      case "reflection":
        return {
          id,
          type: "reflection",
          headingCode: "I",
          title: "Refleksi Pemahaman Siswa (Dinilai Guru)",
          reflectionPrompt: triggerQuestion || "",
          reflectionGuide: "",
          reflectionSampleAnswer: "",
          reflectionNote: "",
          value: "",
        };
      case "tempo_simulator":
        return {
          id,
          type: "tempo_simulator",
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
      case "video":
        return {
          id,
          type: "video",
          title: "",
          value: "",
          videoButtonLabel: "Putar Video",
          videoUrl: "",
          observationPoints: [],
        };
      case "callout":
        return {
          id,
          type: "callout",
          title: "",
          calloutTone: "amber",
          value: "",
        };
      case "quiz":
        return {
          id,
          type: "quiz",
          headingCode: "J",
          title: "Soal Formatif Cek Pemahaman",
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
          title: "Glosarium Unit Pembelajaran",
          value: "",
          glossaryItems: [{ term: "", definition: "" }],
        };
    }
  };

  const autoMigrateFlatToHierarchy = (
    rawBlocks: ContentBlock[]
  ): ContentBlock[] => {
    if (!Array.isArray(rawBlocks) || rawBlocks.length === 0) return [];
    const alreadyHasContainer = rawBlocks.some(
      (b) => b.type === "section_container"
    );
    if (alreadyHasContainer) return rawBlocks;

    const topLevelStandaloneTypes: BlockType[] = [
      "cp_tp",
      "case_study",
      "learning_activity",
      "reflection",
      "quiz",
      "glossary",
    ];

    const result: ContentBlock[] = [];
    let currentContainer: ContentBlock | null = null;
    let sectionCounter = 0;
    const sectionLetters = ["B", "C", "D", "E", "F", "G", "H", "I"];

    rawBlocks.forEach((b) => {
      const isRangkumanList =
        b.type === "list" &&
        String(b.title || "").toLowerCase().includes("rangkuman");

      if (topLevelStandaloneTypes.includes(b.type) || isRangkumanList) {
        if (currentContainer) {
          result.push(currentContainer);
          currentContainer = null;
        }
        result.push(b);
        return;
      }

      if (
        b.type === "heading" &&
        (b.headingLevel === "section" || !b.headingLevel)
      ) {
        if (currentContainer) result.push(currentContainer);
        const code =
          b.headingCode ||
          sectionLetters[sectionCounter] ||
          `${sectionCounter + 1}`;
        sectionCounter++;
        currentContainer = {
          id: generateId(),
          type: "section_container",
          headingCode: code,
          title: b.title || b.value || "Bab Pembahasan",
          value: "",
          children: [],
        };
        return;
      }

      if (!currentContainer) {
        const code = sectionLetters[sectionCounter] || "B";
        sectionCounter++;
        currentContainer = {
          id: generateId(),
          type: "section_container",
          headingCode: code,
          title: b.title || "Pembahasan Materi Inti",
          value: "",
          children: [b],
        };
      } else {
        currentContainer.children = [...(currentContainer.children || []), b];
      }
    });

    if (currentContainer) result.push(currentContainer);
    return result;
  };

  // === AKHIR BAGIAN 1 (Lanjut Bagian 2 tepat di bawah baris ini) ===

  // === AWAL BAGIAN 2A (Tempel tepat di bawah AKHIR BAGIAN 1) ===

  const handleSmartWordDocumentImport = () => {
    const raw = rawWordDocumentText.trim();
    if (!raw)
      return toast.error(
        "Tempelkan teks naskah dari Microsoft Word terlebih dahulu."
      );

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
      title: "Rangkuman Unit Pembelajaran",
      listStyle: "number",
      items: [],
    };
    const glossaryBlock: ContentBlock = {
      ...createDefaultBlock("glossary"),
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

      if (i < 3 && (low.startsWith("unit ") || low.includes("kelas x"))) {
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

      const majorHeadingMatch = line.match(/^([B-O])\.\s*(.+)$/);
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
        currentSubTopic = {
          ...createDefaultBlock("topic_section"),
          headingCode: "",
          title: secTitle,
          value: "",
          subPoints: [],
        };
        currentContainer = {
          id: generateId(),
          type: "section_container",
          headingCode: secLetter,
          title: secTitle,
          value: "",
          children: [currentSubTopic],
        };
        continue;
      }

      if (parseMode === "objectives") {
        if (low.startsWith("tujuan tersebut merupakan")) {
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
          if (
            currentContainer.children &&
            currentContainer.children.length === 1 &&
            !currentContainer.children[0].value &&
            (currentContainer.children[0].subPoints || []).length === 0 &&
            currentContainer.children[0].headingCode === ""
          ) {
            currentSubTopic = currentContainer.children[0];
            currentSubTopic.headingCode = numStr;
            currentSubTopic.title = titleStr;
          } else {
            currentSubTopic = {
              ...createDefaultBlock("topic_section"),
              headingCode: numStr,
              title: titleStr,
              value: "",
              subPoints: [],
            };
            currentContainer.children = [
              ...(currentContainer.children || []),
              currentSubTopic,
            ];
          }
          continue;
        }

        const subAlphaMatch = line.match(/^([a-z])\.\s+(.+)$/);
        if (subAlphaMatch && currentSubTopic) {
          const rawSub = subAlphaMatch[2].trim();
          const colonIdx = rawSub.indexOf(":");
          const spItem: SubPointItem = {
            id: generateId(),
            code: `${subAlphaMatch[1]}.`,
            title:
              colonIdx > 0 && colonIdx < 45
                ? rawSub.slice(0, colonIdx).trim()
                : "",
            text:
              colonIdx > 0 && colonIdx < 45
                ? rawSub.slice(colonIdx + 1).trim()
                : rawSub,
            steps: [],
            attachedBlocks: [],
          };
          currentSubTopic.subPointStyle = "alpha";
          currentSubTopic.subPoints = [
            ...(currentSubTopic.subPoints || []),
            spItem,
          ];
          continue;
        }

        if (currentSubTopic) {
          currentSubTopic.value = currentSubTopic.value
            ? `${currentSubTopic.value}\n\n${line}`
            : line;
        }
      }
    }

    if (currentContainer) generatedContainers.push(currentContainer);
    if (!cpTpBlock.objectivesList?.length) cpTpBlock.objectivesList = [""];
    if (!rangkumanBlock.items?.length) rangkumanBlock.items = [""];
    if (!glossaryBlock.glossaryItems?.length)
      glossaryBlock.glossaryItems = [{ term: "", definition: "" }];

    if (detectedUnitTitle) setUnitName(detectedUnitTitle);
    setContentBlocks([
      cpTpBlock,
      ...generatedContainers,
      createDefaultBlock("learning_activity"),
      reflectionBlock,
      quizBlock,
      rangkumanBlock,
      glossaryBlock,
    ]);
    setIsWordImporterOpen(false);
    setRawWordDocumentText("");
    triggerDynamicIsland(
      "Naskah Word Berhasil Diimpor!",
      "Seluruh kode, sub-poin, dan urutan blok bebas Anda sesuaikan.",
      "success"
    );
  };

  const applyUnitStructuralPreset = (unitNumber: 1 | 2 | 3 | 4 | 5 | 6) => {
    const presets: Record<
      number,
      {
        title: string;
        reflection: string;
        guide: string;
        sample: string;
        blocks: ContentBlock[];
      }
    > = {
      1: {
        title:
          "Unit 1: Konsep Dasar Kebugaran Jasmani dan Keselamatan Aktivitas Fisik",
        reflection:
          "Mengapa dua siswa dengan jumlah nilai TKJI yang sama belum tentu membutuhkan prioritas latihan yang sama?",
        guide:
          "Hubungkan perbedaan antara total nilai kategori TKJI dengan profil kekuatan/kelemahan tiap butir komponen kebugaran.",
        sample:
          "Total nilai menunjukkan kategori umum, sedangkan nilai per butir menunjukkan profil komponen fisik spesifik yang perlu ditingkatkan.",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            learningFocus:
              "Memahami konsep dasar kebugaran jasmani, komponen terkait kesehatan & keterampilan, faktor penentu, serta prinsip keselamatan.",
            objectivesList: [
              "Menjelaskan pengertian kebugaran jasmani dan manfaatnya bagi kesehatan serta kehidupan sehari-hari.",
              "Membedakan komponen kebugaran terkait kesehatan dan keterampilan.",
              "Mengidentifikasi faktor-faktor yang memengaruhi kebugaran jasmani.",
              "Menjelaskan prinsip keselamatan sebelum, selama, dan setelah aktivitas fisik.",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Pengantar & Pengertian Kebugaran Jasmani",
            sectionSummary:
              "Perbedaan aktivitas fisik, latihan fisik, dan kebugaran jasmani beserta manfaat utamanya.",
            value: "",
            children: [
              {
                ...createDefaultBlock("topic_section"),
                headingCode: "",
                title: "Mengapa Setiap Orang Memiliki Kebugaran Berbeda?",
                value:
                  "Andi mampu berlari cepat tetapi mudah lelah saat jogging lama. Budi kuat jogging lama tetapi kesulitan latihan otot atas. Kebugaran jasmani ditentukan oleh beberapa komponen yang saling mendukung.",
                highlightType: "pemantik",
                highlightCustomLabel: "PERTANYAAN PEMANTIK",
                conclusionText:
                  "Mengapa seorang siswa yang mampu melakukan banyak push-up belum tentu mampu berlari dalam waktu lama?",
              },
              {
                ...createDefaultBlock("topic_section"),
                headingCode: "1",
                title:
                  "Perbedaan Aktivitas Fisik, Latihan Fisik, dan Kebugaran Jasmani",
                value: "Ketiga istilah ini mempunyai makna berbeda:",
                subPointStyle: "alpha",
                subPoints: [
                  {
                    id: generateId(),
                    code: "a.",
                    title: "Aktivitas Fisik",
                    text: "Gerakan tubuh oleh otot rangka yang membutuhkan pengeluaran energi (berjalan, bersepeda).",
                  },
                  {
                    id: generateId(),
                    code: "b.",
                    title: "Latihan Fisik",
                    text: "Aktivitas fisik yang direncanakan dan terstruktur untuk meningkatkan kebugaran (jogging teratur).",
                  },
                  {
                    id: generateId(),
                    code: "c.",
                    title: "Kebugaran Jasmani",
                    text: "Kemampuan fisik yang mendukung pelaksanaan aktivitas (daya tahan, kekuatan, kelenturan).",
                  },
                ],
              },
            ],
          },
        ],
      },
      2: {
        title: "Unit 2: Latihan Daya Tahan dan Pengaturan Intensitas",
        reflection:
          "Jika temanmu mampu jogging selama 20 menit dengan nyaman, sedangkan kamu sangat lelah setelah 10 menit, apakah kamu harus mengikuti kecepatan dan durasi yang sama?",
        guide: "Gunakan konsep intensitas relatif dan prinsip individualisasi.",
        sample:
          "Tidak harus, karena kemampuan setiap orang berbeda. Berdasarkan prinsip individualisasi, kecepatan dan durasi disesuaikan kemampuan sendiri.",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            learningFocus:
              "Memahami daya tahan kardiorespirasi, sistem energi aerobik & anaerobik, serta pengukuran intensitas (tes bicara, denyut nadi, RPE).",
            objectivesList: [
              "Menjelaskan pengertian daya tahan kardiorespirasi dan sistem energi aerobik-anaerobik.",
              "Menghitung frekuensi denyut nadi (bpm) dan menggunakan tes bicara serta skala RPE (0–10).",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Pengukuran Intensitas: Tes Bicara, Denyut Nadi & RPE",
            sectionSummary:
              "Cara memantau intensitas latihan secara praktis dan aman.",
            value: "",
            children: [
              {
                ...createDefaultBlock("topic_section"),
                headingCode: "1",
                title: "Tes Bicara (Talk Test) & Skala RPE (0–10)",
                value:
                  "Intensitas ringan masih bisa bernyanyi, intensitas sedang bisa berbicara namun sulit bernyanyi, intensitas berat sulit berbicara tanpa jeda.",
              },
              {
                ...createDefaultBlock("formula"),
                overline: "RUMUS DENYUT NADI & HRMAKS",
                title: "Menghitung Denyut Nadi (BPM) & Perkiraan HRmaks",
                formulaMode: "linear",
                formulaLinearExpr:
                  "HRmaks = 220 − Usia  |  BPM = Denyut 15 dtk × 4",
                formulaNote:
                  "Angka HRmaks hanya perkiraan matematis, bukan target wajib.",
                formulaCaseTitle: "Contoh Siswa Usia 17 Tahun:",
                formulaSteps: [
                  {
                    label: "Denyut 15 detik = 28 kali",
                    expression: "28 × 4 = 112 bpm",
                  },
                  {
                    label: "Perkiraan HRmaks",
                    expression: "220 − 17 = 203 bpm",
                  },
                ],
                formulaResult: "Denyut = 112 bpm (HRmaks ≈ 203 bpm)",
                formulaCategoryBadge: "ILUSTRASI MATEMATIS",
              },
            ],
          },
        ],
      },
      3: {
        title: "Unit 3: Latihan Kekuatan dan Kelenturan",
        reflection:
          "Mengapa seseorang yang mampu melakukan banyak push-up belum tentu mempunyai kelenturan yang baik?",
        guide:
          "Bedakan fokus antara kekuatan otot, daya tahan otot, dan kelenturan (ROM).",
        sample:
          "Kekuatan otot menghasilkan gaya, daya tahan otot mempertahankan kontraksi berulang, sedangkan kelenturan berkaitan dengan rentang gerak sendi (ROM).",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            learningFocus:
              "Memahami kekuatan otot, daya tahan otot, kelenturan (ROM), teknik dasar latihan bodyweight, serta peregangan dinamis vs statis.",
            objectivesList: [
              "Menjelaskan teknik dasar latihan kekuatan bodyweight (push-up, crunch, squat, plank, step-up).",
              "Membedakan peregangan dinamis dan peregangan statis.",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Bentuk Latihan Kekuatan Dasar & Kelenturan",
            sectionSummary:
              "Teknik pelaksanaan gerakan latihan beban tubuh dan peregangan.",
            value: "",
            children: [
              {
                ...createDefaultBlock("procedure"),
                procMode: "exercise_tech",
                procCode: "1",
                title: "Teknik Dasar Push-up, Squat, dan Plank",
                procMuscles:
                  "Otot dada (pectoralis), trisep, bahu, core, kuadrisep, dan gluteus.",
                procSteps: [
                  {
                    label: "1. Posisi Awal",
                    text: "Jaga garis tubuh tetap lurus dan stabil.",
                  },
                  {
                    label: "2. Pelaksanaan",
                    text: "Lakukan gerakan secara terkontrol tanpa menahan napas.",
                  },
                ],
                procMistakes:
                  "Pinggul melorot, lutut masuk ke dalam saat squat, atau memaksakan repetisi saat teknik memburuk.",
                procBeginnerVariations:
                  "Push-up dinding, push-up lutut, chair squat, knee plank.",
              },
            ],
          },
        ],
      },
      4: {
        title: "Unit 4: Pengukuran Kebugaran dan Interpretasi Kondisi Tubuh",
        reflection:
          "Mengapa dua siswa yang mempunyai berat badan, tinggi badan, dan IMT yang sama belum tentu mempunyai kebugaran jasmani yang sama?",
        guide:
          "Jelaskan perbedaan antara indikator antropometri (IMT) dan pengukuran performa kebugaran (TKJI).",
        sample:
          "IMT hanya menggambarkan rasio berat terhadap kuadrat tinggi badan, sedangkan kebugaran diukur dari performa gerak nyata melalui tes TKJI.",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            learningFocus:
              "Memahami prosedur 5 butir TKJI usia 16–19 tahun, konversi tabel norma, pengukuran antropometri, dan perhitungan IMT.",
            objectivesList: [
              "Mengidentifikasi prosedur 5 butir TKJI dan menghitung Indeks Massa Tubuh (IMT).",
              "Menafsirkan hasil TKJI dan IMT/U secara tepat.",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Prosedur TKJI, Tabel Norma & Perhitungan IMT",
            sectionSummary:
              "Tata cara pengukuran 5 butir TKJI dan rumus Indeks Massa Tubuh.",
            value: "",
            children: [
              {
                ...createDefaultBlock("procedure"),
                procMode: "tkji_test",
                procCode: "1",
                title: "Prosedur 5 Butir Tes TKJI (Usia 16–19 Tahun)",
                procPurpose:
                  "Mengukur kecepatan (Lari 60m), kekuatan/ketahanan lengan (Gantung), ketahanan perut (Baring duduk), daya ledak (Loncat tegak), dan daya tahan (Lari 1.200m/1.000m).",
                procTools:
                  "Lintasan lari, stopwatch, palang tunggal, matras, papan skala loncat tegak.",
                procMistakes:
                  "Mencuri start, mengayun tubuh saat gantung, atau tidak mengurangi raihan tertinggi dengan raihan awal pada loncat tegak.",
              },
              {
                ...createDefaultBlock("formula"),
                overline: "RUMUS ANTROPOMETRI",
                title: "Rumus Indeks Massa Tubuh (IMT)",
                formulaMode: "fraction",
                formulaLeft: "IMT",
                formulaNumerator: "Berat Badan (kg)",
                formulaDenominator: "Tinggi Badan (m) × Tinggi Badan (m)",
                formulaNote:
                  "Ubah satuan tinggi badan dari cm ke meter (dibagi 100).",
                formulaCaseTitle: "Contoh: BB = 68 kg, TB = 170 cm (1,70 m)",
                formulaSteps: [
                  {
                    label: "Kuadrat Tinggi Badan",
                    expression: "1,70 m × 1,70 m = 2,89 m²",
                  },
                  { label: "Pembagian", expression: "68 / 2,89 = 23,52 kg/m²" },
                ],
                formulaResult: "IMT = 23,5 kg/m²",
                formulaCategoryBadge: "NORMAL",
              },
            ],
          },
        ],
      },
      5: {
        title: "Unit 5: Pola Makan Sehat dan Hidrasi untuk Aktivitas Fisik",
        reflection:
          "Seorang siswa rutin berolahraga, tetapi sering melewatkan waktu makan, kurang tidur, dan jarang membawa air minum. Mengapa kebiasaan tersebut perlu diperbaiki?",
        guide:
          "Hubungkan aktivitas fisik dengan kebutuhan energi, zat gizi (Isi Piringku), hidrasi, dan pemulihan.",
        sample:
          "Tubuh membutuhkan asupan gizi beragam, cairan memadai, dan tidur cukup untuk mendukung energi, pertumbuhan, serta pemulihan setelah berolahraga.",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            cpMain: "Memilih Hidup yang Menyehatkan",
            cpSupport: "Bergaya Hidup Aktif",
            learningFocus:
              "Memahami prinsip gizi seimbang, Isi Piringku, pengaturan makan sekitar olahraga, dan strategi hidrasi sehat.",
            objectivesList: [
              "Mengidentifikasi fungsi karbohidrat, protein, lemak, vitamin, mineral, dan air.",
              "Menginterpretasikan pedoman Isi Piringku dan mengevaluasi pilihan minuman olahraga.",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Zat Gizi, Isi Piringku & Pemilihan Minuman",
            sectionSummary:
              "Komposisi makan seimbang dan perbandingan Air Putih, Sports Drink, serta Energy Drink.",
            value: "",
            children: [
              {
                ...createDefaultBlock("topic_section"),
                headingCode: "1",
                title: "Pedoman Isi Piringku & Hidrasi Sehat",
                value:
                  "Isi Piringku membagi piring menjadi 1/3 makanan pokok, 1/3 sayuran, 1/6 lauk-pauk, dan 1/6 buah-buahan. Untuk kegiatan PJOK biasa, air putih adalah pilihan minuman utama.",
              },
            ],
          },
        ],
      },
      6: {
        title: "Unit 6: Strategi Peningkatan Kebugaran dan Refleksi",
        reflection:
          "Mengapa strategi peningkatan kebugaran yang disesuaikan dengan kemampuan awal dan ditingkatkan secara bertahap lebih tepat daripada langsung melakukan aktivitas sangat berat?",
        guide:
          "Hubungkan konsep individualisasi, FITT, progresi, dan pemulihan.",
        sample:
          "Strategi yang disesuaikan kemampuan awal dan ditingkatkan bertahap melalui prinsip FITT memungkinkan tubuh beradaptasi dengan aman dan berkelanjutan.",
        blocks: [
          {
            ...createDefaultBlock("cp_tp"),
            headingCode: "A",
            learningFocus:
              "Mengintegrasikan pemahaman kebugaran, hasil pengukuran, prinsip SMART, FITT, progresi, dan pemulihan.",
            objectivesList: [
              "Menjelaskan prinsip SMART dan FITT (Frequency, Intensity, Time, Type) dalam merancang strategi aktivitas fisik.",
              "Mengevaluasi keamanan dan kesesuaian strategi latihan berdasarkan kondisi awal.",
            ],
          },
          {
            id: generateId(),
            type: "section_container",
            headingCode: "B",
            title: "Perumusan Tujuan SMART & Simulasi Strategi FITT",
            sectionSummary:
              "Merancang frekuensi, intensitas, durasi, dan jenis latihan secara bertahap.",
            value: "",
            children: [
              createDefaultBlock("tempo_simulator"),
              createDefaultBlock("fitt_simulator"),
            ],
          },
        ],
      },
    };

    const chosen = presets[unitNumber];
    const fullBlocks: ContentBlock[] = [
      ...chosen.blocks,
      createDefaultBlock("case_study"),
      createDefaultBlock("learning_activity"),
      {
        ...createDefaultBlock("reflection"),
        headingCode: "I",
        reflectionPrompt: chosen.reflection,
        reflectionGuide: chosen.guide,
        reflectionSampleAnswer: chosen.sample,
      },
      {
        ...createDefaultBlock("quiz"),
        headingCode: "J",
        title: `Formatif Unit ${unitNumber}`,
      },
      {
        ...createDefaultBlock("list"),
        headingCode: "K",
        title: `Rangkuman Unit ${unitNumber}`,
      },
      {
        ...createDefaultBlock("glossary"),
        headingCode: "L",
        title: `Glosarium Unit ${unitNumber}`,
      },
    ];

    setUnitName(chosen.title);
    setTriggerQuestion(chosen.reflection);
    setContentBlocks(fullBlocks);

    const nextCollapsed: Record<string, boolean> = {};
    fullBlocks.forEach((b, idx) => {
      nextCollapsed[b.id] = idx > 1 && b.type !== "reflection";
    });
    setCollapsedBlocks(nextCollapsed);
    if (fullBlocks[0]) {
      setTimeout(() => scrollPreviewToBlock(fullBlocks[0].id, undefined, true), 90);
    }
    triggerDynamicIsland(
      `Materi Unit ${unitNumber} Dimuat`,
      "Blok A (Identitas CP/TP) siap disunting. Seluruh label & urutan bebas diatur.",
      "success"
    );
  };

  const ensureMandatoryReflectionBlock = (
    blocks: ContentBlock[],
    fallbackPrompt: string
  ): ContentBlock[] => {
    let copy = [...blocks];

    const existingCpTpIdx = copy.findIndex((b) => b.type === "cp_tp");
    if (existingCpTpIdx === -1) {
      copy.unshift({
        ...createDefaultBlock("cp_tp"),
        headingCode: "A",
      });
    } else if (existingCpTpIdx > 0) {
      const [cpTpBlock] = copy.splice(existingCpTpIdx, 1);
      copy.unshift({
        ...cpTpBlock,
        headingCode: cpTpBlock.headingCode || "A",
      });
    }

    const hasReflection = copy.some((b) => b.type === "reflection");
    if (hasReflection) {
      copy = copy.map((b) => {
        if (
          b.type === "reflection" &&
          !String(b.reflectionPrompt || b.value || "").trim() &&
          fallbackPrompt.trim()
        ) {
          return { ...b, reflectionPrompt: fallbackPrompt.trim() };
        }
        return b;
      });
    } else {
      const reflectionBlock: ContentBlock = {
        ...createDefaultBlock("reflection"),
        reflectionPrompt:
          fallbackPrompt.trim() ||
          "Tuliskan analisis dan refleksi pemahaman Anda setelah mempelajari unit ini:",
      };
      const evalIdx = copy.findIndex((b) =>
        ["quiz", "glossary"].includes(b.type)
      );
      if (evalIdx !== -1) copy.splice(evalIdx, 0, reflectionBlock);
      else copy.push(reflectionBlock);
    }

    return copy;
  };

  const updateSingleBlockTree = useCallback(
    (
      b: ContentBlock,
      targetId: string,
      patch: Partial<ContentBlock>
    ): ContentBlock => {
      if (b.id === targetId) {
        return { ...b, ...patch };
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

      let nextSegments = b.topicSegments;
      if (Array.isArray(b.topicSegments) && b.topicSegments.length > 0) {
        nextSegments = b.topicSegments.map((seg) => {
          let segChanged = false;
          let nextBlockData = seg.blockData;

          if (seg.blockData) {
            const updatedBD = updateSingleBlockTree(
              seg.blockData,
              targetId,
              patch
            );
            if (updatedBD !== seg.blockData) {
              nextBlockData = updatedBD;
              segChanged = true;
            }
          }

          let nextSubPoints = seg.subPoints;
          if (Array.isArray(seg.subPoints) && seg.subPoints.length > 0) {
            nextSubPoints = seg.subPoints.map((sp) => {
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
                segChanged = true;
                return { ...sp, attachedBlocks: nextAttached };
              }
              return sp;
            });
          }

          if (segChanged) {
            changed = true;
            return {
              ...seg,
              blockData: nextBlockData,
              subPoints: nextSubPoints,
            };
          }
          return seg;
        });
      }

      let nextDirectSubPoints = b.subPoints;
      if (Array.isArray(b.subPoints) && b.subPoints.length > 0) {
        nextDirectSubPoints = b.subPoints.map((sp) => {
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
        return {
          ...b,
          children: nextChildren,
          topicSegments: nextSegments,
          subPoints: nextDirectSubPoints,
        };
      }
      return b;
    },
    []
  );

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    setContentBlocks((prev) =>
      prev.map((b) => updateSingleBlockTree(b, id, patch))
    );
    scrollPreviewToBlock(id);
  };

  const getNormalizedTopicSegments = useCallback(
    (block: ContentBlock): TopicSegment[] => {
      if (
        Array.isArray(block.topicSegments) &&
        block.topicSegments.length > 0
      ) {
        return block.topicSegments;
      }

      const legacySegments: TopicSegment[] = [];

      if (block.value !== undefined && block.value !== "") {
        legacySegments.push({
          id: `${block.id}-seg-par`,
          type: "paragraph",
          text: block.value,
        });
      }

      if (Array.isArray(block.subPoints) && block.subPoints.length > 0) {
        legacySegments.push({
          id: `${block.id}-seg-sp`,
          type: "subpoints",
          subPointStyle: block.subPointStyle || "alpha",
          subPoints: block.subPoints,
        });
      }

      if (block.imageUrl && block.imageUrl.trim() !== "") {
        legacySegments.push({
          id: `${block.id}-seg-img`,
          type: "image",
          imageUrl: block.imageUrl,
          caption: block.caption || "",
        });
      }

      if (block.conclusionText && block.conclusionText.trim() !== "") {
        legacySegments.push({
          id: `${block.id}-seg-hl`,
          type: "highlight",
          highlightType: block.highlightType || "tips",
          highlightCustomLabel: block.highlightCustomLabel ?? "TIPS EDUFIT",
          conclusionText: block.conclusionText,
        });
      }

      if (legacySegments.length === 0) {
        legacySegments.push({
          id: `${block.id}-seg-init`,
          type: "paragraph",
          text: "",
        });
      }

      return legacySegments;
    },
    []
  );

  const updateTopicSegments = (
    block: ContentBlock,
    nextSegments: TopicSegment[],
    targetFocusId?: string
  ) => {
    const firstPar = nextSegments.find((s) => s.type === "paragraph");
    const firstSp = nextSegments.find((s) => s.type === "subpoints");
    const firstImg = nextSegments.find((s) => s.type === "image");
    const firstHl = nextSegments.find((s) => s.type === "highlight");

    setContentBlocks((prev) =>
      prev.map((b) =>
        updateSingleBlockTree(b, block.id, {
          topicSegments: nextSegments,
          value: firstPar?.text ?? "",
          subPointStyle:
            firstSp?.subPointStyle ?? block.subPointStyle ?? "alpha",
          subPoints: firstSp?.subPoints ?? [],
          imageUrl: firstImg?.imageUrl ?? "",
          caption: firstImg?.caption ?? "",
          highlightType:
            firstHl?.highlightType ?? block.highlightType ?? "tips",
          highlightCustomLabel:
            firstHl?.highlightCustomLabel ?? block.highlightCustomLabel ?? "",
          conclusionText: firstHl?.conclusionText ?? "",
        })
      )
    );

    scrollPreviewToBlock(targetFocusId || block.id, block.id);
  };

  const handleTopicSegmentImageUpload = async (
    block: ContentBlock,
    segmentId: string,
    file?: File
  ) => {
    if (!file) return;
    setUploadingBlockId(`${block.id}_${segmentId}`);
    const url = await uploadFileToSupabase(file);
    if (url) {
      const currentSegs = getNormalizedTopicSegments(block);
      const updated = currentSegs.map((s) =>
        s.id === segmentId ? { ...s, imageUrl: url } : s
      );
      updateTopicSegments(block, updated, segmentId);
    }
    setUploadingBlockId(null);
  };

  const addChildToContainer = (
    containerId: string,
    childType: BlockType,
    insertAtIdx?: number
  ) => {
    const newChild = createDefaultBlock(childType);
    setContentBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== containerId) return b;
        const currentChildren = [...(b.children || [])];
        if (
          typeof insertAtIdx === "number" &&
          insertAtIdx >= 0 &&
          insertAtIdx <= currentChildren.length
        ) {
          currentChildren.splice(insertAtIdx, 0, newChild);
        } else {
          currentChildren.push(newChild);
        }
        return { ...b, children: currentChildren };
      })
    );
    setInsertChildMenuTarget(null);
    setTimeout(() => scrollPreviewToBlock(newChild.id), 80);
    triggerDynamicIsland(
      "Bagian Ditambahkan ke Dalam Bab",
      `${getBlockTypeMeta(childType).label} berhasil disisipkan.`,
      "info"
    );
  };

  const moveChildInContainer = (
    containerId: string,
    childIdx: number,
    direction: "up" | "down"
  ) => {
    setContentBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== containerId || !Array.isArray(b.children)) return b;
        const targetIdx = direction === "up" ? childIdx - 1 : childIdx + 1;
        if (targetIdx < 0 || targetIdx >= b.children.length) return b;
        const copy = [...b.children];
        const temp = copy[childIdx];
        copy[childIdx] = copy[targetIdx];
        copy[targetIdx] = temp;
        return { ...b, children: copy };
      })
    );
  };

  const duplicateChildInContainer = (containerId: string, childIdx: number) => {
    let duplicatedId = "";
    setContentBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== containerId || !Array.isArray(b.children)) return b;
        const cloned: ContentBlock = JSON.parse(
          JSON.stringify(b.children[childIdx])
        );
        cloned.id = generateId();
        if (Array.isArray(cloned.subPoints)) {
          cloned.subPoints = cloned.subPoints.map((sp) => ({
            ...sp,
            id: generateId(),
          }));
        }
        duplicatedId = cloned.id;
        const copy = [...b.children];
        copy.splice(childIdx + 1, 0, cloned);
        return { ...b, children: copy };
      })
    );
    if (duplicatedId) setTimeout(() => scrollPreviewToBlock(duplicatedId), 80);
  };

  const removeChildFromContainer = (containerId: string, childId: string) => {
    setContentBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== containerId || !Array.isArray(b.children)) return b;
        return { ...b, children: b.children.filter((c) => c.id !== childId) };
      })
    );
  };

  const applyBlockQuickPreset = (blockId: string, presetKey: string) => {
    if (presetKey === "table_tkji_norma") {
      updateBlock(blockId, {
        tableTitle: "Tabel Nilai Norma TKJI (Usia 16–19 Tahun)",
        tableDescription:
          "Konversikan setiap hasil data mentah ke dalam nilai 1–5 sesuai kelompok Putra atau Putri.",
        hasCategoryFilter: true,
        tableVariants: [
          {
            id: generateId(),
            label: "Putra",
            headers: [
              "Nilai",
              "Lari 60 m",
              "Gantung Angkat",
              "Baring Duduk",
              "Loncat Tegak",
              "Lari 1.200 m",
            ],
            rows: [
              ["5", "≤ 7,2 dtk", "≥ 19 kali", "≥ 41 kali", "≥ 73 cm", "≤ 3:14 mnt"],
              ["4", "7,3–8,3 dtk", "14–18 kali", "30–40 kali", "60–72 cm", "3:15–4:25 mnt"],
              ["3", "8,4–9,6 dtk", "9–13 kali", "21–29 kali", "50–59 cm", "4:26–5:12 mnt"],
              ["2", "9,7–11,0 dtk", "5–8 kali", "10–20 kali", "39–49 cm", "5:13–6:33 mnt"],
              ["1", "≥ 11,1 dtk", "0–4 kali", "0–9 kali", "≤ 38 cm", "≥ 6:34 mnt"],
            ],
            summaryText: "Rentang Nilai 1–5 per Butir Tes",
            summaryBadge: "NORMA PUTRA",
          },
          {
            id: generateId(),
            label: "Putri",
            headers: [
              "Nilai",
              "Lari 60 m",
              "Gantung Siku",
              "Baring Duduk",
              "Loncat Tegak",
              "Lari 1.000 m",
            ],
            rows: [
              ["5", "≤ 8,4 dtk", "≥ 40 dtk", "≥ 29 kali", "≥ 50 cm", "≤ 3:52 mnt"],
              ["4", "8,5–9,8 dtk", "20–39 dtk", "20–28 kali", "39–49 cm", "3:53–4:56 mnt"],
              ["3", "9,9–11,4 dtk", "8–19 dtk", "10–19 kali", "31–38 cm", "4:57–5:58 mnt"],
              ["2", "11,5–13,4 dtk", "2–7 dtk", "3–9 kali", "23–30 cm", "5:59–7:23 mnt"],
              ["1", "≥ 13,5 dtk", "0–1 dtk", "0–2 kali", "≤ 22 cm", "≥ 7:24 mnt"],
            ],
            summaryText: "Rentang Nilai 1–5 per Butir Tes",
            summaryBadge: "NORMA PUTRI",
          },
        ],
      });
    } else if (presetKey === "table_klasifikasi_tkji") {
      updateBlock(blockId, {
        tableTitle: "Tabel Klasifikasi Jumlah Nilai TKJI",
        hasCategoryFilter: false,
        tableVariants: [
          {
            id: generateId(),
            label: "Klasifikasi",
            headers: ["Jumlah Nilai", "Kategori Kebugaran", "Singkatan"],
            rows: [
              ["22–25", "Baik Sekali", "BS"],
              ["18–21", "Baik", "B"],
              ["14–17", "Sedang", "S"],
              ["10–13", "Kurang", "K"],
              ["5–9", "Kurang Sekali", "KS"],
            ],
            summaryText: "Berlaku untuk total 5 butir tes TKJI",
            summaryBadge: "SKALA 5–25",
          },
        ],
      });
    } else if (presetKey === "formula_imt") {
      updateBlock(blockId, {
        overline: "RUMUS ANTROPOMETRI",
        title: "Simulasi Menghitung Indeks Massa Tubuh (IMT)",
        formulaMode: "fraction",
        formulaLeft: "IMT",
        formulaNumerator: "Berat Badan (kg)",
        formulaDenominator: "Tinggi Badan (m) × Tinggi Badan (m)",
        formulaNote:
          "Satuan Tinggi Badan diubah dari cm ke meter (dibagi 100).",
        formulaCaseTitle: "Contoh Kasus: BB = 68 kg dan TB = 170 cm",
        formulaSteps: [
          { label: "1. Ubah TB ke Meter", expression: "170 cm / 100 = 1,70 m" },
          {
            label: "2. Kalikan Tinggi (m²)",
            expression: "1,70 m × 1,70 m = 2,89 m²",
          },
          {
            label: "3. Bagi BB dengan TB²",
            expression: "68 kg / 2,89 = 23,52 kg/m²",
          },
        ],
        formulaResult: "IMT = 23,52 (Dibulatkan 23,5)",
        formulaCategoryBadge: "KATEGORI: NORMAL",
      });
    } else if (presetKey === "formula_loncat") {
      updateBlock(blockId, {
        overline: "RUMUS LONCAT TEGAK",
        title: "Perhitungan Hasil Loncat Tegak (Vertical Jump)",
        formulaMode: "linear",
        formulaLinearExpr: "Tinggi Loncatan = Raihan Tertinggi − Raihan Awal",
        formulaNote:
          "Kurangi raihan tertinggi dengan tinggi raihan awal saat berdiri.",
        formulaCaseTitle: "Contoh Pengukuran Siswa:",
        formulaSteps: [
          { label: "Raihan Awal", expression: "210 cm" },
          { label: "Raihan Loncatan", expression: "255 cm" },
          { label: "Selisih Raihan", expression: "255 cm − 210 cm = 45 cm" },
        ],
        formulaResult: "Hasil Loncat Tegak = 45 cm",
        formulaCategoryBadge: "SAH",
      });
    } else if (presetKey === "formula_clear") {
      updateBlock(blockId, {
        overline: "",
        title: "",
        formulaLeft: "",
        formulaNumerator: "",
        formulaDenominator: "",
        formulaLinearExpr: "",
        formulaNote: "",
        formulaCaseTitle: "",
        formulaSteps: [],
        formulaResult: "",
        formulaCategoryBadge: "",
      });
    }
  };

  const parseMaterialToBlocks = (mat: any): ContentBlock[] => {
    let rawParsed: ContentBlock[] | null = null;
    if (mat?.content_blocks) {
      if (Array.isArray(mat.content_blocks) && mat.content_blocks.length > 0) {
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
      const htmlString = mat?.content_text || "";
      const fromMarker = decodeBlocksFromMarker(htmlString);
      if (fromMarker && fromMarker.length > 0) {
        rawParsed = fromMarker;
      } else {
        return [createDefaultBlock("cp_tp"), createDefaultBlock("reflection")];
      }
    }

    const migrated = autoMigrateFlatToHierarchy(rawParsed);

    return migrated.map((blk) => {
      if (blk.type === "section_container" && Array.isArray(blk.children)) {
        return {
          ...blk,
          children: blk.children.map((child) => {
            if (child.type === "figure") {
              return {
                ...child,
                type: "topic_section",
                headingCode: child.headingCode ?? "",
                title: child.title ?? "",
                value: "",
                imageUrl: child.imageUrl ?? "",
                caption: child.caption ?? "",
              };
            }
            if (child.type === "paragraph") {
              return {
                ...child,
                type: "topic_section",
                headingCode: child.headingCode ?? "",
                title: child.title ?? "",
                value: child.value ?? "",
              };
            }
            return child;
          }),
        };
      }
      return blk;
    });
  };

  const compileSingleBlockToHTML = (b: ContentBlock): string => {
    let html = "";
    const val = b.value || "";
    if (b.type === "cp_tp") {
      html += `<p><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title || ""
      }</strong></p>`;
      if (b.cpMain)
        html += `<p><strong>${
          b.cpMainLabel || "Elemen CP Utama"
        }:</strong> ${b.cpMain}</p>`;
      if (b.learningFocus)
        html += `<p><strong>${
          b.learningFocusLabel || "Fokus Pembelajaran"
        }:</strong> ${b.learningFocus}</p>`;
      const objs = (b.objectivesList || [])
        .filter((o) => String(o || "").trim() !== "")
        .map((o) => `<li>${o}</li>`)
        .join("");
      if (objs) html += `<ol>${objs}</ol>`;
    } else if (b.type === "section_container") {
      html += `<section data-section-code="${b.headingCode || ""}">`;
      if (b.title?.trim())
        html += `<h2><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
          b.title
        }</strong></h2>`;
      (b.children || []).forEach((child) => {
        html += compileSingleBlockToHTML(child);
      });
      html += `</section>`;
    } else if (b.type === "topic_section") {
      if (b.title?.trim())
        html += `<p><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
          b.title
        }</strong></p>`;
      if (val.trim()) html += `<p>${val.replace(/\n/g, "<br/>")}</p>`;
      if (b.conclusionText?.trim())
        html += `<blockquote>${b.conclusionText}</blockquote>`;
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
      if (copy.type === "section_container" && Array.isArray(copy.children)) {
        copy.children = copy.children.map(sanitizeImageInBlock);
      }
      return copy;
    };
    return html + encodeBlocksToMarker(blocks.map(sanitizeImageInBlock));
  };

  const openAddForm = () => {
    setEditingId(null);
    setOriginalUnitName("");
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
      sectionSummary: "Ringkasan singkat mengenai bab pembahasan ini",
    };
    const reflBlock: ContentBlock = {
      ...createDefaultBlock("reflection"),
      headingCode: "I",
    };

    const initialBlocks: ContentBlock[] = [cpBlock, babBlock, reflBlock];
    setContentBlocks(initialBlocks);

    setCollapsedBlocks({
      [cpBlock.id]: false,
      [babBlock.id]: true,
      [reflBlock.id]: true,
    });

    setActivePickerGroup("identitas_dan_bab");
    setInsertMenuAtIndex(null);
    setInsertChildMenuTarget(null);
    setOpenSegmentPickerKey(null);
    setPreviewStage("detail");
    setPreviewSectionFilter("all");
    setViewMode("form");
    setTimeout(() => scrollPreviewToBlock(cpBlock.id, undefined, true), 100);
    triggerDynamicIsland(
      "Blok A (Identitas CP/TP) Siap Diisi",
      "Tampilan awal difokuskan pada Blok A: Identitas & Tujuan Pembelajaran.",
      "info"
    );
  };

  const openEditForm = (mat: any) => {
    setEditingId(mat.id);
    setOriginalUnitName(mat.unit_name || "");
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

    const nextCollapsed: Record<string, boolean> = {};
    parsed.forEach((b, i) => {
      nextCollapsed[b.id] = i !== 0;
    });
    setCollapsedBlocks(nextCollapsed);

    setActivePickerGroup("identitas_dan_bab");
    setInsertMenuAtIndex(null);
    setInsertChildMenuTarget(null);
    setOpenSegmentPickerKey(null);
    setPreviewStage("detail");
    setPreviewSectionFilter("all");
    setViewMode("form");
    if (parsed[0]) {
      setTimeout(() => scrollPreviewToBlock(parsed[0].id, undefined, true), 100);
    }
  };

  const uploadFileToSupabase = async (file: File): Promise<string | null> => {
    const toastId = toast.loading("Mengunggah gambar...");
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
        toast.success("Gambar diterapkan!", { id: toastId });
        return compressedDataUrl;
      }
      const { data } = supabase.storage
        .from("edufit_media")
        .getPublicUrl(filePath);
      toast.success("Gambar berhasil diunggah!", { id: toastId });
      return data.publicUrl;
    } catch {
      const compressedDataUrl = await compressImageToDataUrl(file);
      toast.success("Gambar dipasang!", { id: toastId });
      return compressedDataUrl;
    }
  };

  const handleHeroImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHero(true);
    const url = await uploadFileToSupabase(file);
    if (url) setImageUrl(url);
    setIsUploadingHero(false);
    e.target.value = "";
  };

  const handleBlockFigureUpload = async (blockId: string, file?: File) => {
    if (!file) return;
    setUploadingBlockId(blockId);
    const url = await uploadFileToSupabase(file);
    if (url) updateBlock(blockId, { imageUrl: url });
    setUploadingBlockId(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!unitName.trim()) return toast.error("Judul Unit Materi wajib diisi.");
    if (!imageUrl.trim()) return toast.error("Gambar Sampul Unit wajib diisi!");
    const reflectionBlock = contentBlocks.find((b) => b.type === "reflection");
    const effectiveReflectionQuestion = (
      reflectionBlock?.reflectionPrompt ||
      triggerQuestion ||
      ""
    ).trim();
    if (!effectiveReflectionQuestion)
      return toast.error("Pertanyaan Refleksi Siswa wajib diisi.");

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

      toast.success("Modul materi pembelajaran berhasil disimpan!");
      await fetchMaterials();
      setViewMode("list");
    } catch (err: any) {
      toast.error("Gagal menyimpan materi: " + (err?.message || ""));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string, name: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    toast("Hapus Materi", {
      description: `Yakin hapus materi "${name}"?`,
      action: {
        label: "Hapus",
        onClick: async () => {
          await supabase.from("master_materials").delete().eq("id", id);
          fetchMaterials();
        },
      },
      cancel: { label: "Batal" },
    });
  };

  const addBlock = (type: BlockType, insertAtIndex?: number) => {
    const newBlock = createDefaultBlock(type);
    setContentBlocks((prev) => {
      const targetIdx =
        typeof insertAtIndex === "number" &&
        insertAtIndex >= 0 &&
        insertAtIndex <= prev.length
          ? insertAtIndex
          : prev.length;
      if (type === "cp_tp") {
        newBlock.headingCode = "A";
      } else {
        newBlock.headingCode = String.fromCharCode(65 + targetIdx);
      }
      if (
        typeof insertAtIndex === "number" &&
        insertAtIndex >= 0 &&
        insertAtIndex <= prev.length
      ) {
        const copy = [...prev];
        copy.splice(insertAtIndex, 0, newBlock);
        return copy;
      }
      return [...prev, newBlock];
    });
    setCollapsedBlocks((prev) => ({ ...prev, [newBlock.id]: false }));
    setInsertMenuAtIndex(null);
    setTimeout(() => scrollPreviewToBlock(newBlock.id), 90);
  };

  const moveBlock = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= contentBlocks.length) return;
    const copy = [...contentBlocks];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setContentBlocks(copy);
    setTimeout(() => scrollPreviewToBlock(copy[targetIdx].id), 80);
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
  };

  const removeBlock = (id: string) => {
    if (contentBlocks.length === 1)
      return toast.error("Minimal harus memiliki 1 blok materi.");
    setContentBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const toggleCollapseAllBlocks = (collapse: boolean) => {
    const map: Record<string, boolean> = {};
    contentBlocks.forEach((b) => {
      map[b.id] = collapse;
    });
    setCollapsedBlocks(map);
  };

  const totalBlocksActiveGrade = useMemo(
    () =>
      materials.reduce(
        (acc, m) => acc + countTotalBlocksRecursive(parseMaterialToBlocks(m)),
        0
      ),
    [materials]
  );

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
      if (!uName) return;
      if (!map[uName]) map[uName] = { total: 0, graded: 0 };
      map[uName].total += 1;
      if (r.score !== null || (r.grade && String(r.grade).trim() !== ""))
        map[uName].graded += 1;
    });
    return map;
  }, [allReflections]);

  const gradeCountBreakdown = useMemo(() => {
    const g10 = allMaterials.filter((m) => Number(m.grade_level) === 10).length;
    const g11 = allMaterials.filter((m) => Number(m.grade_level) === 11).length;
    const g12 = allMaterials.filter((m) => Number(m.grade_level) === 12).length;
    return { g10, g11, g12, total: Math.max(1, g10 + g11 + g12) };
  }, [allMaterials]);

  const estimatedReadMinutes = useMemo(() => {
    const extractTextRecursive = (b: ContentBlock): string => {
      const subPtsText = Array.isArray(b.subPoints)
        ? b.subPoints.map((sp) => `${sp.title} ${sp.text}`).join(" ")
        : "";
      const selfText = `${b.title || ""} ${b.value || ""} ${subPtsText} ${(
        b.items || []
      ).join(" ")} ${(b.objectivesList || []).join(" ")}`;
      const childText = Array.isArray(b.children)
        ? b.children.map(extractTextRecursive).join(" ")
        : "";
      return `${selfText} ${childText}`;
    };
    const words = contentBlocks
      .map(extractTextRecursive)
      .join(" ")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    return Math.max(2, Math.ceil(words / 130));
  }, [contentBlocks]);

  const filteredPreviewBlocks = useMemo(() => {
    if (previewSectionFilter === "all") return contentBlocks;
    if (previewSectionFilter === "materi") {
      return contentBlocks.filter((b) =>
        [
          "cp_tp",
          "section_container",
          "topic_section",
          "heading",
          "paragraph",
          "list",
          "collapsible",
          "callout",
          "glossary",
        ].includes(b.type)
      );
    }
    if (previewSectionFilter === "media") {
      return contentBlocks.filter(
        (b) =>
          ["figure", "procedure", "table", "video"].includes(b.type) ||
          (b.type === "section_container" &&
            (b.children || []).some((c) =>
              [
                "figure",
                "procedure",
                "table",
                "video",
                "topic_section",
              ].includes(c.type)
            ))
      );
    }
    return contentBlocks.filter(
      (b) =>
        [
          "formula",
          "case_study",
          "learning_activity",
          "fitt_simulator",
          "tempo_simulator",
          "reflection",
          "quiz",
        ].includes(b.type) ||
        (b.type === "section_container" &&
          (b.children || []).some((c) =>
            ["formula", "fitt_simulator", "tempo_simulator"].includes(c.type)
          ))
    );
  }, [contentBlocks, previewSectionFilter]);

  const handleExportMateriCSV = () => {
    const rows = [
      [
        "Jenjang Kelas",
        "Judul Unit Materi",
        "Gambar Sampul",
        "Jumlah Bagian Materi",
        "Pertanyaan Pemantik",
      ],
      ...allMaterials.map((m) => [
        `Kelas ${m.grade_level}`,
        `"${String(m.unit_name || "").replace(/"/g, '""')}"`,
        m.image_url ? "Lengkap" : "Kosong",
        countTotalBlocksRecursive(parseMaterialToBlocks(m)),
        `"${String(m.trigger_question || "").replace(/"/g, '""')}"`,
      ]),
    ];
    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "Kurikulum_Materi_EduFit.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!mounted) return null;

  const isCompact320 = previewViewport === 320;
  const isTablet768 = previewViewport === 768;

  const renderDynamicIsland = () => (
    <AnimatePresence>
      {islandAlert && (
        <div className="fixed top-5 left-0 right-0 z-[120] flex justify-center pointer-events-none px-4">
          <motion.div
            key={islandAlert.id}
            initial={{ opacity: 0, scale: 0.86, y: -18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -12 }}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[28px] dynamic-island-shell ${
              islandAlert.type === "success"
                ? "dynamic-island-success"
                : islandAlert.type === "error"
                ? "dynamic-island-error"
                : "dynamic-island-info"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                islandAlert.type === "success"
                  ? "dynamic-island-icon-success"
                  : islandAlert.type === "error"
                  ? "dynamic-island-icon-error"
                  : "dynamic-island-icon-info"
              }`}
            >
              {islandAlert.type === "success" ? (
                <CheckCircle2 size={16} />
              ) : islandAlert.type === "error" ? (
                <AlertCircle size={16} />
              ) : (
                <Bell size={16} />
              )}
            </div>
            <div className="min-w-0 pr-2">
              <p className="text-xs font-bold text-white leading-tight truncate">
                {islandAlert.message}
              </p>
              {islandAlert.subtitle && (
                <p className="text-[11px] font-medium text-white/70 truncate mt-0.5">
                  {islandAlert.subtitle}
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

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
      <div className="rounded-[22px] overflow-hidden border border-black/10 bg-[#141414] shadow-md">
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
              className="relative w-full h-44 bg-[#141414] overflow-hidden cursor-pointer group"
            >
              <img
                src={thumbUrl}
                alt={labelTitle || "Video"}
                className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-4">
                <div className="flex justify-between items-center">
                  <span className="px-2.5 py-1 rounded-full text-[9px] font-bold font-mono uppercase tracking-wider bg-white/15 backdrop-blur-md text-white">
                    VIDEO DEMONSTRASI
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    {labelTitle && (
                      <p className="text-sm font-extrabold text-white truncate">
                        {labelTitle}
                      </p>
                    )}
                    {subText && (
                      <p className="text-[11px] text-white/75 truncate mt-0.5">
                        {subText}
                      </p>
                    )}
                  </div>
                  <div className="w-10 h-10 rounded-full sandow-orange-badge flex items-center justify-center shrink-0">
                    <Play size={16} fill="currentColor" />
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="p-3.5 flex items-center justify-between gap-2 bg-white text-[#141414]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full sandow-orange-badge flex items-center justify-center shrink-0">
                <Video size={15} />
              </div>
              <div className="min-w-0">
                {labelTitle && (
                  <p className="text-xs font-bold truncate">{labelTitle}</p>
                )}
                <p className="text-[10px] font-mono text-zinc-500 truncate">
                  {rawUrl}
                </p>
              </div>
            </div>
            <a
              href={rawUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-full bg-zinc-100 text-[#141414] hover:opacity-80 shrink-0"
            >
              <ExternalLink size={13} />
            </a>
          </div>
        )}
      </div>
    );
  };

  // RENDER TIAP BLOK DI LAYAR HP SISWA (POIN 1-4 CP/TP SEJAJAR 100% & TIDAK ADA GARIS YANG BOCOR KELUAR LAYAR)
  const renderPreviewBlockNode = (
    b: ContentBlock,
    idx: number,
    isInsideContainer = false
  ) => {
    const isActivelyFocused = activeFocusedBlockId === b.id;
    const focusRingClass = isActivelyFocused
      ? "shadow-[0_0_0_2px_#ff6422] rounded-[24px] transition-all duration-300"
      : "";

    return (
      <div
        key={b.id}
        id={`preview-node-${b.id}`}
        className={`${
          !isInsideContainer && idx > 0 ? "mt-3" : ""
        } ${focusRingClass}`}
      >
        {/* WADAH BAB UTAMA (SECTION CONTAINER) */}
        {b.type === "section_container" && (
          <div className="rounded-[24px] overflow-hidden border border-black/[0.08] bg-white shadow-sm">
            {(b.headingCode?.trim() ||
              b.title?.trim() ||
              b.sectionSummary?.trim()) && (
              <div className="p-4 bg-[#141414] text-white flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  {b.headingCode && b.headingCode.trim() !== "" && (
                    <span className="px-2.5 py-1 rounded-full bg-[#ff6422] text-white font-mono text-xs font-extrabold shrink-0">
                      {b.headingCode}
                    </span>
                  )}
                  <div className="min-w-0">
                    {b.title && (
                      <h3 className="font-extrabold text-sm text-white leading-snug">
                        {b.title}
                      </h3>
                    )}
                    {b.sectionSummary && (
                      <p className="text-[11px] text-zinc-400 leading-relaxed mt-1">
                        {b.sectionSummary}
                      </p>
                    )}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-white/10 text-white/90 shrink-0">
                  {(b.children || []).length}
                </span>
              </div>
            )}
            <div className="p-3.5 space-y-3.5 bg-[#f7f6f2]/60">
              {(b.children || []).map((child, cIdx) =>
                renderPreviewBlockNode(child, cIdx, true)
              )}
            </div>
          </div>
        )}

        {/* BLOK A: IDENTITAS & TUJUAN PEMBELAJARAN (POIN 1, 2, 3, DAN 4 SEJAJAR DI DALAM KOTAK YANG SAMA) */}
        {b.type === "cp_tp" && (
          <div className="p-4 space-y-3 materi-block-cptp">
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center gap-2.5">
                {b.headingCode && b.headingCode.trim() !== "" && (
                  <span className="w-7 h-7 rounded-full sandow-orange-badge text-xs font-extrabold font-mono flex items-center justify-center shrink-0">
                    {b.headingCode}
                  </span>
                )}
                {b.title && (
                  <h3 className="font-extrabold text-sm text-[#141414]">
                    {b.title}
                  </h3>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              {b.cpMain && b.cpMain.trim() !== "" && (
                <div className="p-3 rounded-2xl bg-[#f7f6f2] border border-black/[0.05]">
                  {b.cpMainLabel !== "" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff6422] block">
                      {b.cpMainLabel ?? "1. ELEMEN CP UTAMA"}
                    </span>
                  )}
                  <p className="font-bold text-[#141414] mt-1">{b.cpMain}</p>
                </div>
              )}

              {b.cpSupport && b.cpSupport.trim() !== "" && (
                <div className="p-3 rounded-2xl bg-[#f7f6f2] border border-black/[0.05]">
                  {b.cpSupportLabel !== "" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb] block">
                      {b.cpSupportLabel ?? "2. ELEMEN PENDUKUNG"}
                    </span>
                  )}
                  <p className="font-semibold text-[#141414] mt-1">
                    {b.cpSupport}
                  </p>
                </div>
              )}

              {b.learningFocus && b.learningFocus.trim() !== "" && (
                <div className="p-3 rounded-2xl bg-[#f7f6f2] border border-black/[0.05]">
                  {b.learningFocusLabel !== "" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                      {b.learningFocusLabel ?? "3. FOKUS PEMBELAJARAN"}
                    </span>
                  )}
                  <p className="text-zinc-700 leading-relaxed mt-1">
                    {b.learningFocus}
                  </p>
                </div>
              )}

              {/* POIN 4 DIBUNGKUS KOTAK p-3 rounded-2xl bg-[#f7f6f2] AGAR SEJAJAR PRESISI DENGAN POIN 1, 2, & 3 */}
              {(b.objectivesList || []).some((o) => String(o || "").trim()) && (
                <div className="p-3 rounded-2xl bg-[#f7f6f2] border border-black/[0.05] space-y-2">
                  {b.objectivesHeader !== "" && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#059669] block leading-snug">
                      {b.objectivesHeader ??
                        "4. TUJUAN PEMBELAJARAN — PESERTA DIDIK DIHARAPKAN MAMPU:"}
                    </span>
                  )}
                  <div className="space-y-1.5 pt-0.5">
                    {(b.objectivesList || [])
                      .filter((o) => String(o || "").trim() !== "")
                      .map((obj, oIdx) => (
                        <div
                          key={oIdx}
                          className="p-2.5 rounded-xl bg-white border border-black/[0.04] flex items-start gap-2.5 text-xs text-[#141414]"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#141414] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {String.fromCharCode(97 + (oIdx % 26))}
                          </span>
                          <span className="leading-relaxed font-medium">
                            {obj}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {b.operationalNote && b.operationalNote.trim() !== "" && (
              <p className="text-[11px] italic text-zinc-500 pt-2 border-t border-black/[0.06]">
                {b.operationalNote}
              </p>
            )}
          </div>
        )}

        {/* SUB-TOPIK MATERI (MENAMPUNG SEMUA JENIS BLOK & TABEL DI DALAM SUB-POIN SECARA MENYATU + AUTO-SCROLL) */}
        {b.type === "topic_section" &&
          (() => {
            const segments = getNormalizedTopicSegments(b);
            return (
              <div className="rounded-[22px] p-4 space-y-3.5 bg-white border border-black/[0.07] shadow-xs">
                {(b.headingCode?.trim() || b.title?.trim()) && (
                  <div className="flex items-start gap-2.5">
                    {b.headingCode && b.headingCode.trim() !== "" && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#141414] text-white font-mono text-[11px] font-extrabold shrink-0 mt-0.5">
                        {b.headingCode}
                      </span>
                    )}
                    {b.title && (
                      <h4 className="font-extrabold text-sm text-[#141414] leading-snug">
                        {b.title}
                      </h4>
                    )}
                  </div>
                )}

                {segments.map((seg, segIdx) => {
                  const isSegFocused =
                    activeFocusedBlockId === seg.id ||
                    (seg.blockData &&
                      activeFocusedBlockId === seg.blockData.id);
                  const segFocusClass = isSegFocused
                    ? "shadow-[0_0_0_2px_#ff6422] rounded-2xl transition-all duration-300"
                    : "";

                  return (
                    <div
                      key={seg.id || segIdx}
                      id={`preview-node-${seg.id}`}
                      className={segFocusClass}
                    >
                      {seg.type === "paragraph" &&
                        (seg.text?.trim() || isSegFocused) && (
                          <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line text-zinc-700">
                            {seg.text && seg.text.trim() !== ""
                              ? seg.text
                              : "Mengetik paragraf..."}
                          </p>
                        )}

                      {seg.type === "subpoints" &&
                        Array.isArray(seg.subPoints) &&
                        seg.subPoints.length > 0 && (
                          <div className="space-y-2.5 pt-0.5">
                            {seg.subPoints.map((sp, spIdx) => {
                              const badgeCode =
                                sp.code !== undefined ? sp.code.trim() : "";
                              const isSpFocused =
                                activeFocusedBlockId === sp.id;
                              return (
                                <div
                                  key={sp.id || spIdx}
                                  id={`preview-node-${sp.id}`}
                                  className={`p-3 rounded-2xl bg-[#f7f6f2] border border-black/[0.05] space-y-2.5 transition-all ${
                                    isSpFocused
                                      ? "shadow-[0_0_0_2px_#ff6422] bg-[#fff6f1]"
                                      : ""
                                  }`}
                                >
                                  <div className="flex items-start gap-2.5">
                                    {badgeCode !== "" && (
                                      <span className="px-2 py-0.5 rounded-full bg-[#ff6422] text-white font-mono text-[10px] font-extrabold shrink-0 mt-0.5">
                                        {badgeCode}
                                      </span>
                                    )}
                                    <div className="min-w-0 flex-1 text-xs">
                                      {sp.title && (
                                        <span className="font-extrabold text-[#141414] block">
                                          {sp.title}
                                        </span>
                                      )}
                                      {sp.text && (
                                        <p className="text-zinc-700 leading-relaxed mt-0.5 whitespace-pre-line">
                                          {sp.text}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {Array.isArray(sp.steps) &&
                                    sp.steps.some(
                                      (st) => String(st || "").trim() !== ""
                                    ) && (
                                      <div className="pl-3 border-l-2 border-[#ff6422]/40 space-y-1 mt-1.5">
                                        {sp.steps
                                          .filter(
                                            (st) =>
                                              String(st || "").trim() !== ""
                                          )
                                          .map((stText, stIdx) => (
                                            <div
                                              key={stIdx}
                                              className="text-[11px] text-zinc-700 flex items-start gap-1.5"
                                            >
                                              <span className="font-mono font-bold text-[#ff6422]">
                                                {stIdx + 1})
                                              </span>
                                              <span className="leading-relaxed">
                                                {stText}
                                              </span>
                                            </div>
                                          ))}
                                      </div>
                                    )}

                                  {sp.imageUrl && sp.imageUrl.trim() !== "" && (
                                    <div
                                      onClick={() =>
                                        setZoomedImageUrl(sp.imageUrl || null)
                                      }
                                      className="relative cursor-zoom-in rounded-xl overflow-hidden bg-white p-1 border border-black/[0.06]"
                                    >
                                      <img
                                        src={sp.imageUrl}
                                        alt={sp.title || "Ilustrasi"}
                                        className="w-full max-h-52 object-contain rounded-lg mx-auto"
                                      />
                                    </div>
                                  )}

                                  {sp.note && sp.note.trim() !== "" && (
                                    <div className="px-2.5 py-1.5 rounded-xl bg-[#fff6f1] border border-[#ffd8c4] text-[11px] text-[#c2410c] font-medium">
                                      {sp.note}
                                    </div>
                                  )}

                                  {Array.isArray(sp.attachedBlocks) &&
                                    sp.attachedBlocks.length > 0 && (
                                      <div className="pt-1 space-y-2.5">
                                        {sp.attachedBlocks.map(
                                          (attBlk, attIdx) =>
                                            renderPreviewBlockNode(
                                              attBlk,
                                              attIdx,
                                              true
                                            )
                                        )}
                                      </div>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {seg.type === "image" &&
                        (seg.imageUrl?.trim() ? (
                          <div className="space-y-1.5">
                            <div
                              onClick={() =>
                                setZoomedImageUrl(seg.imageUrl || null)
                              }
                              className="relative cursor-zoom-in rounded-2xl overflow-hidden bg-[#f7f6f2] border border-black/[0.07] p-1.5"
                            >
                              <img
                                src={seg.imageUrl}
                                alt={b.title || "Infografis"}
                                className="w-full max-h-64 object-contain rounded-xl mx-auto"
                              />
                              <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#141414]/80 text-white text-[10px] font-bold flex items-center gap-1">
                                <Maximize2 size={10} /> Perbesar
                              </span>
                            </div>
                            {seg.caption && seg.caption.trim() !== "" && (
                              <p className="text-[10px] italic text-zinc-500 px-1">
                                {seg.caption}
                              </p>
                            )}
                          </div>
                        ) : (
                          isSegFocused && (
                            <div className="py-6 text-center text-xs border border-dashed border-zinc-300 rounded-2xl text-zinc-400">
                              Tempat gambar / infografis baru...
                            </div>
                          )
                        ))}

                      {seg.type === "highlight" &&
                        (seg.conclusionText?.trim() || isSegFocused) &&
                        (() => {
                          const hlMeta = getHighlightTypeMeta(
                            seg.highlightType,
                            seg.highlightCustomLabel
                          );
                          return (
                            <div
                              className={`p-3.5 rounded-2xl border ${hlMeta.bgClass} ${hlMeta.borderClass} ${hlMeta.textClass} text-xs space-y-1`}
                            >
                              {hlMeta.badgeLabel &&
                                hlMeta.badgeLabel.trim() !== "" && (
                                  <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider block opacity-85">
                                    {hlMeta.badgeLabel}
                                  </span>
                                )}
                              <p className="font-semibold leading-relaxed whitespace-pre-line">
                                {seg.conclusionText ||
                                  "Mengetik kotak sorotan..."}
                              </p>
                            </div>
                          );
                        })()}

                      {seg.type === "embedded_block" &&
                        seg.blockData &&
                        renderPreviewBlockNode(seg.blockData, segIdx, true)}
                    </div>
                  );
                })}
              </div>
            );
          })()}

        {b.type === "heading" &&
          (b.headingCode?.trim() || b.title?.trim() || b.value?.trim()) && (
            <div className="flex items-start gap-2 px-1">
              {b.headingCode && b.headingCode.trim() !== "" && (
                <span className="font-extrabold font-mono px-2.5 py-0.5 rounded-full bg-[#141414] text-white text-xs shrink-0 mt-0.5">
                  {b.headingCode}
                </span>
              )}
              <h3 className="font-extrabold tracking-tight text-[#141414] leading-snug text-sm">
                {b.title || b.value}
              </h3>
            </div>
          )}

        {b.type === "paragraph" && b.value?.trim() && (
          <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] text-xs sm:text-sm leading-relaxed whitespace-pre-line text-zinc-700">
            {b.value}
          </div>
        )}

        {b.type === "list" && (
          <div className="p-4 rounded-[22px] bg-white border border-black/[0.07] space-y-2.5">
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center gap-2">
                {b.headingCode && b.headingCode.trim() !== "" && (
                  <span className="px-2 py-0.5 rounded-full bg-[#141414] text-white font-mono text-xs font-bold">
                    {b.headingCode}
                  </span>
                )}
                {b.title && (
                  <p className="text-xs sm:text-sm font-extrabold text-[#141414]">
                    {b.title}
                  </p>
                )}
              </div>
            )}
            <div className="space-y-2">
              {(b.items || [])
                .filter((it) => String(it || "").trim() !== "")
                .map((item, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-2xl bg-[#f7f6f2] flex items-start gap-2.5 text-xs sm:text-sm text-[#141414]"
                  >
                    <span className="w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 bg-[#141414] text-white">
                      {b.listStyle === "number"
                        ? `${i + 1}`
                        : b.listStyle === "alpha"
                        ? `${String.fromCharCode(97 + i)}`
                        : "•"}
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {b.type === "collapsible" && (
          <details
            open
            className="rounded-[22px] p-4 group bg-white border border-black/[0.08]"
          >
            <summary className="font-extrabold text-xs sm:text-sm cursor-pointer list-none flex items-center justify-between gap-2 text-[#141414]">
              <span>{b.title || "Rincian Materi"}</span>
              <ChevronDown size={15} className="shrink-0 text-[#ff6422]" />
            </summary>
            <div className="mt-3 pt-3 border-t border-black/[0.06] space-y-2 text-xs">
              {b.collapsibleMode === "text" ? (
                <p className="leading-relaxed whitespace-pre-line text-zinc-700">
                  {b.value}
                </p>
              ) : (
                (b.collapsibleItems || []).map((ci, cIdx) => (
                  <div key={cIdx} className="p-3 rounded-2xl bg-[#f7f6f2]">
                    {ci.label && (
                      <span className="font-bold block text-xs text-[#141414]">
                        {ci.label}
                      </span>
                    )}
                    {ci.text && (
                      <span className="text-xs leading-relaxed text-zinc-600 mt-0.5 block">
                        {ci.text}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </details>
        )}

        {b.type === "figure" && (
          <div className="rounded-[22px] p-4 space-y-2 bg-white border border-black/[0.08]">
            {b.overline && b.overline.trim() !== "" && (
              <span className="text-[10px] font-bold font-mono uppercase tracking-widest block text-[#ff6422]">
                {b.overline}
              </span>
            )}
            {b.title && b.title.trim() !== "" && (
              <h4 className="font-extrabold text-xs sm:text-sm text-[#141414]">
                {b.title}
              </h4>
            )}
            {b.imageUrl && (
              <div
                onClick={() => setZoomedImageUrl(b.imageUrl || null)}
                className="relative group cursor-zoom-in rounded-2xl overflow-hidden bg-[#f7f6f2] p-1"
              >
                <img
                  src={b.imageUrl}
                  alt={b.title || "Ilustrasi"}
                  className="w-full rounded-xl object-contain max-h-64 mx-auto"
                />
              </div>
            )}
            {b.caption && b.caption.trim() !== "" && (
              <p className="text-[11px] italic text-zinc-500">{b.caption}</p>
            )}
          </div>
        )}

        {b.type === "procedure" && (
          <div className="p-4 space-y-3 materi-block-procedure">
            {(b.procCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {b.procCode && b.procCode.trim() !== "" && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono bg-[#141414] text-white shrink-0">
                      {b.procCode}
                    </span>
                  )}
                  {b.title && (
                    <h4 className="font-extrabold text-sm text-[#141414] truncate">
                      {b.title}
                    </h4>
                  )}
                </div>
              </div>
            )}

            {b.imageUrl && b.imageUrl.trim() !== "" && (
              <div
                onClick={() => setZoomedImageUrl(b.imageUrl || null)}
                className="relative cursor-zoom-in rounded-2xl overflow-hidden bg-[#f7f6f2] border border-black/[0.06] p-1.5"
              >
                <img
                  src={b.imageUrl}
                  alt={b.title || "Prosedur"}
                  className="w-full max-h-64 object-contain rounded-xl mx-auto"
                />
              </div>
            )}

            {(b.procMode || "tkji_test") === "tkji_test" ? (
              <div className="grid grid-cols-1 gap-2 text-xs">
                {b.procPurpose && b.procPurpose.trim() !== "" && (
                  <div className="p-3 rounded-2xl bg-[#f7f6f2]">
                    {b.procPurposeLabel !== "" && (
                      <span className="text-[10px] font-extrabold uppercase text-[#ff6422] block">
                        {b.procPurposeLabel ?? "a. Tujuan Pengukuran"}
                      </span>
                    )}
                    <p className="text-[#141414] mt-0.5 leading-relaxed">
                      {b.procPurpose}
                    </p>
                  </div>
                )}
                {b.procTools && b.procTools.trim() !== "" && (
                  <div className="p-3 rounded-2xl bg-[#f7f6f2]">
                    {b.procToolsLabel !== "" && (
                      <span className="text-[10px] font-extrabold uppercase text-[#2563eb] block">
                        {b.procToolsLabel ?? "b. Alat & Petugas"}
                      </span>
                    )}
                    <p className="text-[#141414] mt-0.5 leading-relaxed">
                      {b.procTools}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              b.procMuscles &&
              b.procMuscles.trim() !== "" && (
                <div className="p-3 rounded-2xl bg-[#fff6f1] border border-[#ffd8c4] text-xs">
                  {b.procMusclesLabel !== "" && (
                    <span className="text-[10px] font-extrabold uppercase text-[#c2410c] block">
                      {b.procMusclesLabel ?? "Kelompok Otot Utama yang Bekerja"}
                    </span>
                  )}
                  <p className="text-[#141414] font-semibold mt-0.5 leading-relaxed">
                    {b.procMuscles}
                  </p>
                </div>
              )
            )}

            {(b.procSteps || []).some((s) =>
              String(s.label || s.text || "").trim()
            ) && (
              <div className="space-y-1.5">
                {b.procStepsHeader !== "" && (
                  <span className="text-[10px] font-extrabold uppercase text-zinc-500 block">
                    {b.procStepsHeader ?? "Tahapan Pelaksanaan:"}
                  </span>
                )}
                {(b.procSteps || [])
                  .filter((s) => String(s.label || s.text || "").trim() !== "")
                  .map((st, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-3 rounded-2xl bg-[#f7f6f2] text-xs"
                    >
                      {st.label && (
                        <span className="font-extrabold text-[#141414] block">
                          {st.label}
                        </span>
                      )}
                      {st.text && (
                        <span className="text-zinc-700 leading-relaxed mt-0.5 block">
                          {st.text}
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            )}

            {b.procMistakes && b.procMistakes.trim() !== "" && (
              <div className="p-3 materi-procedure-invalid-box text-xs space-y-0.5">
                {b.procMistakesLabel !== "" && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider block">
                    {b.procMistakesLabel ?? "Kesalahan yang Perlu Dihindari:"}
                  </span>
                )}
                <p className="leading-relaxed font-medium">{b.procMistakes}</p>
              </div>
            )}

            {b.procMode === "exercise_tech" &&
              b.procBeginnerVariations &&
              b.procBeginnerVariations.trim() !== "" && (
                <div className="p-3 rounded-2xl bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-xs">
                  {b.procVariationsLabel !== "" && (
                    <span className="text-[10px] font-extrabold uppercase block">
                      {b.procVariationsLabel ?? "Variasi untuk Pemula:"}
                    </span>
                  )}
                  <p className="mt-0.5 font-medium leading-relaxed">
                    {b.procBeginnerVariations}
                  </p>
                </div>
              )}

            {b.procHighlightNote && b.procHighlightNote.trim() !== "" && (
              <div className="p-3 rounded-2xl bg-[#fff7ed] border border-[#fed7aa] text-[#c2410c] text-xs font-semibold">
                {b.procHighlightNote}
              </div>
            )}

            {b.caption && b.caption.trim() !== "" && (
              <p className="text-[11px] italic text-zinc-500">{b.caption}</p>
            )}
          </div>
        )}

        {b.type === "table" && (
          <div className="p-4 rounded-[22px] bg-white border border-black/[0.08] space-y-2.5">
            {(b.tableTitle?.trim() ||
              (b.hasCategoryFilter && (b.tableVariants?.length || 0) > 1)) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {b.tableTitle && (
                  <h4 className="font-extrabold text-sm text-[#141414]">
                    {b.tableTitle}
                  </h4>
                )}
                {b.hasCategoryFilter && (b.tableVariants?.length || 0) > 1 && (
                  <div className="flex items-center gap-1 bg-[#f7f6f2] p-1 rounded-full">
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
                          className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer transition-all ${
                            active
                              ? "bg-[#ff6422] text-white shadow-xs"
                              : "text-zinc-600"
                          }`}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {b.tableDescription && b.tableDescription.trim() !== "" && (
              <p className="text-xs leading-relaxed text-zinc-500">
                {b.tableDescription}
              </p>
            )}
            {(() => {
              const activeVar =
                b.tableVariants?.[previewSelectedVariant[b.id] || 0] ||
                b.tableVariants?.[0];
              if (!activeVar) return null;
              return (
                <div className="rounded-2xl border border-black/[0.08] overflow-hidden">
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#141414] text-white">
                          {activeVar.headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="p-2.5 font-extrabold whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeVar.rows.map((r, rIdx) => (
                          <tr
                            key={rIdx}
                            className="border-b border-black/[0.05] last:border-b-0 bg-white even:bg-[#f7f6f2]/60"
                          >
                            {r.map((c, cIdx) => (
                              <td
                                key={cIdx}
                                className={`p-2.5 align-top leading-relaxed text-[#141414] ${
                                  cIdx === 0 ? "font-extrabold font-mono" : ""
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
                    <div className="p-3 materi-table-summary-bar flex flex-wrap items-center justify-between gap-2 text-xs">
                      {activeVar.summaryText && (
                        <span className="font-mono font-bold text-white">
                          {activeVar.summaryText}
                        </span>
                      )}
                      {activeVar.summaryBadge && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ff6422] text-white font-mono text-[10px] font-extrabold">
                          {activeVar.summaryBadge}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
            {b.tableFootnote && b.tableFootnote.trim() !== "" && (
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                {b.tableFootnote}
              </p>
            )}
          </div>
        )}

        {b.type === "formula" && (
          <div className="p-4 space-y-3 materi-block-formula">
            {b.overline && b.overline.trim() !== "" && (
              <span className="text-[10px] font-extrabold font-mono uppercase tracking-wider text-[#ff6422] block">
                {b.overline}
              </span>
            )}
            {b.title && b.title.trim() !== "" && (
              <h4 className="font-extrabold text-sm text-[#141414]">
                {b.title}
              </h4>
            )}

            {(b.formulaMode === "linear"
              ? b.formulaLinearExpr?.trim()
              : b.formulaLeft?.trim() ||
                b.formulaNumerator?.trim() ||
                b.formulaDenominator?.trim()) && (
              <div className="p-3.5 rounded-2xl bg-white border border-black/[0.07] flex items-center justify-center text-center overflow-x-auto shadow-2xs">
                {b.formulaMode === "linear" ? (
                  <span className="font-mono font-extrabold text-xs sm:text-sm text-[#141414]">
                    {b.formulaLinearExpr}
                  </span>
                ) : (
                  <div className="flex items-center gap-2 font-mono text-xs sm:text-sm text-[#141414]">
                    {b.formulaLeft && b.formulaLeft.trim() !== "" && (
                      <span className="font-extrabold">{b.formulaLeft} =</span>
                    )}
                    <div className="materi-formula-fraction">
                      {b.formulaNumerator && (
                        <span className="materi-formula-numerator">
                          {b.formulaNumerator}
                        </span>
                      )}
                      {b.formulaDenominator && (
                        <span className="materi-formula-denominator">
                          {b.formulaDenominator}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {b.formulaNote && b.formulaNote.trim() !== "" && (
              <p className="text-xs text-zinc-600 leading-relaxed">
                {b.formulaNote}
              </p>
            )}

            {(b.formulaCaseTitle?.trim() ||
              (b.formulaSteps || []).some(
                (st) => String(st.label || st.expression || "").trim() !== ""
              )) && (
              <div className="pt-1 space-y-1.5">
                {b.formulaCaseTitle && b.formulaCaseTitle.trim() !== "" && (
                  <p className="text-xs font-extrabold text-[#141414]">
                    {b.formulaCaseTitle}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-1.5">
                  {(b.formulaSteps || [])
                    .filter(
                      (st) =>
                        String(st.label || st.expression || "").trim() !== ""
                    )
                    .map((st, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-2.5 rounded-xl bg-white border border-black/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                      >
                        {st.label && (
                          <span className="font-bold text-zinc-600">
                            {st.label}
                          </span>
                        )}
                        {st.expression && (
                          <span className="font-mono font-extrabold text-[#141414]">
                            {st.expression}
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {(b.formulaResult?.trim() || b.formulaCategoryBadge?.trim()) && (
              <div className="p-3.5 rounded-2xl bg-[#141414] text-white flex flex-wrap items-center justify-between gap-2">
                {b.formulaResult && (
                  <span className="text-xs font-mono font-extrabold text-white">
                    {b.formulaResult}
                  </span>
                )}
                {b.formulaCategoryBadge && (
                  <span className="px-3 py-1 rounded-full bg-[#ff6422] text-white font-mono text-[10px] font-bold">
                    {b.formulaCategoryBadge}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {b.type === "case_study" && (
          <div className="rounded-[22px] p-4 space-y-3 bg-white border border-black/[0.08]">
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center gap-2">
                {b.headingCode && b.headingCode.trim() !== "" && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono bg-[#141414] text-white">
                    {b.headingCode}
                  </span>
                )}
                {b.title && (
                  <h4 className="font-extrabold text-sm text-[#141414]">
                    {b.title}
                  </h4>
                )}
              </div>
            )}
            {b.subtitle && b.subtitle.trim() !== "" && (
              <p className="text-xs text-zinc-600 leading-relaxed">
                {b.subtitle}
              </p>
            )}
            {(b.caseRows || []).some(
              (r) =>
                r.aspect?.trim() || r.subjectA?.trim() || r.subjectB?.trim()
            ) && (
              <div className="rounded-2xl border border-black/[0.08] overflow-hidden bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#141414] text-white">
                      <th className="p-2.5 font-extrabold">Aspek</th>
                      <th className="p-2.5 font-extrabold text-[#ff9f76]">
                        {b.caseSubjectALabel || "Subjek A"}
                      </th>
                      <th className="p-2.5 font-extrabold text-[#93c5fd]">
                        {b.caseSubjectBLabel || "Subjek B"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(b.caseRows || []).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="border-b border-black/[0.05] last:border-b-0"
                      >
                        <td className="p-2.5 font-bold text-[#141414]">
                          {row.aspect}
                        </td>
                        <td className="p-2.5 font-mono text-[#c2410c] bg-[#fff6f1]">
                          {row.subjectA}
                        </td>
                        <td className="p-2.5 font-mono text-[#1d4ed8] bg-[#eff6ff]">
                          {row.subjectB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {(b.caseAnalysisPoints || []).some(
              (pt) => String(pt || "").trim() !== ""
            ) && (
              <div className="p-3 rounded-2xl bg-[#f7f6f2] space-y-1">
                {b.caseAnalysisTitle !== "" && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ff6422] block">
                    {b.caseAnalysisTitle ?? "1. Analisis Data"}
                  </span>
                )}
                {(b.caseAnalysisPoints || [])
                  .filter((pt) => String(pt || "").trim() !== "")
                  .map((pt, aIdx) => (
                    <p
                      key={aIdx}
                      className="text-xs text-zinc-700 leading-relaxed"
                    >
                      • {pt}
                    </p>
                  ))}
              </div>
            )}
            {(b.caseConclusions || []).some(
              (pt) => String(pt || "").trim() !== ""
            ) && (
              <div className="p-3 rounded-2xl bg-[#f7f6f2] space-y-1">
                {b.caseConclusionTitle !== "" && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2563eb] block">
                    {b.caseConclusionTitle ?? "2. Kesimpulan"}
                  </span>
                )}
                {(b.caseConclusions || [])
                  .filter((pt) => String(pt || "").trim() !== "")
                  .map((pt, cIdx) => (
                    <p
                      key={cIdx}
                      className="text-xs text-zinc-700 leading-relaxed"
                    >
                      • {pt}
                    </p>
                  ))}
              </div>
            )}
            {b.caseKeyTakeaway && b.caseKeyTakeaway.trim() !== "" && (
              <div className="p-3 rounded-2xl bg-[#141414] text-white text-xs font-semibold">
                {b.caseKeyTakeaway}
              </div>
            )}
          </div>
        )}

        {b.type === "learning_activity" && (
          <div className="rounded-[22px] p-4 space-y-3 bg-white border border-black/[0.08]">
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center gap-2">
                {b.headingCode && b.headingCode.trim() !== "" && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono bg-[#ff6422] text-white">
                    {b.headingCode}
                  </span>
                )}
                {b.title && (
                  <h4 className="font-extrabold text-sm text-[#141414]">
                    {b.title}
                  </h4>
                )}
              </div>
            )}
            {b.activityOptionAText && b.activityOptionAText.trim() !== "" && (
              <div className="p-3.5 sandow-option-card-active space-y-1">
                {b.activityOptionATitle && (
                  <span className="text-xs font-extrabold text-[#ff6422] block">
                    {b.activityOptionATitle}
                  </span>
                )}
                <p className="text-xs text-[#141414] leading-relaxed">
                  {b.activityOptionAText}
                </p>
              </div>
            )}
            {b.activityOptionBText && b.activityOptionBText.trim() !== "" && (
              <div className="p-3.5 sandow-option-card space-y-1">
                {b.activityOptionBTitle && (
                  <span className="text-xs font-extrabold text-[#2563eb] block">
                    {b.activityOptionBTitle}
                  </span>
                )}
                <p className="text-xs text-[#141414] leading-relaxed">
                  {b.activityOptionBText}
                </p>
              </div>
            )}
            {b.activityNote && b.activityNote.trim() !== "" && (
              <p className="text-[11px] italic text-zinc-500">
                {b.activityNote}
              </p>
            )}
          </div>
        )}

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
              freq: freqs[0] || 3,
              intensity: intensities[0] || "Sedang",
              duration: durations[0] || 15,
              type: types[0] || "Jalan cepat",
            };
            const totalMinutes = currentSel.freq * currentSel.duration;

            return (
              <div className="rounded-[24px] p-4 space-y-4 bg-white border border-black/[0.08] shadow-sm">
                <div className="space-y-1">
                  {b.overline && b.overline.trim() !== "" && (
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ff6422] block">
                      {b.overline}
                    </span>
                  )}
                  {b.title && (
                    <h4 className="font-extrabold text-base text-[#141414]">
                      {b.title}
                    </h4>
                  )}
                  {b.subtitle && (
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      {b.subtitle}
                    </p>
                  )}
                </div>

                <div className="py-2 text-center">
                  <div className="text-5xl font-black font-mono tracking-tighter text-[#141414]">
                    {currentSel.freq}x
                  </div>
                  <p className="text-[11px] font-semibold text-zinc-500 mt-1">
                    Komitmen {currentSel.freq} sesi/minggu · Total{" "}
                    <strong className="text-[#ff6422]">
                      {totalMinutes} menit
                    </strong>
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-zinc-500 block mb-1.5">
                      Frekuensi per minggu
                    </span>
                    <div className="flex gap-1.5 p-1.5 rounded-full bg-[#f4f3ef]">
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
                          className={`flex-1 py-2 rounded-full font-extrabold cursor-pointer transition-all ${
                            currentSel.freq === fVal
                              ? "sandow-blue-badge"
                              : "text-zinc-500 hover:text-black"
                          }`}
                        >
                          {fVal}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-zinc-500 block mb-1.5">
                      Intensitas Aktivitas
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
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
                          className={`py-2 px-2 font-bold cursor-pointer ${
                            currentSel.intensity === iVal
                              ? "sandow-option-card-active"
                              : "sandow-option-card"
                          }`}
                        >
                          {iVal}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-zinc-500 block mb-1.5">
                      Durasi Sesi Inti (Menit)
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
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
                          className={`py-2 px-2 font-mono font-extrabold cursor-pointer ${
                            currentSel.duration === dVal
                              ? "sandow-option-card-active text-[#ff6422]"
                              : "sandow-option-card"
                          }`}
                        >
                          {dVal}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-zinc-500 block mb-1.5">
                      Target Aktivitas (Type)
                    </span>
                    <div className="space-y-1.5">
                      {types.map((tVal) => (
                        <button
                          key={tVal}
                          type="button"
                          onClick={() =>
                            setPreviewFittSelection({
                              ...previewFittSelection,
                              [b.id]: { ...currentSel, type: tVal },
                            })
                          }
                          className={`w-full py-2.5 px-3.5 font-bold text-left cursor-pointer flex items-center justify-between ${
                            currentSel.type === tVal
                              ? "sandow-option-card-active"
                              : "sandow-option-card"
                          }`}
                        >
                          <span>{tVal}</span>
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                              currentSel.type === tVal
                                ? "border-[#ff6422] bg-[#ff6422] text-white"
                                : "border-zinc-400"
                            }`}
                          >
                            {currentSel.type === tVal && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#141414] text-white space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase text-zinc-400">
                      RINGKASAN RANCANGAN FITT
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#ff6422] text-[10px] font-mono font-bold">
                      {totalMinutes} Menit/Mgg
                    </span>
                  </div>
                  <p className="text-xs text-white/90 pt-1">
                    <strong>{currentSel.type}</strong> · Intensitas{" "}
                    <strong>{currentSel.intensity}</strong> ·{" "}
                    <strong>{currentSel.duration} menit</strong> ×{" "}
                    {currentSel.freq} sesi.
                  </p>
                  {b.fittDisclaimer && b.fittDisclaimer.trim() !== "" && (
                    <p className="text-[10px] text-zinc-400 leading-relaxed pt-1">
                      {b.fittDisclaimer}
                    </p>
                  )}
                </div>
              </div>
            );
          })()}

        {b.type === "reflection" && (
          <div className="p-4 rounded-[24px] space-y-3 bg-[#141414] text-white shadow-md">
            {(b.headingCode?.trim() || b.title?.trim()) && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold font-mono uppercase tracking-wider text-[#ff6422]">
                  {b.headingCode && b.headingCode.trim() !== ""
                    ? `${b.headingCode}. `
                    : ""}
                  {b.title}
                </span>
              </div>
            )}
            <p className="text-xs sm:text-sm font-bold leading-relaxed text-white">
              {b.reflectionPrompt ||
                triggerQuestion ||
                "Pertanyaan refleksi pemahaman akan tampil di sini..."}
            </p>
            {b.reflectionGuide && b.reflectionGuide.trim() !== "" && (
              <div className="p-3 rounded-2xl bg-white/10 text-[11px] text-zinc-200 leading-relaxed">
                {b.reflectionGuide}
              </div>
            )}
            <div className="p-2.5 pl-3.5 rounded-full bg-white text-zinc-500 text-xs flex items-center justify-between">
              <span className="truncate">Ketik analisis refleksimu...</span>
              <span className="w-7 h-7 rounded-full sandow-orange-badge flex items-center justify-center shrink-0">
                <ArrowUpRight size={14} />
              </span>
            </div>
          </div>
        )}

        {b.type === "tempo_simulator" && (
          <div className="rounded-[24px] p-4 space-y-3 bg-white border border-black/[0.08]">
            {b.simulatorTitle && (
              <h4 className="font-extrabold text-sm text-[#141414]">
                {b.simulatorTitle}
              </h4>
            )}
            {(() => {
              const methods = b.tempoMethods || [];
              const mIdx = previewTempoTab[b.id] || 0;
              const currentMethod = methods[mIdx] || methods[0];
              const sIdx = previewTempoStep[b.id] || 0;
              if (!currentMethod) return null;
              const currentStep =
                currentMethod.steps[sIdx] || currentMethod.steps[0];
              return (
                <>
                  {methods.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {methods.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setPreviewTempoTab({
                              ...previewTempoTab,
                              [b.id]: idx,
                            });
                            setPreviewTempoStep({
                              ...previewTempoStep,
                              [b.id]: 0,
                            });
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            idx === mIdx
                              ? "bg-[#141414] text-white"
                              : "bg-[#f4f3ef] text-[#141414]"
                          }`}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="p-3.5 rounded-2xl bg-[#f7f6f2]">
                    <div
                      className="grid gap-2 items-end h-24 pt-2"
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
                          st.level === 3 ? 100 : st.level === 2 ? 62 : 35;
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
                            className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer"
                          >
                            <div className="w-full max-w-[34px] flex-1 rounded-xl flex items-end p-0.5 bg-white">
                              <div
                                className={`w-full rounded-lg transition-all duration-300 ${
                                  isCurrent ? "bg-[#ff6422]" : "bg-[#141414]"
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold text-center leading-tight truncate w-full">
                              {st.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-black/[0.06] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141414]">
                        {currentStep?.label || "-"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTempoStep({
                            ...previewTempoStep,
                            [b.id]:
                              (sIdx + 1) %
                              Math.max(1, currentMethod.steps.length),
                          })
                        }
                        className="px-3.5 py-1 rounded-full text-xs font-bold cursor-pointer sandow-dark-pill-btn"
                      >
                        Lanjut &rarr;
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
            {b.simulatorFootnote && b.simulatorFootnote.trim() !== "" && (
              <p className="text-[11px] text-zinc-500">{b.simulatorFootnote}</p>
            )}
          </div>
        )}

        {b.type === "video" && (
          <div className="space-y-2">
            {b.videoUrl ? (
              renderYouTubeAttachmentPreview(
                b.videoUrl,
                b.title || "",
                b.value || b.videoButtonLabel || "",
                b.id
              )
            ) : (
              <div className="p-3.5 rounded-2xl bg-white border border-black/[0.08] text-xs text-zinc-500">
                Tempel tautan YouTube pada blok video untuk menampilkan pemutar.
              </div>
            )}
          </div>
        )}

        {b.type === "callout" && (b.title?.trim() || b.value?.trim()) && (
          <div className="p-3.5 rounded-2xl border bg-[#fff6f1] border-[#ffd8c4] space-y-1">
            {b.title && (
              <h4 className="font-extrabold text-xs text-[#c2410c]">
                {b.title}
              </h4>
            )}
            {b.value && (
              <p className="text-xs leading-relaxed text-[#141414] whitespace-pre-line">
                {b.value}
              </p>
            )}
          </div>
        )}

        {b.type === "quiz" && (
          <div className="p-4 rounded-[24px] space-y-3 bg-white border border-black/[0.08]">
            {b.title && (
              <h4 className="font-extrabold text-xs uppercase text-[#ff6422] tracking-wider">
                {b.title}
              </h4>
            )}
            {b.question && (
              <p className="text-xs sm:text-sm font-extrabold text-[#141414] leading-relaxed">
                {b.question}
              </p>
            )}
            <div className="space-y-2">
              {(b.options || []).map((opt) => {
                const chosen = previewQuizSelected[b.id] === opt.key;
                const isCorrect = opt.key === b.correctOption;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      setPreviewQuizSelected({
                        ...previewQuizSelected,
                        [b.id]: opt.key,
                      })
                    }
                    className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      chosen
                        ? isCorrect
                          ? "bg-[#ecfdf5] border-2 border-[#10b981] rounded-2xl text-[#065f46] font-bold"
                          : "sandow-option-card-active font-bold"
                        : "sandow-option-card"
                    }`}
                  >
                    <span>
                      <strong className="font-mono mr-1.5">{opt.key}.</strong>
                      {opt.text || `Opsi ${opt.key}`}
                    </span>
                    <span className="w-4 h-4 rounded-full border border-current shrink-0 flex items-center justify-center">
                      {chosen && (
                        <span className="w-2 h-2 rounded-full bg-current" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            {previewQuizSelected[b.id] && b.explanation && (
              <div className="p-3 rounded-2xl text-xs bg-[#141414] text-white">
                <strong className="text-[#ff6422]">
                  Kunci ({b.correctOption}):
                </strong>{" "}
                {b.explanation}
              </div>
            )}
          </div>
        )}

        {b.type === "glossary" && (
          <div className="p-4 rounded-[24px] bg-white border border-black/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {b.headingCode && b.headingCode.trim() !== "" && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#141414] text-white font-mono text-xs font-extrabold">
                    {b.headingCode}
                  </span>
                )}
                {b.title && (
                  <h4 className="font-extrabold text-sm text-[#141414]">
                    {b.title}
                  </h4>
                )}
              </div>
              <span className="text-xs font-mono font-bold text-zinc-500">
                {(b.glossaryItems || []).length} Istilah
              </span>
            </div>
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                type="text"
                value={glossarySearch[b.id] || ""}
                onChange={(e) =>
                  setGlossarySearch({
                    ...glossarySearch,
                    [b.id]: e.target.value,
                  })
                }
                placeholder="Cari istilah..."
                className="w-full pl-9 pr-3 py-2.5 rounded-full bg-[#f4f3ef] text-xs outline-none"
              />
            </div>
            <div
              className={`grid gap-2 ${
                isTablet768 ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {(b.glossaryItems || [])
                .filter((gi) => {
                  const q = (glossarySearch[b.id] || "").toLowerCase();
                  if (!q) return true;
                  return (
                    gi.term.toLowerCase().includes(q) ||
                    gi.definition.toLowerCase().includes(q)
                  );
                })
                .map((gi, gIdx) => (
                  <div
                    key={gIdx}
                    className="p-3 materi-block-glossary-card space-y-0.5"
                  >
                    <span className="text-xs font-extrabold text-[#141414] block">
                      {gi.term}
                    </span>
                    <p className="text-xs text-zinc-600 leading-relaxed">
                      {gi.definition}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // RENDER BINGKAI UTAMA MOBILE PREVIEW (HEADER DIKUNCI DI DALAM LENGKUNGAN BEZEL HP AGAR TIDAK PERNAH BOCOR KELUAR)
  const renderStudioLivePreview = () => {
    const viewportClass =
      previewViewport === 320
        ? "materi-viewport-320"
        : previewViewport === 375
        ? "materi-viewport-375"
        : previewViewport === 425
        ? "materi-viewport-425"
        : "materi-viewport-768";

    const totalAllCount = countTotalBlocksRecursive(contentBlocks);
    const chapterCount = contentBlocks.filter(
      (b) => b.type === "section_container"
    ).length;

    return (
      <div className="w-full h-full flex flex-col rounded-[2rem] overflow-hidden edufit-card-primary shadow-xl border border-hairline">
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-hairline edufit-card-secondary shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewStage("overview")}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                previewStage === "overview" ? "seg-btn-active" : "seg-btn-idle"
              }`}
            >
              1. Menu
            </button>
            <button
              type="button"
              onClick={() => setPreviewStage("detail")}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                previewStage === "detail" ? "seg-btn-active" : "seg-btn-idle"
              }`}
            >
              2. Isi Materi
            </button>
            <button
              type="button"
              onClick={() => setAutoSyncPreviewScroll(!autoSyncPreviewScroll)}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold cursor-pointer transition-all ${
                autoSyncPreviewScroll
                  ? "badge-tint-emerald"
                  : "edufit-surface-subtle opacity-60"
              }`}
            >
              {autoSyncPreviewScroll ? "Auto-Scroll: ON" : "Auto-Scroll: OFF"}
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl edufit-surface-subtle">
            {(
              [
                { w: 320, label: "320" },
                { w: 375, label: "375" },
                { w: 425, label: "425" },
                { w: 768, label: "Penuh" },
              ] as const
            ).map((bp) => (
              <button
                key={bp.w}
                type="button"
                onClick={() => setPreviewViewport(bp.w)}
                className={`py-1 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                  previewViewport === bp.w
                    ? "telemetry-bar-forest"
                    : "seg-btn-idle"
                }`}
              >
                {bp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden flex items-center justify-center p-3 materi-device-stage">
          <div
            className={`materi-device-viewport ${viewportClass} h-full max-h-full flex flex-col overflow-hidden isolate relative`}
          >
            {previewStage === "overview" ? (
              <div className="materi-phone-screen flex-1 min-h-0 overflow-y-auto pb-8 px-4 pt-4 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-zinc-500">
                      Siap belajar hari ini
                    </p>
                    <h2 className="text-lg font-black tracking-tight text-[#141414]">
                      Halo, Siswa Kelas {activeGrade}!
                    </h2>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-white border border-black/[0.08] flex items-center justify-center shadow-2xs">
                    <Search size={15} />
                  </div>
                </div>

                <div
                  onClick={() => setPreviewStage("detail")}
                  className="relative rounded-[28px] overflow-hidden bg-[#141414] text-white h-52 cursor-pointer group shadow-lg"
                >
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt={unitName}
                      className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md text-white">
                        Kelas {activeGrade} · Aktif
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-white line-clamp-2 leading-snug">
                          {unitName || "Judul Unit Pembelajaran"}
                        </h3>
                        <p className="text-[11px] text-zinc-300 mt-1 font-mono">
                          ~{estimatedReadMinutes} mnt · {totalAllCount} Bagian
                        </p>
                      </div>
                      <div className="w-11 h-11 rounded-full sandow-orange-badge flex items-center justify-center shrink-0">
                        <Play size={16} fill="currentColor" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* HEADER ATAS TETAP DI DALAM BEZEL HP (TIDAK BOCOR KELUAR SUDUT LENGKUNG) */}
                <div className="shrink-0 w-full bg-[#f7f6f2] px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-black/[0.06] z-20">
                  <button
                    type="button"
                    onClick={() => setPreviewStage("overview")}
                    className="w-8 h-8 rounded-full bg-white border border-black/[0.08] text-[#141414] flex items-center justify-center cursor-pointer shrink-0 shadow-2xs"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-xs font-extrabold text-[#141414] truncate px-1 flex-1 text-center">
                    {unitName || "Modul Pembelajaran"}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#141414] text-white text-[10px] font-mono font-bold shrink-0">
                    K{activeGrade}
                  </span>
                </div>

                {/* KONTAINER SCROLL ISI MATERI DI BAWAH HEADER */}
                <div
                  ref={previewScrollContainerRef}
                  className="materi-phone-screen flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-10"
                >
                  <div
                    className={`${
                      isCompact320 ? "px-2.5" : "px-3.5"
                    } pt-3 space-y-3.5`}
                  >
                    <div className="rounded-[24px] overflow-hidden bg-[#141414] text-white shadow-md">
                      <div className="relative h-36 w-full bg-zinc-900">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt="Sampul"
                            className="w-full h-full object-cover opacity-80"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-center p-4">
                            <AlertCircle
                              size={20}
                              className="text-[#ff6422] mb-1"
                            />
                            <p className="text-xs font-bold text-white">
                              Sampul Unit Belum Diisi
                            </p>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                      </div>
                      <div className="p-4 pt-1 space-y-3">
                        <h2 className="text-sm sm:text-base font-extrabold leading-snug text-white">
                          {unitName || "Judul Unit Pembelajaran"}
                        </h2>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
                          <div>
                            <div className="flex justify-center text-[#ff6422] mb-0.5">
                              <Flame size={13} fill="currentColor" />
                            </div>
                            <div className="text-sm font-black font-mono">
                              {totalAllCount}
                            </div>
                            <div className="text-[10px] text-zinc-400">
                              Bagian
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-center text-[#2563eb] mb-0.5">
                              <Target size={13} />
                            </div>
                            <div className="text-sm font-black font-mono">
                              {Math.max(1, chapterCount)}
                            </div>
                            <div className="text-[10px] text-zinc-400">
                              Bab Utama
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-center text-rose-500 mb-0.5">
                              <Heart size={13} fill="currentColor" />
                            </div>
                            <div className="text-sm font-black font-mono">
                              ~{estimatedReadMinutes}m
                            </div>
                            <div className="text-[10px] text-zinc-400">
                              Durasi Baca
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* FILTER PILLS */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                      {[
                        { k: "all", l: `Semua (${contentBlocks.length})` },
                        { k: "materi", l: "Konsep & Bab" },
                        { k: "media", l: "Prosedur & Tabel" },
                        { k: "interaktif", l: "Rumus & Evaluasi" },
                      ].map((tab) => (
                        <button
                          key={tab.k}
                          type="button"
                          onClick={() => setPreviewSectionFilter(tab.k as any)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition-all ${
                            previewSectionFilter === tab.k
                              ? "materi-pill-orange-active"
                              : "materi-pill-idle"
                          }`}
                        >
                          {tab.l}
                        </button>
                      ))}
                    </div>

                    {mediaUrl && (
                      <div>
                        {renderYouTubeAttachmentPreview(
                          mediaUrl,
                          "Video Pengantar Unit",
                          "Tautan video pengantar pembelajaran",
                          "intro_hero_video"
                        )}
                      </div>
                    )}

                    {/* DAFTAR BLOK MATERI */}
                    <div className="space-y-3.5 pb-4">
                      {filteredPreviewBlocks.map((b, idx) =>
                        renderPreviewBlockNode(b, idx, false)
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <AnimatePresence>
          {zoomedImageUrl && (
            <div
              onClick={() => setZoomedImageUrl(null)}
              className="fixed inset-0 z-[140] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
            >
              <div className="relative max-w-3xl w-full">
                <button
                  type="button"
                  onClick={() => setZoomedImageUrl(null)}
                  className="absolute -top-11 right-0 px-3 py-1.5 rounded-xl bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X size={14} /> Tutup Gambar
                </button>
                <img
                  src={zoomedImageUrl}
                  alt="Perbesar Gambar"
                  className="w-full max-h-[82vh] object-contain rounded-2xl bg-white p-2"
                />
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  // === AKHIR BAGIAN 2A (Lanjut Bagian 2B Penutup tepat di bawah baris ini) ===

  // === AWAL BAGIAN 2B PENUTUP (Tempel tepat di bawah AKHIR BAGIAN 2A — SELESAI) ===

  const renderBlockFieldsEditor = (block: ContentBlock) => (
    <div
      onFocusCapture={() => scrollPreviewToBlock(block.id)}
      onClick={() => scrollPreviewToBlock(block.id)}
      className="space-y-4"
    >
      {/* 1. BLOK A: IDENTITAS & TUJUAN PEMBELAJARAN (CP/TP) */}
      {block.type === "cp_tp" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                Kode Blok (Opsional)
              </label>
              <input
                type="text"
                value={block.headingCode ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { headingCode: e.target.value })
                }
                placeholder="A (Atau kosongkan)"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                Judul Blok Identitas (Bisa Dikosongkan)
              </label>
              <input
                type="text"
                value={block.title ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { title: e.target.value })
                }
                placeholder="Identitas dan Tujuan Pembelajaran"
                className="w-full px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.cpMainLabel ?? "1. Elemen CP Utama"}
                onChange={(e) =>
                  updateBlock(block.id, { cpMainLabel: e.target.value })
                }
                placeholder="Label (Kosongkan jika tidak perlu)"
                className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
              />
              <input
                type="text"
                value={block.cpMain ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { cpMain: e.target.value })
                }
                placeholder="Isi Elemen CP Utama (Kosongkan untuk menyembunyikan)"
                className="w-full px-3 py-2 rounded-lg text-sm font-semibold outline-none edufit-card-primary"
              />
            </div>

            <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.cpSupportLabel ?? "2. Elemen Pendukung"}
                onChange={(e) =>
                  updateBlock(block.id, { cpSupportLabel: e.target.value })
                }
                placeholder="Label (Kosongkan jika tidak perlu)"
                className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
              />
              <input
                type="text"
                value={block.cpSupport ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { cpSupport: e.target.value })
                }
                placeholder="Isi Elemen Pendukung (Kosongkan untuk menyembunyikan)"
                className="w-full px-3 py-2 rounded-lg text-sm font-semibold outline-none edufit-card-primary"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
            <input
              type="text"
              value={block.learningFocusLabel ?? "3. Fokus Pembelajaran"}
              onChange={(e) =>
                updateBlock(block.id, { learningFocusLabel: e.target.value })
              }
              placeholder="Label Fokus Pembelajaran (Bisa diubah/dikosongkan)"
              className="w-full sm:w-72 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
            />
            <textarea
              rows={2}
              value={block.learningFocus ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { learningFocus: e.target.value })
              }
              placeholder="Uraikan fokus pembelajaran unit ini (Kosongkan jika tidak diperlukan)..."
              className="w-full p-3 rounded-lg text-sm leading-relaxed outline-none edufit-card-primary"
            />
          </div>

          <div className="p-3.5 rounded-xl edufit-card-primary space-y-3 border border-emerald-500/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={
                  block.objectivesHeader ??
                  "4. Tujuan Pembelajaran — Peserta didik diharapkan mampu:"
                }
                onChange={(e) =>
                  updateBlock(block.id, { objectivesHeader: e.target.value })
                }
                placeholder="Judul Pengantar Tujuan Pembelajaran (Bisa dikosongkan)"
                className="flex-1 px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-surface-subtle"
              />
              <button
                type="button"
                onClick={() => {
                  const raw = bulkPasteBuffer[block.id] || "";
                  const parsed = parseBulkListFromText(raw);
                  if (parsed.length > 0) {
                    updateBlock(block.id, {
                      objectivesList: [
                        ...(block.objectivesList || []).filter(Boolean),
                        ...parsed,
                      ],
                    });
                    setBulkPasteBuffer((prev) => ({ ...prev, [block.id]: "" }));
                    toast.success(
                      `Berhasil memuat ${parsed.length} tujuan pembelajaran!`
                    );
                  }
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer btn-forest-emerald flex items-center gap-1"
              >
                <ClipboardPaste size={12} /> Impor dari Word
              </button>
            </div>

            <textarea
              rows={2}
              value={bulkPasteBuffer[block.id] || ""}
              onChange={(e) =>
                setBulkPasteBuffer({
                  ...bulkPasteBuffer,
                  [block.id]: e.target.value,
                })
              }
              placeholder="Tempel beberapa baris tujuan pembelajaran dari Word di sini lalu klik 'Impor dari Word'..."
              className="w-full p-2.5 rounded-lg text-xs outline-none edufit-surface-subtle resize-y"
            />

            <div className="space-y-2">
              {(block.objectivesList || []).map((obj, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold w-6 h-6 rounded-md flex items-center justify-center telemetry-bar-forest text-gold-accent shrink-0">
                    {String.fromCharCode(97 + (oIdx % 26))}.
                  </span>
                  <input
                    type="text"
                    value={obj}
                    onChange={(e) => {
                      const next = [...(block.objectivesList || [])];
                      next[oIdx] = e.target.value;
                      updateBlock(block.id, { objectivesList: next });
                    }}
                    placeholder={`Tujuan pembelajaran (${String.fromCharCode(
                      97 + oIdx
                    )})...`}
                    className="flex-1 px-3.5 py-2 rounded-xl text-sm outline-none edufit-surface-subtle"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (oIdx === 0) return;
                      const next = [...(block.objectivesList || [])];
                      const tmp = next[oIdx];
                      next[oIdx] = next[oIdx - 1];
                      next[oIdx - 1] = tmp;
                      updateBlock(block.id, { objectivesList: next });
                    }}
                    disabled={oIdx === 0}
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer hover:bg-black/5"
                    title="Geser Naik"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const list = block.objectivesList || [];
                      if (oIdx >= list.length - 1) return;
                      const next = [...list];
                      const tmp = next[oIdx];
                      next[oIdx] = next[oIdx + 1];
                      next[oIdx + 1] = tmp;
                      updateBlock(block.id, { objectivesList: next });
                    }}
                    disabled={oIdx >= (block.objectivesList?.length || 1) - 1}
                    className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer hover:bg-black/5"
                    title="Geser Turun"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (block.objectivesList || []).filter(
                        (_, i) => i !== oIdx
                      );
                      updateBlock(block.id, { objectivesList: next });
                    }}
                    className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                    title="Hapus Tujuan"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateBlock(block.id, {
                    objectivesList: [...(block.objectivesList || []), ""],
                  })
                }
                className="text-xs font-bold flex items-center gap-1.5 cursor-pointer text-emerald-accent pt-1"
              >
                <Plus size={14} /> Tambah Baris Tujuan
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase opacity-65 block mb-1">
              Catatan Kaki / Keterangan Operasional (Kosongkan jika tidak perlu)
            </label>
            <input
              type="text"
              value={block.operationalNote ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { operationalNote: e.target.value })
              }
              placeholder="Cth: Tujuan tersebut merupakan rumusan operasional EduFit..."
              className="w-full px-4 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
          </div>
        </div>
      )}

      {/* 2. SUB-TOPIK MATERI (MENU TAMBAH BISA DIBUKA-TUTUP & TIAP ELEMEN BISA DILIPAT) */}
      {block.type === "topic_section" &&
        (() => {
          const segments = getNormalizedTopicSegments(block);

          const addSegmentAt = (
            type: TopicSegmentType,
            insertIdx?: number,
            embedBlockType?: BlockType
          ) => {
            const newId = generateId();
            let newSeg: TopicSegment;
            let focusTargetId = newId;

            if (type === "embedded_block" && embedBlockType) {
              const newEmbedded = createDefaultBlock(embedBlockType);
              focusTargetId = newEmbedded.id;
              newSeg = {
                id: newId,
                type: "embedded_block",
                blockData: newEmbedded,
              };
            } else if (type === "paragraph") {
              newSeg = { id: newId, type: "paragraph", text: "" };
            } else if (type === "subpoints") {
              const spId = generateId();
              focusTargetId = spId;
              newSeg = {
                id: newId,
                type: "subpoints",
                subPointStyle: "alpha",
                subPoints: [
                  {
                    id: spId,
                    code: "a.",
                    title: "",
                    text: "",
                    steps: [],
                    attachedBlocks: [],
                  },
                ],
              };
            } else if (type === "image") {
              newSeg = { id: newId, type: "image", imageUrl: "", caption: "" };
            } else {
              newSeg = {
                id: newId,
                type: "highlight",
                highlightType: "tips",
                highlightCustomLabel: "TIPS EDUFIT",
                conclusionText: "",
              };
            }

            const next = [...segments];
            if (
              typeof insertIdx === "number" &&
              insertIdx >= 0 &&
              insertIdx <= next.length
            ) {
              next.splice(insertIdx, 0, newSeg);
            } else {
              next.push(newSeg);
            }
            setOpenSegmentPickerKey(null);
            updateTopicSegments(block, next, focusTargetId);
          };

          const updateSingleSegment = (
            segIdx: number,
            patch: Partial<TopicSegment>,
            focusTargetId?: string
          ) => {
            const next = [...segments];
            const targetSeg = next[segIdx];
            next[segIdx] = { ...targetSeg, ...patch };
            updateTopicSegments(
              block,
              next,
              focusTargetId || targetSeg.blockData?.id || targetSeg.id
            );
          };

          const moveSegment = (segIdx: number, dir: "up" | "down") => {
            const targetIdx = dir === "up" ? segIdx - 1 : segIdx + 1;
            if (targetIdx < 0 || targetIdx >= segments.length) return;
            const next = [...segments];
            const movedSeg = next[segIdx];
            const focusId = movedSeg.blockData?.id || movedSeg.id;
            const tmp = next[segIdx];
            next[segIdx] = next[targetIdx];
            next[targetIdx] = tmp;
            updateTopicSegments(block, next, focusId);
          };

          const duplicateSegment = (segIdx: number) => {
            const cloned: TopicSegment = JSON.parse(
              JSON.stringify(segments[segIdx])
            );
            cloned.id = generateId();
            let focusId = cloned.id;
            if (cloned.blockData) {
              cloned.blockData.id = generateId();
              focusId = cloned.blockData.id;
            }
            if (Array.isArray(cloned.subPoints)) {
              cloned.subPoints = cloned.subPoints.map((sp) => ({
                ...sp,
                id: generateId(),
                attachedBlocks: Array.isArray(sp.attachedBlocks)
                  ? sp.attachedBlocks.map((ab) => ({ ...ab, id: generateId() }))
                  : [],
              }));
            }
            const next = [...segments];
            next.splice(segIdx + 1, 0, cloned);
            updateTopicSegments(block, next, focusId);
          };

          const removeSegment = (segIdx: number) => {
            const next = segments.filter((_, i) => i !== segIdx);
            updateTopicSegments(block, next, block.id);
          };

          const addBlockInsideSubPoint = (
            segIdx: number,
            spIdx: number,
            embedType: BlockType
          ) => {
            const newEmbedded = createDefaultBlock(embedType);
            const targetSeg = segments[segIdx];
            const nextSp = [...(targetSeg.subPoints || [])];
            const currentAttached = [...(nextSp[spIdx].attachedBlocks || [])];
            currentAttached.push(newEmbedded);
            nextSp[spIdx] = { ...nextSp[spIdx], attachedBlocks: currentAttached };
            setOpenSegmentPickerKey(null);
            updateSingleSegment(segIdx, { subPoints: nextSp }, newEmbedded.id);
          };

          const moveBlockInsideSubPoint = (
            segIdx: number,
            spIdx: number,
            attIdx: number,
            dir: "up" | "down"
          ) => {
            const targetSeg = segments[segIdx];
            const nextSp = [...(targetSeg.subPoints || [])];
            const currentAttached = [...(nextSp[spIdx].attachedBlocks || [])];
            const targetAttIdx = dir === "up" ? attIdx - 1 : attIdx + 1;
            if (targetAttIdx < 0 || targetAttIdx >= currentAttached.length)
              return;
            const movedId = currentAttached[attIdx].id;
            const tmp = currentAttached[attIdx];
            currentAttached[attIdx] = currentAttached[targetAttIdx];
            currentAttached[targetAttIdx] = tmp;
            nextSp[spIdx] = { ...nextSp[spIdx], attachedBlocks: currentAttached };
            updateSingleSegment(segIdx, { subPoints: nextSp }, movedId);
          };

          const removeBlockInsideSubPoint = (
            segIdx: number,
            spIdx: number,
            attBlockId: string
          ) => {
            const targetSeg = segments[segIdx];
            const nextSp = [...(targetSeg.subPoints || [])];
            const currentAttached = (nextSp[spIdx].attachedBlocks || []).filter(
              (ab) => ab.id !== attBlockId
            );
            nextSp[spIdx] = { ...nextSp[spIdx], attachedBlocks: currentAttached };
            updateSingleSegment(
              segIdx,
              { subPoints: nextSp },
              nextSp[spIdx].id
            );
          };

          const renderCollapsibleAddSegmentToolbar = (
            pickerKey: string,
            insertAtIdx?: number,
            buttonLabel = "+ Sisipkan Elemen / Blok di Sini"
          ) => {
            const isOpen = openSegmentPickerKey === pickerKey;
            if (!isOpen) {
              return (
                <div className="flex justify-center py-0.5">
                  <button
                    type="button"
                    onClick={() => setOpenSegmentPickerKey(pickerKey)}
                    className="px-3.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase opacity-55 hover:opacity-100 transition-opacity flex items-center gap-1 cursor-pointer edufit-surface-subtle border border-hairline"
                  >
                    <Plus size={11} /> {buttonLabel}
                  </button>
                </div>
              );
            }

            return (
              <div className="p-3.5 rounded-2xl edufit-card-secondary border border-emerald-500/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold uppercase text-emerald-accent">
                    Pilih Elemen / Blok untuk Disisipkan (Menyatu di Kartu Ini)
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenSegmentPickerKey(null)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold opacity-75 hover:opacity-100 cursor-pointer edufit-card-primary flex items-center gap-1"
                  >
                    <X size={13} /> Tutup
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase opacity-65 mr-1">
                    Elemen Dasar:
                  </span>
                  <button
                    type="button"
                    onClick={() => addSegmentAt("paragraph", insertAtIdx)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer edufit-card-primary hover:opacity-80"
                  >
                    + Paragraf
                  </button>
                  <button
                    type="button"
                    onClick={() => addSegmentAt("subpoints", insertAtIdx)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer badge-tint-emerald"
                  >
                    + Daftar Sub-Poin (a, b, c)
                  </button>
                  <button
                    type="button"
                    onClick={() => addSegmentAt("image", insertAtIdx)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer badge-tint-sky"
                  >
                    + Gambar / Infografis
                  </button>
                  <button
                    type="button"
                    onClick={() => addSegmentAt("highlight", insertAtIdx)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer badge-tint-amber"
                  >
                    + Kotak Pemantik / Tips
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-hairline">
                  <span className="text-[10px] font-mono font-bold uppercase opacity-65 mr-1">
                    Blok Lengkap:
                  </span>
                  {TOPIC_EMBEDDABLE_BLOCKS.map((eb) => {
                    const IconEB = eb.icon;
                    return (
                      <button
                        key={eb.type}
                        type="button"
                        onClick={() =>
                          addSegmentAt("embedded_block", insertAtIdx, eb.type)
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1 hover:scale-[1.02] transition-transform ${eb.badgeClass}`}
                      >
                        <IconEB size={11} /> {eb.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          };

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                    Kode Sub-Bab (Opsional)
                  </label>
                  <input
                    type="text"
                    value={block.headingCode ?? ""}
                    onChange={(e) =>
                      updateBlock(block.id, { headingCode: e.target.value })
                    }
                    placeholder="Kosong / 1 / 2 / B.1"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                    Judul Sub-Topik Materi (Bisa Dikosongkan)
                  </label>
                  <input
                    type="text"
                    value={block.title ?? ""}
                    onChange={(e) =>
                      updateBlock(block.id, { title: e.target.value })
                    }
                    placeholder="Ketik judul sub-topik materi..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pl-2 sm:pl-3 border-l-2 border-emerald-500/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold uppercase text-emerald-accent">
                    ISI DI DALAM KARTU SUB-TOPIK INI ({segments.length} ELEMEN · MENYATU DI 1 KARTU HP)
                  </span>
                </div>

                {segments.map((seg, segIdx) => {
                  const embeddedMeta =
                    seg.type === "embedded_block" && seg.blockData
                      ? getBlockTypeMeta(seg.blockData.type)
                      : null;
                  const targetNodeId = seg.blockData?.id || seg.id;
                  const isSegCollapsed = Boolean(collapsedSegments[seg.id]);

                  return (
                    <React.Fragment key={seg.id || segIdx}>
                      <div
                        onFocusCapture={(e) => {
                          e.stopPropagation();
                          scrollPreviewToBlock(targetNodeId, block.id);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          scrollPreviewToBlock(targetNodeId, block.id);
                        }}
                        className="p-3.5 rounded-2xl edufit-card-primary border border-hairline space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-hairline">
                          <div
                            onClick={() =>
                              setCollapsedSegments((prev) => ({
                                ...prev,
                                [seg.id]: !prev[seg.id],
                              }))
                            }
                            className="flex items-center gap-2 cursor-pointer select-none min-w-0 flex-1"
                          >
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold telemetry-bar-forest text-gold-accent shrink-0">
                              #{segIdx + 1}
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider truncate">
                              {seg.type === "paragraph"
                                ? `Paragraf Teks ${
                                    seg.text
                                      ? `— "${seg.text.slice(0, 35)}${
                                          seg.text.length > 35 ? "..." : ""
                                        }"`
                                      : ""
                                  }`
                                : seg.type === "subpoints"
                                ? `Daftar Sub-Poin (${
                                    (seg.subPoints || []).length
                                  } Poin)`
                                : seg.type === "image"
                                ? "Gambar / Infografis"
                                : seg.type === "highlight"
                                ? "Kotak Sorotan / Pemantik / Tips"
                                : embeddedMeta
                                ? `Blok ${embeddedMeta.label}`
                                : "Blok Materi"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedSegments((prev) => ({
                                  ...prev,
                                  [seg.id]: !prev[seg.id],
                                }))
                              }
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer edufit-surface-subtle"
                            >
                              {isSegCollapsed ? "Buka" : "Lipat"}
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSegment(segIdx, "up")}
                              disabled={segIdx === 0}
                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-surface-subtle"
                              title="Geser ke Atas"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSegment(segIdx, "down")}
                              disabled={segIdx === segments.length - 1}
                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-surface-subtle"
                              title="Geser ke Bawah"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateSegment(segIdx)}
                              className="p-1.5 rounded-lg cursor-pointer edufit-surface-subtle"
                              title="Duplikat"
                            >
                              <Copy size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSegment(segIdx)}
                              className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        {!isSegCollapsed && (
                          <>
                            {seg.type === "paragraph" && (
                              <textarea
                                rows={3}
                                value={seg.text ?? ""}
                                onChange={(e) =>
                                  updateSingleSegment(
                                    segIdx,
                                    { text: e.target.value },
                                    seg.id
                                  )
                                }
                                placeholder="Tuliskan paragraf penjelasan..."
                                className="w-full p-3 rounded-xl text-sm leading-relaxed outline-none resize-y edufit-surface-subtle"
                              />
                            )}

                            {seg.type === "image" && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex flex-col gap-2">
                                  <label className="cursor-pointer px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 btn-forest-emerald">
                                    <UploadCloud size={15} />
                                    <span>
                                      {uploadingBlockId ===
                                      `${block.id}_${seg.id}`
                                        ? "Mengunggah..."
                                        : "Unggah Gambar / Infografis"}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        handleTopicSegmentImageUpload(
                                          block,
                                          seg.id,
                                          e.target.files?.[0]
                                        );
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <input
                                    type="text"
                                    value={seg.imageUrl ?? ""}
                                    onChange={(e) =>
                                      updateSingleSegment(
                                        segIdx,
                                        { imageUrl: e.target.value },
                                        seg.id
                                      )
                                    }
                                    placeholder="Atau tempel URL gambar..."
                                    className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none edufit-surface-subtle"
                                  />
                                </div>
                                <div className="flex flex-col justify-between gap-2">
                                  <input
                                    type="text"
                                    value={seg.caption ?? ""}
                                    onChange={(e) =>
                                      updateSingleSegment(
                                        segIdx,
                                        { caption: e.target.value },
                                        seg.id
                                      )
                                    }
                                    placeholder="Keterangan / Sumber Gambar (Opsional)..."
                                    className="w-full px-3 py-2 rounded-xl text-xs outline-none edufit-surface-subtle"
                                  />
                                  {seg.imageUrl && (
                                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl edufit-surface-subtle text-[11px]">
                                      <span className="truncate opacity-75">
                                        Gambar terpasang
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateSingleSegment(
                                            segIdx,
                                            { imageUrl: "", caption: "" },
                                            seg.id
                                          )
                                        }
                                        className="text-rose-500 font-bold cursor-pointer"
                                      >
                                        Kosongkan Gambar
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {seg.type === "subpoints" && (
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] font-mono opacity-75">
                                    Format Kode Sub-Poin:
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl edufit-surface-subtle">
                                    {(
                                      [
                                        { k: "alpha", l: "a. b. c." },
                                        { k: "number", l: "1. 2. 3." },
                                        { k: "paren", l: "1) 2) 3)" },
                                        { k: "bullet", l: "Poin •" },
                                        { k: "none", l: "Tanpa Kode" },
                                      ] as const
                                    ).map((st) => (
                                      <button
                                        key={st.k}
                                        type="button"
                                        onClick={() => {
                                          const updatedSp = (
                                            seg.subPoints || []
                                          ).map((sp, idx) => ({
                                            ...sp,
                                            code: formatSubPointLabel(
                                              st.k,
                                              idx
                                            ),
                                          }));
                                          updateSingleSegment(
                                            segIdx,
                                            {
                                              subPointStyle: st.k,
                                              subPoints: updatedSp,
                                            },
                                            seg.id
                                          );
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                                          (seg.subPointStyle || "alpha") ===
                                          st.k
                                            ? "seg-btn-active"
                                            : "seg-btn-idle"
                                        }`}
                                      >
                                        {st.l}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="space-y-3">
                                  {(seg.subPoints || []).map((sp, spIdx) => {
                                    const spPickerKey = `${block.id}_sp_picker_${sp.id}`;
                                    const isSpPickerOpen =
                                      openSegmentPickerKey === spPickerKey;

                                    return (
                                      <div
                                        key={sp.id || spIdx}
                                        onFocusCapture={(e) => {
                                          e.stopPropagation();
                                          scrollPreviewToBlock(sp.id, seg.id);
                                        }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          scrollPreviewToBlock(sp.id, seg.id);
                                        }}
                                        className="p-3.5 rounded-xl edufit-surface-subtle border border-hairline space-y-2.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                                            <input
                                              type="text"
                                              value={sp.code ?? ""}
                                              onChange={(e) => {
                                                const nextSp = [
                                                  ...(seg.subPoints || []),
                                                ];
                                                nextSp[spIdx] = {
                                                  ...nextSp[spIdx],
                                                  code: e.target.value,
                                                };
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  sp.id
                                                );
                                              }}
                                              placeholder="Kode"
                                              className="w-16 px-2 py-1.5 rounded-lg font-mono text-xs font-bold text-center outline-none edufit-card-primary shrink-0"
                                            />
                                            <input
                                              type="text"
                                              value={sp.title}
                                              onChange={(e) => {
                                                const nextSp = [
                                                  ...(seg.subPoints || []),
                                                ];
                                                nextSp[spIdx] = {
                                                  ...nextSp[spIdx],
                                                  title: e.target.value,
                                                };
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  sp.id
                                                );
                                              }}
                                              placeholder="Judul Sub-Poin (Opsional)"
                                              className="flex-1 px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-card-primary"
                                            />
                                          </div>

                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (spIdx === 0) return;
                                                const nextSp = [
                                                  ...(seg.subPoints || []),
                                                ];
                                                const tmp = nextSp[spIdx];
                                                nextSp[spIdx] =
                                                  nextSp[spIdx - 1];
                                                nextSp[spIdx - 1] = tmp;
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  sp.id
                                                );
                                              }}
                                              disabled={spIdx === 0}
                                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
                                            >
                                              <ArrowUp size={12} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const arr = seg.subPoints || [];
                                                if (spIdx >= arr.length - 1)
                                                  return;
                                                const nextSp = [...arr];
                                                const tmp = nextSp[spIdx];
                                                nextSp[spIdx] =
                                                  nextSp[spIdx + 1];
                                                nextSp[spIdx + 1] = tmp;
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  sp.id
                                                );
                                              }}
                                              disabled={
                                                spIdx >=
                                                (seg.subPoints?.length || 1) - 1
                                              }
                                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
                                            >
                                              <ArrowDown size={12} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextSp = [
                                                  ...(seg.subPoints || []),
                                                ];
                                                nextSp[spIdx] = {
                                                  ...nextSp[spIdx],
                                                  steps: [
                                                    ...(nextSp[spIdx].steps ||
                                                      []),
                                                    "",
                                                  ],
                                                };
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  sp.id
                                                );
                                              }}
                                              className="px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer badge-tint-emerald"
                                            >
                                              + Rincian 1)
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setOpenSegmentPickerKey(
                                                  isSpPickerOpen
                                                    ? null
                                                    : spPickerKey
                                                )
                                              }
                                              className="px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer badge-tint-sky"
                                            >
                                              {isSpPickerOpen
                                                ? "Tutup Pilihan"
                                                : "+ Sisip Tabel/Blok"}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextSp = (
                                                  seg.subPoints || []
                                                ).filter((_, i) => i !== spIdx);
                                                updateSingleSegment(
                                                  segIdx,
                                                  { subPoints: nextSp },
                                                  seg.id
                                                );
                                              }}
                                              className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                                            >
                                              <X size={12} />
                                            </button>
                                          </div>
                                        </div>

                                        <textarea
                                          rows={2}
                                          value={sp.text}
                                          onChange={(e) => {
                                            const nextSp = [
                                              ...(seg.subPoints || []),
                                            ];
                                            nextSp[spIdx] = {
                                              ...nextSp[spIdx],
                                              text: e.target.value,
                                            };
                                            updateSingleSegment(
                                              segIdx,
                                              { subPoints: nextSp },
                                              sp.id
                                            );
                                          }}
                                          placeholder="Penjelasan sub-poin..."
                                          className="w-full p-2.5 rounded-lg text-xs outline-none edufit-card-primary resize-y"
                                        />

                                        {Array.isArray(sp.steps) &&
                                          sp.steps.length > 0 && (
                                            <div className="pl-3 border-l-2 border-emerald-500/40 space-y-1.5 pt-1">
                                              {sp.steps.map((stVal, stIdx) => (
                                                <div
                                                  key={stIdx}
                                                  className="flex items-center gap-2"
                                                >
                                                  <span className="text-xs font-mono font-bold w-6">
                                                    {stIdx + 1})
                                                  </span>
                                                  <input
                                                    type="text"
                                                    value={stVal}
                                                    onChange={(e) => {
                                                      const nextSp = [
                                                        ...(seg.subPoints || []),
                                                      ];
                                                      const nextSteps = [
                                                        ...(nextSp[spIdx]
                                                          .steps || []),
                                                      ];
                                                      nextSteps[stIdx] =
                                                        e.target.value;
                                                      nextSp[spIdx] = {
                                                        ...nextSp[spIdx],
                                                        steps: nextSteps,
                                                      };
                                                      updateSingleSegment(
                                                        segIdx,
                                                        { subPoints: nextSp },
                                                        sp.id
                                                      );
                                                    }}
                                                    placeholder={`Rincian ${
                                                      stIdx + 1
                                                    })...`}
                                                    className="flex-1 px-3 py-1 rounded-lg text-xs outline-none edufit-card-primary"
                                                  />
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const nextSp = [
                                                        ...(seg.subPoints || []),
                                                      ];
                                                      nextSp[spIdx] = {
                                                        ...nextSp[spIdx],
                                                        steps: (
                                                          nextSp[spIdx].steps ||
                                                          []
                                                        ).filter(
                                                          (_, i) => i !== stIdx
                                                        ),
                                                      };
                                                      updateSingleSegment(
                                                        segIdx,
                                                        { subPoints: nextSp },
                                                        sp.id
                                                      );
                                                    }}
                                                    className="p-1 rounded-lg badge-tint-rose cursor-pointer"
                                                  >
                                                    <X size={12} />
                                                  </button>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                        {isSpPickerOpen && (
                                          <div className="p-2.5 rounded-xl edufit-card-primary border border-sky-500/40 space-y-1.5">
                                            <div className="flex items-center justify-between">
                                              <span className="text-[10px] font-mono font-bold uppercase text-sky-accent">
                                                Pilih Blok untuk Poin{" "}
                                                {sp.code || `#${spIdx + 1}`}:
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setOpenSegmentPickerKey(null)
                                                }
                                                className="text-[10px] font-bold opacity-70 hover:opacity-100 cursor-pointer flex items-center gap-0.5"
                                              >
                                                <X size={11} /> Tutup
                                              </button>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1">
                                              {TOPIC_EMBEDDABLE_BLOCKS.map(
                                                (eb) => (
                                                  <button
                                                    key={eb.type}
                                                    type="button"
                                                    onClick={() =>
                                                      addBlockInsideSubPoint(
                                                        segIdx,
                                                        spIdx,
                                                        eb.type
                                                      )
                                                    }
                                                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer hover:opacity-85 ${eb.badgeClass}`}
                                                  >
                                                    {eb.label}
                                                  </button>
                                                )
                                              )}
                                            </div>
                                          </div>
                                        )}

                                        {Array.isArray(sp.attachedBlocks) &&
                                          sp.attachedBlocks.length > 0 && (
                                            <div className="pl-3 border-l-2 border-sky-500/40 space-y-2.5 pt-2">
                                              {sp.attachedBlocks.map(
                                                (attBlk, attIdx) => {
                                                  const attMeta =
                                                    getBlockTypeMeta(
                                                      attBlk.type
                                                    );
                                                  return (
                                                    <div
                                                      key={attBlk.id}
                                                      onFocusCapture={(e) => {
                                                        e.stopPropagation();
                                                        scrollPreviewToBlock(
                                                          attBlk.id,
                                                          sp.id
                                                        );
                                                      }}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        scrollPreviewToBlock(
                                                          attBlk.id,
                                                          sp.id
                                                        );
                                                      }}
                                                      className="p-3 rounded-xl edufit-card-primary border border-hairline space-y-2.5"
                                                    >
                                                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-hairline">
                                                        <span className="text-[10px] font-mono font-bold uppercase text-sky-accent">
                                                          Blok di Poin{" "}
                                                          {sp.code ||
                                                            `#${spIdx + 1}`}
                                                          : {attMeta.label}
                                                        </span>
                                                        <div className="flex items-center gap-1">
                                                          <button
                                                            type="button"
                                                            onClick={() =>
                                                              moveBlockInsideSubPoint(
                                                                segIdx,
                                                                spIdx,
                                                                attIdx,
                                                                "up"
                                                              )
                                                            }
                                                            disabled={
                                                              attIdx === 0
                                                            }
                                                            className="p-1 rounded disabled:opacity-30 cursor-pointer edufit-surface-subtle"
                                                          >
                                                            <ArrowUp size={11} />
                                                          </button>
                                                          <button
                                                            type="button"
                                                            onClick={() =>
                                                              moveBlockInsideSubPoint(
                                                                segIdx,
                                                                spIdx,
                                                                attIdx,
                                                                "down"
                                                              )
                                                            }
                                                            disabled={
                                                              attIdx ===
                                                              (sp.attachedBlocks
                                                                ?.length || 1) -
                                                                1
                                                            }
                                                            className="p-1 rounded disabled:opacity-30 cursor-pointer edufit-surface-subtle"
                                                          >
                                                            <ArrowDown
                                                              size={11}
                                                            />
                                                          </button>
                                                          <button
                                                            type="button"
                                                            onClick={() =>
                                                              removeBlockInsideSubPoint(
                                                                segIdx,
                                                                spIdx,
                                                                attBlk.id
                                                              )
                                                            }
                                                            className="p-1 rounded badge-tint-rose cursor-pointer"
                                                          >
                                                            <X size={11} />
                                                          </button>
                                                        </div>
                                                      </div>
                                                      {renderBlockFieldsEditor(
                                                        attBlk
                                                      )}
                                                    </div>
                                                  );
                                                }
                                              )}
                                            </div>
                                          )}
                                      </div>
                                    );
                                  })}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextIdx = (
                                        seg.subPoints || []
                                      ).length;
                                      const newSpId = generateId();
                                      const newSp: SubPointItem = {
                                        id: newSpId,
                                        code: formatSubPointLabel(
                                          seg.subPointStyle || "alpha",
                                          nextIdx
                                        ),
                                        title: "",
                                        text: "",
                                        steps: [],
                                        attachedBlocks: [],
                                      };
                                      updateSingleSegment(
                                        segIdx,
                                        {
                                          subPoints: [
                                            ...(seg.subPoints || []),
                                            newSp,
                                          ],
                                        },
                                        newSpId
                                      );
                                    }}
                                    className="text-xs font-bold flex items-center gap-1.5 cursor-pointer text-emerald-accent pt-1"
                                  >
                                    <Plus size={14} /> Tambah Baris Sub-Poin
                                  </button>
                                </div>
                              </div>
                            )}

                            {seg.type === "highlight" && (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap gap-1">
                                    {(
                                      [
                                        {
                                          k: "pemantik",
                                          l: "Pemantik",
                                          defLabel: "PERTANYAAN PEMANTIK",
                                        },
                                        {
                                          k: "tips",
                                          l: "Tips",
                                          defLabel: "TIPS EDUFIT",
                                        },
                                        {
                                          k: "kesimpulan",
                                          l: "Kesimpulan",
                                          defLabel: "KESIMPULAN MATERI",
                                        },
                                        {
                                          k: "peringatan",
                                          l: "Peringatan",
                                          defLabel: "PERHATIAN KESELAMATAN",
                                        },
                                      ] as const
                                    ).map((ht) => (
                                      <button
                                        key={ht.k}
                                        type="button"
                                        onClick={() =>
                                          updateSingleSegment(
                                            segIdx,
                                            {
                                              highlightType: ht.k,
                                              highlightCustomLabel: ht.defLabel,
                                            },
                                            seg.id
                                          )
                                        }
                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                          (seg.highlightType || "tips") === ht.k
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
                                    value={seg.highlightCustomLabel ?? ""}
                                    onChange={(e) =>
                                      updateSingleSegment(
                                        segIdx,
                                        {
                                          highlightCustomLabel: e.target.value,
                                        },
                                        seg.id
                                      )
                                    }
                                    placeholder="Label Atas (Bisa dikosongkan)"
                                    className="w-56 px-3 py-1 rounded-lg text-[11px] font-mono font-bold outline-none edufit-surface-subtle"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={seg.conclusionText ?? ""}
                                  onChange={(e) =>
                                    updateSingleSegment(
                                      segIdx,
                                      { conclusionText: e.target.value },
                                      seg.id
                                    )
                                  }
                                  placeholder="Isi kotak sorotan..."
                                  className="w-full p-2.5 rounded-xl text-xs font-semibold outline-none edufit-surface-subtle resize-y"
                                />
                              </div>
                            )}

                            {seg.type === "embedded_block" &&
                              seg.blockData &&
                              renderBlockFieldsEditor(seg.blockData)}
                          </>
                        )}
                      </div>

                      {renderCollapsibleAddSegmentToolbar(
                        `${block.id}_seg_insert_${segIdx + 1}`,
                        segIdx + 1,
                        segIdx === segments.length - 1
                          ? "Tambah Elemen / Tabel / Blok di Bawah Sub-Topik Ini"
                          : "Sisip Elemen / Blok di Sini"
                      )}
                    </React.Fragment>
                  );
                })}

                {segments.length === 0 && (
                  <div className="p-3 rounded-xl edufit-card-primary border border-dashed border-emerald-500/40">
                    {renderCollapsibleAddSegmentToolbar(
                      `${block.id}_seg_insert_0`,
                      0,
                      "Tambah Elemen Pertama di Sub-Topik Ini"
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      {/* 3. HEADING & PARAGRAPH */}
      {block.type === "heading" && (
        <div className="flex gap-2.5">
          <input
            type="text"
            value={block.headingCode ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { headingCode: e.target.value })
            }
            placeholder="Kode (Opsional)"
            className="w-32 px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
          />
          <input
            type="text"
            value={block.title ?? block.value ?? ""}
            onChange={(e) =>
              updateBlock(block.id, {
                title: e.target.value,
                value: e.target.value,
              })
            }
            placeholder="Ketik sub-judul pembahasan..."
            className="flex-1 px-4 py-2.5 rounded-xl text-base font-bold outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "paragraph" && (
        <textarea
          value={block.value ?? ""}
          onChange={(e) => updateBlock(block.id, { value: e.target.value })}
          rows={4}
          placeholder="Ketik paragraf penjelasan materi di sini..."
          className="w-full p-4 rounded-2xl text-sm sm:text-base leading-relaxed outline-none resize-y edufit-card-primary"
        />
      )}

      {/* 4. LIST / RANGKUMAN */}
      {block.type === "list" && (
        <div className="space-y-3.5">
          <div className="p-3.5 rounded-2xl edufit-card-primary space-y-2 border border-emerald-500/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-emerald-accent flex items-center gap-1.5">
                <ClipboardPaste size={14} /> Tempel Sekaligus dari Word
              </span>
              <button
                type="button"
                onClick={() => {
                  const raw = bulkPasteBuffer[block.id] || "";
                  const parsed = parseBulkListFromText(raw);
                  if (parsed.length > 0) {
                    updateBlock(block.id, {
                      items: [
                        ...(block.items || []).filter(Boolean),
                        ...parsed,
                      ],
                    });
                    setBulkPasteBuffer((prev) => ({ ...prev, [block.id]: "" }));
                    toast.success(`Berhasil memuat ${parsed.length} butir!`);
                  }
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer btn-forest-emerald"
              >
                Impor ke Daftar
              </button>
            </div>
            <textarea
              rows={2}
              value={bulkPasteBuffer[block.id] || ""}
              onChange={(e) =>
                setBulkPasteBuffer({
                  ...bulkPasteBuffer,
                  [block.id]: e.target.value,
                })
              }
              placeholder="Salin seluruh poin rangkuman dari Word lalu tempel di sini..."
              className="w-full p-2.5 rounded-xl text-xs outline-none edufit-surface-subtle resize-y"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul daftar / rangkuman (Bisa dikosongkan)"
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
            {["number", "bullet", "alpha"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateBlock(block.id, { listStyle: st as any })}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  (block.listStyle || "number") === st
                    ? "seg-btn-active"
                    : "edufit-card-primary"
                }`}
              >
                {st === "number"
                  ? "1. Angka"
                  : st === "bullet"
                  ? "Poin •"
                  : "a. Abjad"}
              </button>
            ))}
          </div>

          {(block.items || []).map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs font-bold font-mono w-6 text-center">
                {block.listStyle === "number"
                  ? `${i + 1}.`
                  : block.listStyle === "alpha"
                  ? `${String.fromCharCode(97 + i)}.`
                  : "•"}
              </span>
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...(block.items || [])];
                  next[i] = e.target.value;
                  updateBlock(block.id, { items: next });
                }}
                placeholder={`Butir ke-${i + 1}...`}
                className="flex-1 px-3.5 py-2 rounded-xl text-sm outline-none edufit-card-primary"
              />
              <button
                type="button"
                onClick={() => {
                  if (i === 0) return;
                  const next = [...(block.items || [])];
                  const tmp = next[i];
                  next[i] = next[i - 1];
                  next[i - 1] = tmp;
                  updateBlock(block.id, { items: next });
                }}
                disabled={i === 0}
                className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const arr = block.items || [];
                  if (i >= arr.length - 1) return;
                  const next = [...arr];
                  const tmp = next[i];
                  next[i] = next[i + 1];
                  next[i + 1] = tmp;
                  updateBlock(block.id, { items: next });
                }}
                disabled={i >= (block.items?.length || 1) - 1}
                className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = (block.items || []).filter(
                    (_, idx) => idx !== i
                  );
                  updateBlock(block.id, { items: next });
                }}
                className="p-1.5 rounded-xl badge-tint-rose cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              updateBlock(block.id, { items: [...(block.items || []), ""] })
            }
            className="text-xs font-bold flex items-center gap-1.5 cursor-pointer text-emerald-accent"
          >
            <Plus size={14} /> Tambah Baris Poin
          </button>
        </div>
      )}

      {/* 5. COLLAPSIBLE & FIGURE */}
      {block.type === "collapsible" && (
        <div className="space-y-3">
          <input
            type="text"
            value={block.title ?? ""}
            onChange={(e) => updateBlock(block.id, { title: e.target.value })}
            placeholder="Judul Kotak Lipat (Accordion)..."
            className="w-full px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
          />
          {(block.collapsibleItems || []).map((ci, cIdx) => (
            <div key={cIdx} className="flex gap-2">
              <input
                type="text"
                value={ci.label}
                onChange={(e) => {
                  const next = [...(block.collapsibleItems || [])];
                  next[cIdx].label = e.target.value;
                  updateBlock(block.id, { collapsibleItems: next });
                }}
                placeholder="Sub-judul..."
                className="w-40 px-3 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
              />
              <input
                type="text"
                value={ci.text}
                onChange={(e) => {
                  const next = [...(block.collapsibleItems || [])];
                  next[cIdx].text = e.target.value;
                  updateBlock(block.id, { collapsibleItems: next });
                }}
                placeholder="Isi rincian..."
                className="flex-1 px-3 py-2 rounded-xl text-xs outline-none edufit-card-primary"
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
                className="p-2 rounded-xl badge-tint-rose cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              updateBlock(block.id, {
                collapsibleItems: [
                  ...(block.collapsibleItems || []),
                  { label: "", text: "" },
                ],
              })
            }
            className="text-xs font-bold flex items-center gap-1 cursor-pointer text-emerald-accent"
          >
            <Plus size={13} /> Tambah Item Rincian
          </button>
        </div>
      )}

      {block.type === "figure" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={block.overline ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { overline: e.target.value })
              }
              placeholder="Label Atas (Kosongkan jika tidak perlu)"
              className="px-3.5 py-2 rounded-xl text-xs font-mono font-bold outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Gambar (Kosongkan jika tidak perlu)"
              className="sm:col-span-2 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="cursor-pointer px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 btn-forest-emerald">
              <UploadCloud size={15} />
              <span>Unggah Gambar</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleBlockFigureUpload(block.id, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <input
              type="text"
              value={block.imageUrl ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { imageUrl: e.target.value })
              }
              placeholder="URL Gambar..."
              className="flex-1 px-3.5 py-2 rounded-xl text-xs font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.caption ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { caption: e.target.value })
              }
              placeholder="Keterangan Sumber (Opsional)..."
              className="flex-1 px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
          </div>
        </div>
      )}

      {/* 6. PROSEDUR TES / TEKNIK GERAKAN */}
      {block.type === "procedure" && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl edufit-card-primary">
            <span className="text-xs font-bold font-mono uppercase opacity-65">
              Mode Prosedur:
            </span>
            <div className="flex gap-1">
              {[
                { k: "tkji_test", l: "Mode Prosedur Tes (Tujuan & Alat)" },
                {
                  k: "exercise_tech",
                  l: "Mode Teknik Latihan (Otot & Variasi)",
                },
              ].map((m) => (
                <button
                  key={m.k}
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, { procMode: m.k as any })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    (block.procMode || "tkji_test") === m.k
                      ? "seg-btn-active"
                      : "edufit-surface-subtle"
                  }`}
                >
                  {m.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.procCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { procCode: e.target.value })
              }
              placeholder="Kode (1 / Kosong)"
              className="w-32 px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Nama Gerakan / Butir Tes..."
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="cursor-pointer px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 btn-forest-emerald">
              <UploadCloud size={15} />
              <span>Unggah Poster</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleBlockFigureUpload(block.id, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <input
              type="text"
              value={block.imageUrl ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { imageUrl: e.target.value })
              }
              placeholder="URL Poster Infografis (Opsional)..."
              className="flex-1 px-3.5 py-2 rounded-xl text-xs font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.caption ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { caption: e.target.value })
              }
              placeholder="Sumber Gambar (Kosongkan jika tidak perlu)..."
              className="flex-1 px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
          </div>

          {(block.procMode || "tkji_test") === "tkji_test" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
                <input
                  type="text"
                  value={block.procPurposeLabel ?? "a. Tujuan Pengukuran"}
                  onChange={(e) =>
                    updateBlock(block.id, { procPurposeLabel: e.target.value })
                  }
                  placeholder="Label Tujuan (Bisa dikosongkan)"
                  className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={block.procPurpose ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, { procPurpose: e.target.value })
                  }
                  placeholder="Isi tujuan (Kosongkan untuk sembunyi)..."
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none edufit-card-primary"
                />
              </div>
              <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
                <input
                  type="text"
                  value={block.procToolsLabel ?? "b. Alat & Petugas"}
                  onChange={(e) =>
                    updateBlock(block.id, { procToolsLabel: e.target.value })
                  }
                  placeholder="Label Alat (Bisa dikosongkan)"
                  className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={block.procTools ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, { procTools: e.target.value })
                  }
                  placeholder="Isi alat & petugas (Kosongkan untuk sembunyi)..."
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none edufit-card-primary"
                />
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={
                  block.procMusclesLabel ?? "Kelompok Otot Utama yang Bekerja"
                }
                onChange={(e) =>
                  updateBlock(block.id, { procMusclesLabel: e.target.value })
                }
                placeholder="Label Kelompok Otot (Bisa dikosongkan)"
                className="w-full sm:w-72 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase outline-none edufit-card-primary"
              />
              <input
                type="text"
                value={block.procMuscles ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { procMuscles: e.target.value })
                }
                placeholder="Isi kelompok otot..."
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold outline-none edufit-card-primary"
              />
            </div>
          )}

          <div className="space-y-2">
            <input
              type="text"
              value={block.procStepsHeader ?? "Tahapan Pelaksanaan:"}
              onChange={(e) =>
                updateBlock(block.id, { procStepsHeader: e.target.value })
              }
              placeholder="Judul Pengantar Tahapan (Kosongkan jika tidak perlu)"
              className="w-full sm:w-72 px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-card-primary"
            />
            {(block.procSteps || []).map((st, sIdx) => (
              <div key={sIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const next = [...(block.procSteps || [])];
                    next[sIdx].label = e.target.value;
                    updateBlock(block.id, { procSteps: next });
                  }}
                  placeholder="Label Tahap (Bisa kosong)"
                  className="w-40 px-3 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={st.text}
                  onChange={(e) => {
                    const next = [...(block.procSteps || [])];
                    next[sIdx].text = e.target.value;
                    updateBlock(block.id, { procSteps: next });
                  }}
                  placeholder="Rincian pelaksanaan..."
                  className="flex-1 px-3 py-2 rounded-xl text-xs outline-none edufit-card-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (sIdx === 0) return;
                    const next = [...(block.procSteps || [])];
                    const tmp = next[sIdx];
                    next[sIdx] = next[sIdx - 1];
                    next[sIdx - 1] = tmp;
                    updateBlock(block.id, { procSteps: next });
                  }}
                  disabled={sIdx === 0}
                  className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const arr = block.procSteps || [];
                    if (sIdx >= arr.length - 1) return;
                    const next = [...arr];
                    const tmp = next[sIdx];
                    next[sIdx] = next[sIdx + 1];
                    next[sIdx + 1] = tmp;
                    updateBlock(block.id, { procSteps: next });
                  }}
                  disabled={sIdx >= (block.procSteps?.length || 1) - 1}
                  className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer edufit-card-primary"
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      procSteps: (block.procSteps || []).filter(
                        (_, i) => i !== sIdx
                      ),
                    })
                  }
                  className="p-1.5 rounded-xl badge-tint-rose cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateBlock(block.id, {
                  procSteps: [
                    ...(block.procSteps || []),
                    { label: "", text: "" },
                  ],
                })
              }
              className="text-xs font-bold flex items-center gap-1.5 cursor-pointer text-emerald-accent"
            >
              <Plus size={14} /> Tambah Tahap Pelaksanaan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={
                  block.procMistakesLabel ?? "Kesalahan yang Perlu Dihindari:"
                }
                onChange={(e) =>
                  updateBlock(block.id, { procMistakesLabel: e.target.value })
                }
                placeholder="Label Kesalahan (Bisa dikosongkan)"
                className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase text-rose-500 outline-none edufit-card-primary"
              />
              <input
                type="text"
                value={block.procMistakes ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { procMistakes: e.target.value })
                }
                placeholder="Isi kesalahan (Kosongkan jika tidak perlu)..."
                className="w-full px-3 py-2 rounded-lg text-xs outline-none edufit-card-primary"
              />
            </div>

            <div className="p-3 rounded-xl edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.procHighlightNote ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { procHighlightNote: e.target.value })
                }
                placeholder="Catatan Penting / Rumus Singkat (Kosongkan jika tidak perlu)..."
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold outline-none edufit-card-primary"
              />
              {block.procMode === "exercise_tech" && (
                <input
                  type="text"
                  value={block.procBeginnerVariations ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, {
                      procBeginnerVariations: e.target.value,
                    })
                  }
                  placeholder="Variasi untuk Pemula (Kosongkan jika tidak perlu)..."
                  className="w-full px-3 py-2 rounded-lg text-xs outline-none edufit-card-primary"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 7. TABEL DATA */}
      {block.type === "table" && (
        <div className="space-y-3.5">
          <div className="p-3 rounded-2xl edufit-card-primary space-y-2 border border-emerald-500/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono uppercase text-emerald-accent flex items-center gap-1.5">
                <ClipboardPaste size={14} /> Tempel Tabel dari Word (Tab / |)
              </span>
              <button
                type="button"
                onClick={() => {
                  const raw = bulkPasteBuffer[block.id] || "";
                  const parsed = parseBulkTableFromText(raw);
                  if (parsed && parsed.headers.length > 0) {
                    const variants = [...(block.tableVariants || [])];
                    variants[0].headers = parsed.headers;
                    variants[0].rows = parsed.rows;
                    updateBlock(block.id, { tableVariants: variants });
                    setBulkPasteBuffer((prev) => ({ ...prev, [block.id]: "" }));
                    toast.success(`Tabel dimuat (${parsed.rows.length} baris)`);
                  }
                }}
                className="px-3 py-1 rounded-xl text-xs font-bold cursor-pointer btn-forest-emerald"
              >
                Impor Tabel
              </button>
            </div>
            <textarea
              rows={2}
              value={bulkPasteBuffer[block.id] || ""}
              onChange={(e) =>
                setBulkPasteBuffer({
                  ...bulkPasteBuffer,
                  [block.id]: e.target.value,
                })
              }
              placeholder="Salin tabel dari Word lalu tempel di sini..."
              className="w-full p-2 rounded-xl text-xs outline-none edufit-surface-subtle resize-y font-mono"
            />
          </div>

          <div className="p-2.5 rounded-xl edufit-card-primary flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold font-mono uppercase opacity-65">
              Preset Tabel:
            </span>
            <button
              type="button"
              onClick={() =>
                applyBlockQuickPreset(block.id, "table_tkji_norma")
              }
              className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-emerald"
            >
              Norma TKJI (Putra & Putri)
            </button>
            <button
              type="button"
              onClick={() =>
                applyBlockQuickPreset(block.id, "table_klasifikasi_tkji")
              }
              className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-amber"
            >
              Klasifikasi Nilai (BS–KS)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={block.tableTitle ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { tableTitle: e.target.value })
              }
              placeholder="Judul Tabel (Kosongkan jika tidak perlu)..."
              className="px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.tableDescription ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { tableDescription: e.target.value })
              }
              placeholder="Deskripsi pengantar tabel (Opsional)..."
              className="px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer px-3.5 py-2 rounded-xl edufit-card-primary">
            <input
              type="checkbox"
              checked={Boolean(block.hasCategoryFilter)}
              onChange={(e) => {
                const checked = e.target.checked;
                const variants = [...(block.tableVariants || [])];
                if (checked && variants.length === 1) {
                  variants[0].label = "Putra";
                  variants.push({
                    id: generateId(),
                    label: "Putri",
                    headers: [...variants[0].headers],
                    rows: variants[0].rows.map((r) => [...r]),
                    summaryText: "",
                    summaryBadge: "",
                  });
                }
                updateBlock(block.id, {
                  hasCategoryFilter: checked,
                  tableVariants: variants,
                });
              }}
            />
            Aktifkan Tab Kategori (Misal: Putra & Putri)
          </label>

          {(block.tableVariants || []).map((variant, vIdx) => (
            <div
              key={variant.id}
              className="p-3.5 rounded-xl space-y-3 edufit-card-primary"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {block.hasCategoryFilter ? (
                  <input
                    type="text"
                    value={variant.label}
                    onChange={(e) => {
                      const next = [...(block.tableVariants || [])];
                      next[vIdx].label = e.target.value;
                      updateBlock(block.id, { tableVariants: next });
                    }}
                    placeholder="Nama Tab"
                    className="px-3 py-1 rounded-lg text-xs font-bold edufit-surface-subtle outline-none"
                  />
                ) : (
                  <span className="text-xs font-bold">Data Tabel:</span>
                )}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...(block.tableVariants || [])];
                      next[vIdx].headers.push(
                        `Kolom ${next[vIdx].headers.length + 1}`
                      );
                      next[vIdx].rows = next[vIdx].rows.map((r) => [...r, ""]);
                      updateBlock(block.id, { tableVariants: next });
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-emerald"
                  >
                    + Kolom
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...(block.tableVariants || [])];
                      if (next[vIdx].headers.length <= 1) return;
                      next[vIdx].headers.pop();
                      next[vIdx].rows = next[vIdx].rows.map((r) =>
                        r.slice(0, -1)
                      );
                      updateBlock(block.id, { tableVariants: next });
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-rose"
                  >
                    - Kolom
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...(block.tableVariants || [])];
                      next[vIdx].rows.push(
                        new Array(next[vIdx].headers.length).fill("")
                      );
                      updateBlock(block.id, { tableVariants: next });
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-sky"
                  >
                    + Baris
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr>
                      {variant.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="p-2 border border-hairline bg-black/5"
                        >
                          <input
                            type="text"
                            value={h}
                            onChange={(e) => {
                              const next = [...(block.tableVariants || [])];
                              next[vIdx].headers[hIdx] = e.target.value;
                              updateBlock(block.id, { tableVariants: next });
                            }}
                            className="w-full font-bold bg-transparent outline-none"
                          />
                        </th>
                      ))}
                      <th className="w-8 border border-hairline bg-black/5" />
                    </tr>
                  </thead>
                  <tbody>
                    {variant.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="p-2 border border-hairline">
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) => {
                                const next = [...(block.tableVariants || [])];
                                next[vIdx].rows[rIdx][cIdx] = e.target.value;
                                updateBlock(block.id, { tableVariants: next });
                              }}
                              className="w-full bg-transparent outline-none"
                            />
                          </td>
                        ))}
                        <td className="p-1 border border-hairline text-center">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...(block.tableVariants || [])];
                              next[vIdx].rows = next[vIdx].rows.filter(
                                (_, i) => i !== rIdx
                              );
                              updateBlock(block.id, { tableVariants: next });
                            }}
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Hapus Baris"
                          >
                            <X size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <input
                  type="text"
                  value={variant.summaryText ?? ""}
                  onChange={(e) => {
                    const next = [...(block.tableVariants || [])];
                    next[vIdx].summaryText = e.target.value;
                    updateBlock(block.id, { tableVariants: next });
                  }}
                  placeholder="Teks Bar Ringkasan Bawah (Kosongkan jika tidak perlu)..."
                  className="px-3 py-1.5 rounded-lg text-xs font-mono outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={variant.summaryBadge ?? ""}
                  onChange={(e) => {
                    const next = [...(block.tableVariants || [])];
                    next[vIdx].summaryBadge = e.target.value;
                    updateBlock(block.id, { tableVariants: next });
                  }}
                  placeholder="Badge Kanan Bar Ringkasan (Kosongkan jika tidak perlu)..."
                  className="px-3 py-1.5 rounded-lg text-xs font-mono outline-none edufit-surface-subtle"
                />
              </div>
            </div>
          ))}

          <input
            type="text"
            value={block.tableFootnote ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { tableFootnote: e.target.value })
            }
            placeholder="Catatan kaki di bawah tabel (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {/* 8. BLOK RUMUS (100% KUSTOMISABLE) */}
      {block.type === "formula" && (
        <div className="space-y-3.5">
          <div className="p-3 rounded-xl edufit-card-primary flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold font-mono uppercase opacity-65 mr-1">
                Isi Cepat:
              </span>
              <button
                type="button"
                onClick={() => applyBlockQuickPreset(block.id, "formula_imt")}
                className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-emerald"
              >
                Preset IMT (Pecahan)
              </button>
              <button
                type="button"
                onClick={() =>
                  applyBlockQuickPreset(block.id, "formula_loncat")
                }
                className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-sky"
              >
                Preset Loncat Tegak (1 Baris)
              </button>
              <button
                type="button"
                onClick={() => applyBlockQuickPreset(block.id, "formula_clear")}
                className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer badge-tint-rose"
              >
                Kosongkan Semua Teks Rumus
              </button>
            </div>

            <div className="flex gap-1">
              {[
                { k: "fraction", l: "Mode Pecahan (Atas/Bawah)" },
                { k: "linear", l: "Mode Satu Baris Bebas" },
              ].map((m) => (
                <button
                  key={m.k}
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, { formulaMode: m.k as any })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    (block.formulaMode || "fraction") === m.k
                      ? "seg-btn-active"
                      : "edufit-surface-subtle"
                  }`}
                >
                  {m.l}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                Label Kecil Atas (Bisa Dikosongkan)
              </label>
              <input
                type="text"
                value={block.overline ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { overline: e.target.value })
                }
                placeholder="Kosongkan jika tidak perlu..."
                className="w-full px-3.5 py-2 rounded-xl text-xs font-mono font-bold outline-none edufit-card-primary"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                Judul Rumus (Bisa Dikosongkan)
              </label>
              <input
                type="text"
                value={block.title ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { title: e.target.value })
                }
                placeholder="Ketik judul rumus atau kosongkan..."
                className="w-full px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
              />
            </div>
          </div>

          {(block.formulaMode || "fraction") === "fraction" ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                  Sisi Kiri (=)
                </label>
                <input
                  type="text"
                  value={block.formulaLeft ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, { formulaLeft: e.target.value })
                  }
                  placeholder="Cth: IMT (Bisa kosong)"
                  className="w-full px-3.5 py-2 rounded-xl text-sm font-mono font-bold outline-none edufit-card-primary"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                  Pembilang (Atas)
                </label>
                <input
                  type="text"
                  value={block.formulaNumerator ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, { formulaNumerator: e.target.value })
                  }
                  placeholder="Bagian atas pecahan..."
                  className="w-full px-3.5 py-2 rounded-xl text-sm font-mono outline-none edufit-card-primary"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                  Penyebut (Bawah)
                </label>
                <input
                  type="text"
                  value={block.formulaDenominator ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, {
                      formulaDenominator: e.target.value,
                    })
                  }
                  placeholder="Bagian bawah pecahan..."
                  className="w-full px-3.5 py-2 rounded-xl text-sm font-mono outline-none edufit-card-primary"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                Teks Rumus Satu Baris (Bebas Diisi)
              </label>
              <input
                type="text"
                value={block.formulaLinearExpr ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { formulaLinearExpr: e.target.value })
                }
                placeholder="Cth: HRmaks = 220 − Usia"
                className="w-full px-4 py-2.5 rounded-xl text-sm font-mono font-bold outline-none edufit-card-primary"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
              Catatan Penjelasan Rumus (Kosongkan jika tidak perlu)
            </label>
            <input
              type="text"
              value={block.formulaNote ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { formulaNote: e.target.value })
              }
              placeholder="Kosongkan jika tidak memerlukan catatan penjelasan..."
              className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
          </div>

          <div className="p-3.5 rounded-xl edufit-card-primary space-y-2.5 border border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={block.formulaCaseTitle ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { formulaCaseTitle: e.target.value })
                }
                placeholder="Judul Contoh / Simulasi Perhitungan (Kosongkan jika tidak perlu)"
                className="flex-1 px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-surface-subtle"
              />
              {(block.formulaSteps || []).length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      formulaCaseTitle: "",
                      formulaSteps: [],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold badge-tint-rose cursor-pointer"
                >
                  Hapus Semua Langkah
                </button>
              )}
            </div>

            {(block.formulaSteps || []).map((st, sIdx) => (
              <div key={sIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const next = [...(block.formulaSteps || [])];
                    next[sIdx] = { ...next[sIdx], label: e.target.value };
                    updateBlock(block.id, { formulaSteps: next });
                  }}
                  placeholder="Label langkah (Bisa kosong)"
                  className="w-44 px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={st.expression}
                  onChange={(e) => {
                    const next = [...(block.formulaSteps || [])];
                    next[sIdx] = { ...next[sIdx], expression: e.target.value };
                    updateBlock(block.id, { formulaSteps: next });
                  }}
                  placeholder="Perhitungan (Cth: 28 × 4 = 112 bpm)"
                  className="flex-1 px-3 py-1.5 rounded-lg text-xs font-mono outline-none edufit-surface-subtle"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      formulaSteps: (block.formulaSteps || []).filter(
                        (_, i) => i !== sIdx
                      ),
                    })
                  }
                  className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                updateBlock(block.id, {
                  formulaSteps: [
                    ...(block.formulaSteps || []),
                    { label: "", expression: "" },
                  ],
                })
              }
              className="text-xs font-bold flex items-center gap-1 cursor-pointer text-emerald-accent"
            >
              <Plus size={13} /> Tambah Langkah Perhitungan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                Hasil Akhir (Kosongkan jika tidak perlu)
              </label>
              <input
                type="text"
                value={block.formulaResult ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { formulaResult: e.target.value })
                }
                placeholder="Cth: IMT = 23,5 kg/m² (Atau kosongkan)"
                className="w-full px-3.5 py-2 rounded-xl text-xs font-mono font-bold outline-none edufit-card-primary"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase opacity-65 block mb-1">
                Lencana Kategori Kanan (Kosongkan jika tidak perlu)
              </label>
              <input
                type="text"
                value={block.formulaCategoryBadge ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, {
                    formulaCategoryBadge: e.target.value,
                  })
                }
                placeholder="Cth: NORMAL (Atau kosongkan)"
                className="w-full px-3.5 py-2 rounded-xl text-xs font-mono font-bold outline-none edufit-card-primary"
              />
            </div>
          </div>
        </div>
      )}

      {/* 9. STUDI KASUS, AKTIVITAS, SIMULATOR, REFLEKSI, KUIS & GLOSARIUM */}
      {block.type === "case_study" && (
        <div className="space-y-3.5">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Studi Kasus..."
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={block.subtitle ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { subtitle: e.target.value })
              }
              placeholder="Kalimat pengantar (Opsional)..."
              className="px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.caseSubjectALabel ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { caseSubjectALabel: e.target.value })
              }
              placeholder="Nama Subjek 1 (Cth: Siswa A)"
              className="px-3.5 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.caseSubjectBLabel ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { caseSubjectBLabel: e.target.value })
              }
              placeholder="Nama Subjek 2 (Cth: Siswa B)"
              className="px-3.5 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
            />
          </div>

          <div className="space-y-2">
            {(block.caseRows || []).map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={row.aspect}
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[rIdx].aspect = e.target.value;
                    updateBlock(block.id, { caseRows: next });
                  }}
                  placeholder="Aspek"
                  className="col-span-4 px-3 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={row.subjectA}
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[rIdx].subjectA = e.target.value;
                    updateBlock(block.id, { caseRows: next });
                  }}
                  placeholder="Data Subjek 1"
                  className="col-span-3 px-3 py-2 rounded-xl text-xs font-mono outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={row.subjectB}
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[rIdx].subjectB = e.target.value;
                    updateBlock(block.id, { caseRows: next });
                  }}
                  placeholder="Data Subjek 2"
                  className="col-span-4 px-3 py-2 rounded-xl text-xs font-mono outline-none edufit-card-primary"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      caseRows: (block.caseRows || []).filter(
                        (_, i) => i !== rIdx
                      ),
                    })
                  }
                  className="col-span-1 p-2 rounded-xl badge-tint-rose flex justify-center cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateBlock(block.id, {
                  caseRows: [
                    ...(block.caseRows || []),
                    { aspect: "", subjectA: "", subjectB: "" },
                  ],
                })
              }
              className="text-xs font-bold flex items-center gap-1 cursor-pointer text-emerald-accent"
            >
              <Plus size={13} /> Tambah Baris Perbandingan
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-hairline">
            <input
              type="text"
              value={block.caseAnalysisTitle ?? "1. Analisis Data"}
              onChange={(e) =>
                updateBlock(block.id, { caseAnalysisTitle: e.target.value })
              }
              placeholder="Judul Bagian Analisis (Bisa dikosongkan)"
              className="w-64 px-3 py-1 rounded-lg text-xs font-bold outline-none edufit-card-primary"
            />
            {(block.caseAnalysisPoints || []).map((pt, aIdx) => (
              <div key={aIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={pt}
                  onChange={(e) => {
                    const next = [...(block.caseAnalysisPoints || [])];
                    next[aIdx] = e.target.value;
                    updateBlock(block.id, { caseAnalysisPoints: next });
                  }}
                  placeholder="Poin analisis..."
                  className="flex-1 px-3 py-1.5 rounded-xl text-xs outline-none edufit-card-primary"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, {
                      caseAnalysisPoints: (
                        block.caseAnalysisPoints || []
                      ).filter((_, i) => i !== aIdx),
                    })
                  }
                  className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateBlock(block.id, {
                  caseAnalysisPoints: [...(block.caseAnalysisPoints || []), ""],
                })
              }
              className="text-xs font-bold flex items-center gap-1 cursor-pointer text-emerald-accent"
            >
              <Plus size={13} /> Tambah Poin Analisis
            </button>
          </div>

          <input
            type="text"
            value={block.caseKeyTakeaway ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { caseKeyTakeaway: e.target.value })
            }
            placeholder="Kesimpulan / Pelajaran Utama (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs font-semibold outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "learning_activity" && (
        <div className="space-y-3">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Aktivitas (Bisa dikosongkan)"
              className="flex-1 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl edufit-card-primary space-y-2">
              <input
                type="text"
                value={block.activityOptionATitle ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, {
                    activityOptionATitle: e.target.value,
                  })
                }
                placeholder="Judul Opsi A (Bisa dikosongkan)"
                className="w-full px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-surface-subtle"
              />
              <textarea
                rows={2}
                value={block.activityOptionAText ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { activityOptionAText: e.target.value })
                }
                placeholder="Isi kegiatan Pilihan A (Kosongkan untuk sembunyi)..."
                className="w-full p-2.5 rounded-lg text-xs outline-none edufit-surface-subtle"
              />
            </div>
            <div className="p-3 rounded-xl edufit-card-primary space-y-2">
              <input
                type="text"
                value={block.activityOptionBTitle ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, {
                    activityOptionBTitle: e.target.value,
                  })
                }
                placeholder="Judul Opsi B (Bisa dikosongkan)"
                className="w-full px-3 py-1.5 rounded-lg text-xs font-bold outline-none edufit-surface-subtle"
              />
              <textarea
                rows={2}
                value={block.activityOptionBText ?? ""}
                onChange={(e) =>
                  updateBlock(block.id, { activityOptionBText: e.target.value })
                }
                placeholder="Isi kegiatan Pilihan B (Kosongkan untuk sembunyi)..."
                className="w-full p-2.5 rounded-lg text-xs outline-none edufit-surface-subtle"
              />
            </div>
          </div>
          <input
            type="text"
            value={block.activityNote ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { activityNote: e.target.value })
            }
            placeholder="Catatan bawah aktivitas (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "fitt_simulator" && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={block.overline ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { overline: e.target.value })
              }
              placeholder="Label Atas (Opsional)"
              className="px-3 py-2 rounded-xl text-xs font-mono font-bold outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Simulator FITT"
              className="sm:col-span-2 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>
          <input
            type="text"
            value={block.fittDisclaimer ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { fittDisclaimer: e.target.value })
            }
            placeholder="Catatan kaki simulator (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "tempo_simulator" && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={block.simulatorTitle ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { simulatorTitle: e.target.value })
            }
            placeholder="Judul Grafik Progresi..."
            className="w-full px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
          />
          <input
            type="text"
            value={block.simulatorFootnote ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { simulatorFootnote: e.target.value })
            }
            placeholder="Catatan kaki grafik (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "reflection" && (
        <div className="space-y-3">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Bagian Refleksi (Bisa dikosongkan)"
              className="flex-1 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>
          <textarea
            rows={3}
            value={block.reflectionPrompt ?? ""}
            onChange={(e) => {
              const text = e.target.value;
              updateBlock(block.id, { reflectionPrompt: text, value: text });
              setTriggerQuestion(text);
            }}
            placeholder="Pertanyaan refleksi pemahaman siswa..."
            className="w-full p-3.5 rounded-2xl text-sm font-semibold leading-relaxed outline-none resize-y edufit-card-primary border border-rose-500/30"
          />
          <input
            type="text"
            value={block.reflectionGuide ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { reflectionGuide: e.target.value })
            }
            placeholder="Panduan Refleksi (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "video" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={block.title ?? ""}
            onChange={(e) => updateBlock(block.id, { title: e.target.value })}
            placeholder="Judul Video (Opsional)"
            className="px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
          />
          <input
            type="text"
            value={block.videoUrl ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { videoUrl: e.target.value })
            }
            placeholder="URL YouTube (https://www.youtube.com/watch?v=...)"
            className="px-3.5 py-2 rounded-xl text-xs font-mono outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "callout" && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={block.title ?? ""}
            onChange={(e) => updateBlock(block.id, { title: e.target.value })}
            placeholder="Judul Kotak Sorotan (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
          />
          <textarea
            rows={2}
            value={block.value ?? ""}
            onChange={(e) => updateBlock(block.id, { value: e.target.value })}
            placeholder="Isi kotak sorotan..."
            className="w-full p-3 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "quiz" && (
        <div className="space-y-3">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Kuis Formatif (Bisa dikosongkan)"
              className="flex-1 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>
          <input
            type="text"
            value={block.question ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { question: e.target.value })
            }
            placeholder="Pertanyaan Kuis Formatif..."
            className="w-full px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(block.options || []).map((opt, oIdx) => (
              <div key={opt.key} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(block.id, { correctOption: opt.key })
                  }
                  className={`w-8 h-8 rounded-xl text-xs font-bold font-mono shrink-0 cursor-pointer ${
                    block.correctOption === opt.key
                      ? "seg-btn-active"
                      : "edufit-card-primary opacity-70"
                  }`}
                >
                  {opt.key}
                </button>
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => {
                    const next = [...(block.options || [])];
                    next[oIdx].text = e.target.value;
                    updateBlock(block.id, { options: next });
                  }}
                  placeholder={`Pilihan ${opt.key}...`}
                  className="w-full px-3 py-1.5 rounded-xl text-xs outline-none edufit-card-primary"
                />
              </div>
            ))}
          </div>
          <input
            type="text"
            value={block.explanation ?? ""}
            onChange={(e) =>
              updateBlock(block.id, { explanation: e.target.value })
            }
            placeholder="Penjelasan kunci jawaban (Kosongkan jika tidak perlu)..."
            className="w-full px-3.5 py-2 rounded-xl text-xs outline-none edufit-card-primary"
          />
        </div>
      )}

      {block.type === "glossary" && (
        <div className="space-y-3">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={block.headingCode ?? ""}
              onChange={(e) =>
                updateBlock(block.id, { headingCode: e.target.value })
              }
              placeholder="Kode (Opsional)"
              className="w-28 px-3.5 py-2 rounded-xl text-sm font-bold font-mono outline-none edufit-card-primary"
            />
            <input
              type="text"
              value={block.title ?? ""}
              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
              placeholder="Judul Glosarium (Bisa dikosongkan)"
              className="flex-1 px-3.5 py-2 rounded-xl text-sm font-bold outline-none edufit-card-primary"
            />
          </div>

          <div className="p-3 rounded-2xl edufit-card-primary space-y-2 border border-emerald-500/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold font-mono uppercase text-emerald-accent flex items-center gap-1.5">
                <ClipboardPaste size={13} /> Tempel Glosarium dari Word
              </span>
              <button
                type="button"
                onClick={() => {
                  const raw = bulkPasteBuffer[block.id] || "";
                  const parsed = parseBulkGlossaryFromText(raw);
                  if (parsed.length > 0) {
                    updateBlock(block.id, {
                      glossaryItems: [
                        ...(block.glossaryItems || []).filter((g) =>
                          g.term.trim()
                        ),
                        ...parsed,
                      ],
                    });
                    setBulkPasteBuffer((prev) => ({ ...prev, [block.id]: "" }));
                    toast.success(`Berhasil memuat ${parsed.length} istilah!`);
                  }
                }}
                className="px-3 py-1 rounded-xl text-xs font-bold cursor-pointer btn-forest-emerald"
              >
                Impor Glosarium
              </button>
            </div>
            <textarea
              rows={2}
              value={bulkPasteBuffer[block.id] || ""}
              onChange={(e) =>
                setBulkPasteBuffer({
                  ...bulkPasteBuffer,
                  [block.id]: e.target.value,
                })
              }
              placeholder="Salin daftar istilah | pengertian dari Word lalu tempel di sini..."
              className="w-full p-2 rounded-xl text-xs outline-none edufit-surface-subtle resize-y font-mono"
            />
          </div>

          <div className="space-y-2">
            {(block.glossaryItems || []).map((gi, gIdx) => (
              <div key={gIdx} className="flex gap-2">
                <input
                  type="text"
                  value={gi.term}
                  onChange={(e) => {
                    const next = [...(block.glossaryItems || [])];
                    next[gIdx].term = e.target.value;
                    updateBlock(block.id, { glossaryItems: next });
                  }}
                  placeholder="Istilah..."
                  className="w-40 px-3 py-2 rounded-xl text-xs font-bold outline-none edufit-card-primary"
                />
                <input
                  type="text"
                  value={gi.definition}
                  onChange={(e) => {
                    const next = [...(block.glossaryItems || [])];
                    next[gIdx].definition = e.target.value;
                    updateBlock(block.id, { glossaryItems: next });
                  }}
                  placeholder="Pengertian..."
                  className="flex-1 px-3 py-2 rounded-xl text-xs outline-none edufit-card-primary"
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
                  className="p-2 rounded-xl badge-tint-rose cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateBlock(block.id, {
                  glossaryItems: [
                    ...(block.glossaryItems || []),
                    { term: "", definition: "" },
                  ],
                })
              }
              className="text-xs font-bold flex items-center gap-1 cursor-pointer text-emerald-accent"
            >
              <Plus size={13} /> Tambah Istilah
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (viewMode === "form") {
    const allCollapsed =
      contentBlocks.length > 0 &&
      contentBlocks.every((b) => Boolean(collapsedBlocks[b.id]));
    const totalAllBlocks = countTotalBlocksRecursive(contentBlocks);

    return (
      <div className="edufit-admin-theme w-full pt-2 pb-20 relative">
        {renderDynamicIsland()}

        {/* HEADER ATAS PENYUSUN MATERI */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-5 pb-5 mb-6 border-b border-hairline relative z-20">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-all hover:scale-[1.02] cursor-pointer edufit-card-primary"
              >
                <ArrowLeft size={15} /> Daftar Materi
              </button>

              <div className="flex items-center p-1 rounded-2xl edufit-surface-subtle">
                {[
                  { key: "editor", icon: Edit3, label: "Penyusun" },
                  { key: "split", icon: Columns, label: "Layar Terbagi" },
                  { key: "preview", icon: Eye, label: "Pratinjau" },
                ].map((m) => {
                  const IconC = m.icon;
                  const active = workspaceLayout === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setWorkspaceLayout(m.key as any)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                        active ? "seg-btn-active" : "seg-btn-idle"
                      }`}
                    >
                      <IconC size={13} /> {m.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl edufit-surface-subtle">
                <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase text-emerald-accent flex items-center gap-1">
                  <Sparkles size={12} /> Isi Unit:
                </span>
                {([1, 2, 3, 4, 5, 6] as const).map((uNum) => (
                  <button
                    key={uNum}
                    type="button"
                    onClick={() => applyUnitStructuralPreset(uNum)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold font-mono cursor-pointer transition-all edufit-card-primary hover:scale-105"
                    title={`Isi otomatis materi Unit ${uNum} Kelas X`}
                  >
                    Unit {uNum}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsWordImporterOpen(!isWordImporterOpen)}
                className="px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer badge-tint-emerald"
              >
                <FileText size={14} /> Impor Word
              </button>
            </div>

            <h1 className="text-2xl sm:text-4xl font-light tracking-tight leading-tight">
              {editingId ? "Edit" : "Susun"}{" "}
              <span className="font-semibold">
                {unitName || "Modul Pembelajaran"}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="flex items-center gap-5">
              <div>
                <div className="text-3xl sm:text-4xl font-light font-mono tracking-tighter leading-none">
                  {totalAllBlocks}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest opacity-60 mt-1">
                  Bagian
                </div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-light font-mono tracking-tighter leading-none text-emerald-accent">
                  ~{estimatedReadMinutes}m
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest opacity-60 mt-1">
                  Estimasi Baca
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-7 py-3.5 font-bold text-xs uppercase tracking-widest rounded-2xl shadow-md cursor-pointer transition-transform hover:scale-[1.02] btn-forest-emerald"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Modul"}
            </button>
          </div>
        </div>

        {/* PANEL WORD IMPORTER */}
        <AnimatePresence>
          {isWordImporterOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-6 rounded-[2rem] edufit-card-secondary border border-emerald-500/40 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-bold uppercase text-emerald-accent block">
                    SMART WORD DOCUMENT PARSER
                  </span>
                  <h3 className="text-lg font-bold">
                    Tempel Isi File Word Sekaligus
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWordImporterOpen(false)}
                  className="p-2 rounded-xl edufit-card-primary cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <textarea
                rows={6}
                value={rawWordDocumentText}
                onChange={(e) => setRawWordDocumentText(e.target.value)}
                placeholder="Tempel seluruh isi teks dari dokumen Microsoft Word di sini..."
                className="w-full p-4 rounded-2xl text-xs font-mono outline-none edufit-card-primary resize-y"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsWordImporterOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold edufit-card-primary cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSmartWordDocumentImport}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold btn-forest-emerald cursor-pointer"
                >
                  Proses & Isi Materi
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* WORKSPACE SPLIT-SCREEN */}
        <div
          className={`grid gap-6 items-start relative ${
            workspaceLayout === "split"
              ? "grid-cols-1 lg:grid-cols-12"
              : "grid-cols-1"
          }`}
        >
          {workspaceLayout !== "preview" && (
            <form
              onSubmit={handleSubmit}
              className={`${
                workspaceLayout === "split" ? "lg:col-span-7" : "w-full"
              } rounded-[2rem] p-5 sm:p-8 space-y-8 edufit-card-primary`}
            >
              {/* IDENTITAS UTAMA */}
              <div ref={identitasCardRef} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                  <h3 className="text-xl sm:text-2xl font-light tracking-tight">
                    Judul Unit, Sampul &{" "}
                    <span className="font-semibold">Refleksi</span>
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setActiveGrade(g)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold font-mono cursor-pointer ${
                          activeGrade === g
                            ? "seg-btn-active"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        Kelas {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-widest opacity-65 block mb-2">
                    Judul Unit Materi *
                  </label>
                  <input
                    required
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    type="text"
                    placeholder="Contoh: Unit 1: Konsep Dasar Kebugaran Jasmani..."
                    className="w-full bg-transparent py-3 text-lg sm:text-2xl font-medium tracking-tight outline-none edufit-underline-select"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold uppercase tracking-widest opacity-80">
                        Gambar Sampul Unit (Format 4:3) *
                      </label>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold font-mono uppercase ${
                          imageUrl.trim()
                            ? "badge-tint-emerald"
                            : "badge-tint-rose"
                        }`}
                      >
                        {imageUrl.trim() ? "TERPASANG" : "WAJIB DIISI"}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      ref={heroFileInputRef}
                      onChange={handleHeroImageUpload}
                      className="hidden"
                    />
                    {imageUrl ? (
                      <div className="relative w-full aspect-[4/3] rounded-2xl border border-hairline overflow-hidden group">
                        <img
                          src={imageUrl}
                          alt="Sampul"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => heroFileInputRef.current?.click()}
                            className="px-4 py-2 bg-white text-black rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Ganti
                          </button>
                          <button
                            type="button"
                            onClick={() => setImageUrl("")}
                            className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer badge-tint-rose"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => heroFileInputRef.current?.click()}
                        disabled={isUploadingHero}
                        className="w-full aspect-[4/3] flex flex-col items-center justify-center border-2 border-dashed border-emerald-500/50 rounded-2xl cursor-pointer hover:opacity-80 edufit-surface-subtle"
                      >
                        <UploadCloud className="w-8 h-8 mb-2 text-emerald-accent" />
                        <span className="text-sm font-bold">
                          {isUploadingHero
                            ? "Mengunggah..."
                            : "Klik untuk Unggah Sampul"}
                        </span>
                      </button>
                    )}
                    <input
                      type="url"
                      value={imageUrl.startsWith("data:image") ? "" : imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar (https://...)"
                      className="w-full mt-2.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-mono outline-none edufit-surface-subtle"
                    />
                  </div>

                  <div className="flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold uppercase tracking-widest opacity-80">
                          Pertanyaan Refleksi Wajib *
                        </label>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                            triggerQuestion.trim()
                              ? "badge-tint-emerald"
                              : "badge-tint-amber"
                          }`}
                        >
                          {triggerQuestion.trim() ? "TERISI" : "WAJIB"}
                        </span>
                      </div>
                      <textarea
                        value={triggerQuestion}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTriggerQuestion(val);
                          setContentBlocks((prev) =>
                            prev.map((b) => {
                              if (b.type === "reflection") {
                                scrollPreviewToBlock(b.id);
                                return {
                                  ...b,
                                  reflectionPrompt: val,
                                  value: val,
                                };
                              }
                              return b;
                            })
                          );
                        }}
                        rows={3}
                        placeholder="Pertanyaan refleksi pemahaman untuk dijawab siswa..."
                        className="w-full p-3.5 rounded-2xl text-xs sm:text-sm font-medium leading-relaxed outline-none resize-y edufit-surface-subtle"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest opacity-65 block mb-1.5">
                        Video YouTube Pengantar (Opsional)
                      </label>
                      <input
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-4 py-2.5 rounded-xl text-xs font-mono outline-none edufit-surface-subtle"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SUSUNAN WADAH BLOK & ZONA */}
              <div className="space-y-5 pt-4">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-hairline pb-4">
                  <div>
                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-accent block">
                      ARSITEKTUR BLOK FLEKSIBEL (DIAWALI BLOK A: IDENTITAS CP/TP)
                    </span>
                    <h3 className="text-xl sm:text-2xl font-light tracking-tight">
                      Susunan{" "}
                      <span className="font-semibold">
                        Materi ({contentBlocks.length} Blok)
                      </span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSingleFocusMode(!singleFocusMode)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        singleFocusMode
                          ? "seg-btn-active"
                          : "edufit-surface-subtle"
                      }`}
                    >
                      {singleFocusMode
                        ? "Mode Fokus 1 Blok: ON"
                        : "Mode Fokus: Bebas"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCollapseAllBlocks(!allCollapsed)}
                      className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer edufit-surface-subtle"
                    >
                      {allCollapsed ? (
                        <>
                          <Maximize2 size={14} /> Buka Semua
                        </>
                      ) : (
                        <>
                          <Minimize2 size={14} /> Lipat Semua
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* DAFTAR WADAH BLOK & ZONA UTAMA */}
                <div className="space-y-5">
                  {contentBlocks.map((block, index) => {
                    const isCollapsed = Boolean(collapsedBlocks[block.id]);
                    const meta = getBlockTypeMeta(block.type);
                    const summaryText = getBlockSummaryPreview(block);

                    const toggleThisBlock = () => {
                      if (singleFocusMode) {
                        const map: Record<string, boolean> = {};
                        contentBlocks.forEach((item) => {
                          map[item.id] =
                            item.id === block.id
                              ? !collapsedBlocks[block.id]
                              : true;
                        });
                        setCollapsedBlocks(map);
                      } else {
                        setCollapsedBlocks((prev) => ({
                          ...prev,
                          [block.id]: !prev[block.id],
                        }));
                      }
                      scrollPreviewToBlock(block.id, undefined, index === 0);
                    };

                    return (
                      <React.Fragment key={block.id}>
                        <div
                          id={`editor-block-${block.id}`}
                          onFocusCapture={() =>
                            scrollPreviewToBlock(block.id, undefined, index === 0)
                          }
                          className={`rounded-3xl p-4 sm:p-6 space-y-4 transition-all ${
                            block.type === "section_container"
                              ? "edufit-card-secondary border-2 border-emerald-500/35 shadow-sm"
                              : "edufit-surface-subtle border border-hairline"
                          }`}
                        >
                          {/* HEADER WADAH / ZONA */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-hairline">
                            <div
                              onClick={toggleThisBlock}
                              className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer select-none"
                            >
                              <span className="w-9 h-9 rounded-xl text-xs font-bold font-mono flex items-center justify-center shrink-0 telemetry-bar-forest text-gold-accent">
                                {block.headingCode ||
                                  String.fromCharCode(65 + index)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                                      block.type === "reflection"
                                        ? "badge-tint-rose"
                                        : block.type === "section_container"
                                        ? "badge-tint-amber"
                                        : "badge-tint-emerald"
                                    }`}
                                  >
                                    {meta.badge}
                                  </span>
                                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider truncate">
                                    {meta.label}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm opacity-70 truncate mt-0.5">
                                  {summaryText}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={toggleThisBlock}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer edufit-card-primary"
                              >
                                {isCollapsed ? "Buka" : "Lipat"}
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(index, "up")}
                                disabled={index === 0}
                                className="p-2 rounded-xl disabled:opacity-30 cursor-pointer hover:bg-black/5"
                                title="Geser Naik"
                              >
                                <ArrowUp size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(index, "down")}
                                disabled={index === contentBlocks.length - 1}
                                className="p-2 rounded-xl disabled:opacity-30 cursor-pointer hover:bg-black/5"
                                title="Geser Turun"
                              >
                                <ArrowDown size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateBlock(index)}
                                className="p-2 rounded-xl cursor-pointer hover:bg-black/5"
                                title="Duplikat Blok"
                              >
                                <Copy size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeBlock(block.id)}
                                className="p-2 rounded-xl cursor-pointer badge-tint-rose"
                                title="Hapus Blok"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {/* ISI WADAH BAB UTAMA (SECTION CONTAINER) */}
                          {!isCollapsed &&
                            block.type === "section_container" && (
                              <div className="space-y-5 pt-1">
                                <div className="p-4 rounded-2xl edufit-card-primary space-y-3 border border-hairline">
                                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                                    <div>
                                      <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                                        Kode Bab
                                      </label>
                                      <input
                                        type="text"
                                        value={block.headingCode ?? ""}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            headingCode: e.target.value,
                                          })
                                        }
                                        placeholder="B / C / Kosong"
                                        className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold font-mono outline-none edufit-surface-subtle"
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                                        Judul Bab Utama *
                                      </label>
                                      <input
                                        type="text"
                                        value={block.title || ""}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            title: e.target.value,
                                          })
                                        }
                                        placeholder="Contoh: Pengertian & Manfaat Kebugaran Jasmani"
                                        className="w-full px-4 py-2.5 rounded-xl text-base font-bold outline-none edufit-surface-subtle"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="text-xs font-bold uppercase opacity-65 block mb-1">
                                      Ringkasan / Pengantar Singkat (Opsional)
                                    </label>
                                    <input
                                      type="text"
                                      value={block.sectionSummary || ""}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          sectionSummary: e.target.value,
                                        })
                                      }
                                      placeholder="Kalimat pengantar singkat di header bab..."
                                      className="w-full px-4 py-2 rounded-xl text-xs outline-none edufit-surface-subtle"
                                    />
                                  </div>
                                </div>

                                <div className="pl-3 sm:pl-5 border-l-2 border-emerald-500/40 space-y-4">
                                  {(block.children || []).map((child, cIdx) => {
                                    const childMeta = getBlockTypeMeta(
                                      child.type
                                    );
                                    return (
                                      <React.Fragment key={child.id}>
                                        <div
                                          id={`editor-block-${child.id}`}
                                          onFocusCapture={(e) => {
                                            e.stopPropagation();
                                            scrollPreviewToBlock(child.id);
                                          }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            scrollPreviewToBlock(child.id);
                                          }}
                                          className="p-4 rounded-2xl edufit-surface-subtle border border-hairline space-y-3.5"
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-hairline">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold badge-tint-emerald">
                                                {childMeta.badge}
                                              </span>
                                              <span className="text-xs font-bold truncate">
                                                {child.title ||
                                                  child.tableTitle ||
                                                  childMeta.label}
                                              </span>
                                            </div>

                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  moveChildInContainer(
                                                    block.id,
                                                    cIdx,
                                                    "up"
                                                  )
                                                }
                                                disabled={cIdx === 0}
                                                className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer hover:bg-black/5"
                                                title="Geser Naik"
                                              >
                                                <ArrowUp size={13} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  moveChildInContainer(
                                                    block.id,
                                                    cIdx,
                                                    "down"
                                                  )
                                                }
                                                disabled={
                                                  cIdx ===
                                                  (block.children?.length ||
                                                    1) -
                                                    1
                                                }
                                                className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer hover:bg-black/5"
                                                title="Geser Turun"
                                              >
                                                <ArrowDown size={13} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  duplicateChildInContainer(
                                                    block.id,
                                                    cIdx
                                                  )
                                                }
                                                className="p-1.5 rounded-lg cursor-pointer hover:bg-black/5"
                                                title="Duplikat"
                                              >
                                                <Copy size={13} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  removeChildFromContainer(
                                                    block.id,
                                                    child.id
                                                  )
                                                }
                                                className="p-1.5 rounded-lg badge-tint-rose cursor-pointer"
                                                title="Hapus"
                                              >
                                                <Trash2 size={13} />
                                              </button>
                                            </div>
                                          </div>

                                          {renderBlockFieldsEditor(child)}
                                        </div>

                                        {/* TOMBOL SISIP DI SINI HANYA MUNCUL DI SELA-SELA ANTAR SUB-BAB (TIDAK DOUBLE DENGAN TOMBOL BAWAH) */}
                                        {cIdx <
                                          (block.children?.length || 1) - 1 && (
                                          <div className="relative flex items-center justify-center py-0.5">
                                            {insertChildMenuTarget?.containerId ===
                                              block.id &&
                                            insertChildMenuTarget?.atIndex ===
                                              cIdx + 1 ? (
                                              <div className="w-full p-4 rounded-2xl border border-emerald-500/40 edufit-card-primary space-y-2">
                                                <div className="flex items-center justify-between">
                                                  <span className="text-xs font-mono font-bold uppercase text-emerald-accent">
                                                    Sisipkan Sub-Bab Baru di Sini
                                                  </span>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setInsertChildMenuTarget(
                                                        null
                                                      )
                                                    }
                                                    className="text-xs font-bold opacity-65 hover:opacity-100 cursor-pointer"
                                                  >
                                                    <X size={14} />
                                                  </button>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                  {SECTION_CHILD_COMPONENTS.map(
                                                    (comp) => {
                                                      const IconSub = comp.icon;
                                                      return (
                                                        <button
                                                          key={comp.type}
                                                          type="button"
                                                          onClick={() =>
                                                            addChildToContainer(
                                                              block.id,
                                                              comp.type,
                                                              cIdx + 1
                                                            )
                                                          }
                                                          className="p-2.5 rounded-xl text-left flex items-center gap-2.5 cursor-pointer edufit-surface-subtle hover:scale-[1.01] border border-hairline"
                                                        >
                                                          <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 telemetry-bar-forest text-gold-accent">
                                                            <IconSub
                                                              size={14}
                                                            />
                                                          </div>
                                                          <div className="min-w-0 flex-1">
                                                            <div className="text-xs font-bold truncate">
                                                              + {comp.label}
                                                            </div>
                                                          </div>
                                                        </button>
                                                      );
                                                    }
                                                  )}
                                                </div>
                                              </div>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setInsertChildMenuTarget({
                                                    containerId: block.id,
                                                    atIndex: cIdx + 1,
                                                  })
                                                }
                                                className="px-3 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase opacity-45 hover:opacity-100 transition-opacity flex items-center gap-1 cursor-pointer edufit-card-primary shadow-2xs"
                                              >
                                                <Plus size={11} /> Sisip Sub-Bab di Sini
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}

                                  {/* TOMBOL TAMBAH SUB-BLOK DI PALING BAWAH BAB INI */}
                                  <div className="pt-2">
                                    {insertChildMenuTarget?.containerId ===
                                      block.id &&
                                    insertChildMenuTarget?.atIndex ===
                                      (block.children || []).length ? (
                                      <div className="p-4 rounded-2xl edufit-card-primary border border-emerald-500/40 space-y-2">
                                        <div className="flex items-center justify-between">
                                          <span className="text-xs font-mono font-bold uppercase text-emerald-accent">
                                            Pilih Komponen untuk Ditambahkan di Bawah Bab {block.headingCode || ""}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setInsertChildMenuTarget(null)
                                            }
                                            className="text-xs font-bold opacity-65 hover:opacity-100 cursor-pointer flex items-center gap-1"
                                          >
                                            <X size={14} /> Tutup
                                          </button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                          {SECTION_CHILD_COMPONENTS.map(
                                            (comp) => {
                                              const IconSub = comp.icon;
                                              return (
                                                <button
                                                  key={comp.type}
                                                  type="button"
                                                  onClick={() =>
                                                    addChildToContainer(
                                                      block.id,
                                                      comp.type,
                                                      (block.children || [])
                                                        .length
                                                    )
                                                  }
                                                  className="p-2.5 rounded-xl text-left flex items-center gap-2.5 cursor-pointer edufit-surface-subtle hover:scale-[1.01] border border-hairline"
                                                >
                                                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 telemetry-bar-forest text-gold-accent">
                                                    <IconSub size={14} />
                                                  </div>
                                                  <div className="min-w-0 flex-1">
                                                    <div className="text-xs font-bold truncate">
                                                      + {comp.label}
                                                    </div>
                                                  </div>
                                                </button>
                                              );
                                            }
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setInsertChildMenuTarget({
                                            containerId: block.id,
                                            atIndex: (block.children || [])
                                              .length,
                                          })
                                        }
                                        className="w-full py-3 px-4 rounded-2xl text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border-2 border-dashed border-emerald-500/40 text-emerald-accent hover:bg-emerald-500/5 transition-colors"
                                      >
                                        <Plus size={15} /> Tambah Sub-Bab / Tabel / Rumus di Bawah Bab {block.headingCode || ""} Ini
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                          {!isCollapsed &&
                            block.type !== "section_container" &&
                            renderBlockFieldsEditor(block)}

                          {!isCollapsed && (
                            <div className="pt-3 border-t border-hairline flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  toggleThisBlock();
                                  document
                                    .getElementById(`editor-block-${block.id}`)
                                    ?.scrollIntoView({
                                      behavior: "smooth",
                                      block: "center",
                                    });
                                }}
                                className="px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer edufit-card-primary flex items-center gap-1.5"
                              >
                                <ChevronUp size={14} /> Lipat Wadah Ini
                              </button>
                            </div>
                          )}
                        </div>

                        {/* TOMBOL SISIPKAN WADAH BLOK BARU DI ANTARA URUTAN UTAMA */}
                        <div className="relative flex items-center justify-center py-0.5">
                          {insertMenuAtIndex === index + 1 ? (
                            <div className="w-full p-4 rounded-2xl border border-hairline edufit-card-secondary space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold font-mono uppercase tracking-wider text-emerald-accent">
                                  SISIPKAN WADAH / ZONA BARU DI URUTAN #{index + 2}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setInsertMenuAtIndex(null)}
                                  className="text-xs font-bold opacity-65 hover:opacity-100 cursor-pointer flex items-center gap-1"
                                >
                                  <X size={14} /> Tutup
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {BLOCK_CATALOG_GROUPS.flatMap(
                                  (g) => g.items
                                ).map((item) => {
                                  const IconI = item.icon;
                                  return (
                                    <button
                                      key={item.type}
                                      type="button"
                                      onClick={() =>
                                        addBlock(item.type, index + 1)
                                      }
                                      className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer edufit-card-primary hover:scale-[1.02]"
                                    >
                                      <IconI size={13} /> {item.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setInsertMenuAtIndex(index + 1)}
                              className="px-3.5 py-1 rounded-xl text-[11px] font-bold font-mono uppercase tracking-wider opacity-45 hover:opacity-100 transition-opacity flex items-center gap-1 cursor-pointer edufit-surface-subtle"
                            >
                              <Plus size={12} /> Sisipkan Blok di Sini
                            </button>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* KATALOG TAMBAH WADAH BLOK & ZONA UTAMA */}
                <div className="p-6 rounded-3xl space-y-4 edufit-surface-subtle border border-hairline">
                  <div>
                    <span className="text-xs font-bold font-mono uppercase tracking-widest text-emerald-accent block">
                      TAMBAH WADAH BLOK ATAU ZONA BARU
                    </span>
                    <h4 className="text-lg font-bold tracking-tight">
                      Pilih Jenis Blok untuk Ditambahkan ke Unit Ini
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl edufit-card-primary">
                    {BLOCK_CATALOG_GROUPS.map((grp) => {
                      const active = activePickerGroup === grp.groupId;
                      return (
                        <button
                          key={grp.groupId}
                          type="button"
                          onClick={() => setActivePickerGroup(grp.groupId)}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold text-left cursor-pointer transition-all truncate ${
                            active ? "seg-btn-active" : "seg-btn-idle"
                          }`}
                        >
                          {grp.groupLabel}
                        </button>
                      );
                    })}
                  </div>

                  {BLOCK_CATALOG_GROUPS.filter(
                    (g) => g.groupId === activePickerGroup
                  ).map((grp) => (
                    <div key={grp.groupId} className="space-y-3">
                      <p className="text-xs sm:text-sm opacity-65">
                        {grp.description}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {grp.items.map((item) => {
                          const IconB = item.icon;
                          return (
                            <button
                              key={item.type}
                              type="button"
                              onClick={() => addBlock(item.type)}
                              className="p-4 rounded-2xl text-left flex items-start gap-3.5 cursor-pointer transition-all hover:scale-[1.01] edufit-card-primary border border-hairline"
                            >
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 telemetry-bar-forest text-gold-accent">
                                <IconB size={18} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold leading-snug">
                                  + {item.label}
                                </div>
                                <div className="text-xs opacity-60 leading-snug mt-0.5">
                                  {item.shortDesc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* WADAH PRATINJAU KANAN (SANDOW MOBILE PREVIEW) */}
          {workspaceLayout !== "editor" && (
            <div
              ref={previewColumnSlotRef}
              className={
                workspaceLayout === "split"
                  ? "lg:col-span-5 w-full relative"
                  : "w-full"
              }
              style={{
                minHeight:
                  workspaceLayout === "split"
                    ? `${floatingPreview.height}px`
                    : "720px",
              }}
            >
              <div
                style={
                  workspaceLayout === "split" &&
                  floatingPreview.isFloating &&
                  floatingPreview.width > 0
                    ? {
                        position: "fixed",
                        top: `${floatingPreview.top}px`,
                        left: `${floatingPreview.left}px`,
                        width: `${floatingPreview.width}px`,
                        height: `${floatingPreview.height}px`,
                        zIndex: 40,
                      }
                    : {
                        width: "100%",
                        height:
                          workspaceLayout === "split"
                            ? `${floatingPreview.height}px`
                            : "760px",
                      }
                }
              >
                {renderStudioLivePreview()}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // HALAMAN UTAMA DAFTAR MODUL MATERI
  // ==========================================================================
  return (
    <div className="edufit-admin-theme w-full pt-2 pb-16 relative">
      {renderDynamicIsland()}

      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-10 pb-10 mb-10 border-b border-hairline relative z-10">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-widest mb-4 opacity-60">
            <span className="font-mono text-gold-accent">
              MANAJEMEN KURIKULUM PJOK
            </span>
            <span>—</span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={15} /> Kurikulum Kelas {activeGrade}
            </span>
          </div>
          <h1 className="text-5xl md:text-7xl font-light tracking-tighter leading-[1.05]">
            Materi & <br />
            <span className="font-semibold">Refleksi Siswa</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-12 md:gap-16 items-baseline shrink-0">
          <div>
            <div className="text-7xl md:text-8xl font-light font-mono tracking-tighter leading-none">
              {isLoading ? "—" : materials.length}
            </div>
            <div className="text-xs font-bold uppercase tracking-widest opacity-55 mt-4">
              Unit Kelas {activeGrade}
            </div>
          </div>
          <div>
            <div className="text-7xl md:text-8xl font-light font-mono tracking-tighter leading-none text-emerald-accent">
              {isLoading ? "—" : totalBlocksActiveGrade}
            </div>
            <div className="text-xs font-bold uppercase tracking-widest opacity-55 mt-4">
              Bagian Materi
            </div>
          </div>
          <div>
            <div className="text-7xl md:text-8xl font-light font-mono tracking-tighter leading-none">
              {isLoading ? "—" : reflectionStats.total}
            </div>
            <div className="text-xs font-bold uppercase tracking-widest opacity-55 mt-4">
              Jawaban Refleksi
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end mb-10 relative z-10">
        <div className="lg:col-span-3 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest opacity-60 px-1">
            <span>Total Kurikulum</span>
            <span className="font-mono">KELAS 10–12</span>
          </div>
          <div className="h-14 rounded-2xl px-6 flex items-center justify-between telemetry-bar-forest">
            <span className="text-2xl font-light font-mono tracking-tight">
              {isLoading ? "—" : `${allMaterials.length} Modul`}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-70">
              Fase E & F
            </span>
          </div>
        </div>
        <div className="lg:col-span-3 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest opacity-60 px-1">
            <span>Penilaian Guru</span>
            <span className="font-mono">GRADE A–D</span>
          </div>
          <div className="h-14 rounded-2xl px-6 flex items-center justify-between telemetry-bar-gold">
            <span className="text-2xl font-semibold font-mono tracking-tight">
              {isLoading ? "—" : `${reflectionStats.graded} Dinilai`}
            </span>
            <span className="text-[11px] font-bold font-mono uppercase tracking-wider">
              {reflectionStats.pct}% TUNTAS
            </span>
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-4 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest opacity-60 px-1">
            <span>Kelengkapan Materi</span>
            <span className="font-mono">KELAS {activeGrade}</span>
          </div>
          <div className="h-14 rounded-2xl px-6 relative overflow-hidden flex items-center justify-between telemetry-bar-striped">
            <span className="text-2xl font-light font-mono tracking-tight relative z-10">
              {isLoading ? "—" : `${totalBlocksActiveGrade} Bagian Aktif`}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-widest opacity-65 relative z-10">
              Siap Tayang
            </span>
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-2 space-y-2">
          <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest opacity-60 px-1">
            <span>Gambar Sampul</span>
            <span className="font-mono">WAJIB</span>
          </div>
          <div className="h-14 rounded-2xl px-5 flex items-center justify-center edufit-card-primary">
            <span className="text-2xl font-light font-mono tracking-tight text-emerald-accent">
              {isLoading
                ? "—"
                : `${
                    materials.filter((m) => String(m.image_url || "").trim())
                      .length
                  }/${materials.length}`}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-20 mb-10">
        <div className="lg:col-span-4 p-8 md:p-9 rounded-[2rem] relative overflow-visible flex flex-col justify-between min-h-[390px] edufit-card-primary">
          <div className="absolute inset-0 pointer-events-none rounded-[2rem] overflow-hidden pattern-polkadot" />
          <div className="relative z-20">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-55">
                <SlidersHorizontal size={14} />
                <span>Filter Modul</span>
              </div>
              <button
                type="button"
                onClick={handleExportMateriCSV}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer edufit-surface-subtle"
                title="Unduh Data Kurikulum CSV"
              >
                <Download size={15} />
              </button>
            </div>
            <h2 className="text-3xl font-light tracking-tight mb-2">
              Kendali Materi
            </h2>
            <p className="text-sm mb-6 leading-relaxed font-medium opacity-55">
              Pilih tingkatan kelas atau lompat cepat ke penyusun unit materi.
            </p>
            <div className="flex gap-1.5 p-1.5 rounded-2xl mb-6 edufit-surface-subtle">
              {[10, 11, 12].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setActiveGrade(g);
                    triggerDynamicIsland(
                      `Filter Modul Kelas ${g}`,
                      `Menampilkan daftar unit pembelajaran Kelas ${g}.`,
                      "info"
                    );
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeGrade === g ? "seg-btn-active" : "seg-btn-idle"
                  }`}
                >
                  Kelas {g}
                </button>
              ))}
            </div>
            <div className="relative w-full mb-6" ref={quickJumpRef}>
              <div
                onClick={() => setIsQuickJumpOpen(!isQuickJumpOpen)}
                className={`w-full bg-transparent py-3 text-2xl font-light tracking-tight cursor-pointer flex justify-between items-center select-none edufit-underline-select ${
                  isQuickJumpOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate pr-3">
                  Buka Cepat ({materials.length} Unit Kelas {activeGrade})
                </span>
                <ChevronDown
                  size={22}
                  className={`transition-transform duration-300 opacity-60 shrink-0 ${
                    isQuickJumpOpen ? "rotate-180" : ""
                  }`}
                />
              </div>
              <AnimatePresence>
                {isQuickJumpOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-0 right-0 mt-3 rounded-2xl shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {materials.length === 0 ? (
                      <div className="p-5 text-sm opacity-50 text-center">
                        Belum ada unit materi di Kelas {activeGrade}.
                      </div>
                    ) : (
                      materials.map((m, idx) => (
                        <div
                          key={m.id}
                          onClick={() => {
                            setIsQuickJumpOpen(false);
                            openEditForm(m);
                          }}
                          className="px-6 py-4 text-base font-medium cursor-pointer transition-colors flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          <span className="truncate pr-3">
                            <span className="font-mono text-gold-accent mr-2">
                              U{idx + 1}
                            </span>
                            {m.unit_name}
                          </span>
                          <ArrowUpRight size={16} className="opacity-50" />
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="w-full py-4 rounded-2xl font-bold text-xs tracking-widest uppercase flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] cursor-pointer shadow-md relative z-10 btn-forest-emerald"
          >
            <Plus size={16} strokeWidth={2.5} /> Tambah Modul Materi Baru
          </button>
        </div>

        <div className="lg:col-span-4 p-8 md:p-9 rounded-[2rem] relative overflow-hidden flex flex-col justify-between min-h-[390px] edufit-card-secondary">
          <div className="absolute inset-0 pointer-events-none pattern-millimeter-grid" />
          <div className="flex justify-between items-start relative z-10">
            <div className="flex items-center gap-2 opacity-55 text-xs font-bold uppercase tracking-widest">
              <Layers size={15} />
              <span>Rincian Bagian per Unit</span>
            </div>
            <span className="text-[11px] font-bold font-mono opacity-55">
              KLIK BATANG
            </span>
          </div>
          <div className="my-4 flex items-end gap-3 relative z-10">
            <div className="text-6xl font-light font-mono tracking-tighter leading-none">
              {isLoading ? "—" : totalBlocksActiveGrade}
            </div>
            <div className="text-sm font-semibold opacity-55 mb-1">
              Total Bagian Materi Kelas {activeGrade}
            </div>
          </div>
          {(() => {
            const bars = materials.slice(0, 6);
            const maxBlocks = Math.max(
              1,
              ...bars.map((m) =>
                countTotalBlocksRecursive(parseMaterialToBlocks(m))
              )
            );
            return (
              <div
                className="grid gap-3 items-end pt-4 h-44 relative z-10"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(
                    1,
                    bars.length
                  )}, minmax(0, 1fr))`,
                }}
              >
                {bars.map((mat, idx) => {
                  const bCount = countTotalBlocksRecursive(
                    parseMaterialToBlocks(mat)
                  );
                  const heightPct = Math.round((bCount / maxBlocks) * 100);
                  const isHighest = bCount === maxBlocks && bCount > 0;
                  const fillClass = isHighest
                    ? "chart-fill-gold"
                    : "chart-fill-primary";
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => openEditForm(mat)}
                      className="flex flex-col items-center justify-end h-full gap-2 group cursor-pointer focus:outline-none"
                      title={`${mat.unit_name}: ${bCount} Bagian Materi`}
                    >
                      <span className="text-[11px] font-bold font-mono opacity-80">
                        {bCount}
                      </span>
                      <div className="w-3.5 flex-1 rounded-full flex items-end overflow-hidden p-[1px] chart-track-pill">
                        <div
                          className={`w-full rounded-full transition-all duration-500 group-hover:scale-y-105 ${fillClass}`}
                          style={{
                            height: `${Math.max(
                              bCount > 0 ? 18 : 8,
                              heightPct
                            )}%`,
                          }}
                        />
                      </div>
                      <span className={`w-2 h-2 rounded-full ${fillClass}`} />
                      <span className="text-[10px] font-bold font-mono opacity-65 truncate max-w-full">
                        U{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>

        <div className="lg:col-span-4 p-8 md:p-9 rounded-[2rem] relative overflow-hidden flex flex-col justify-between min-h-[390px] edufit-card-primary">
          <div className="absolute inset-0 pointer-events-none pattern-diagonal-stripes" />
          <div className="flex justify-between items-start relative z-10">
            <div className="flex items-center gap-2 opacity-55 text-xs font-bold uppercase tracking-widest">
              <Activity size={15} />
              <span>Indeks Kurikulum</span>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl edufit-surface-subtle">
              {[
                { key: "graded", label: "Refleksi" },
                { key: "blocks", label: "Bagian" },
                { key: "units", label: "Unit" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setGaugeMode(m.key as any)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    gaugeMode === m.key ? "seg-btn-active" : "seg-btn-idle"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          {(() => {
            const gaugeValue =
              gaugeMode === "graded"
                ? `${reflectionStats.pct}%`
                : gaugeMode === "blocks"
                ? `${totalBlocksActiveGrade}`
                : `${allMaterials.length}`;
            const gaugeLabel =
              gaugeMode === "graded"
                ? "Refleksi Dinilai Guru"
                : gaugeMode === "blocks"
                ? `Bagian Materi Kelas ${activeGrade}`
                : "Total Unit Kelas 10–12";
            const gaugePct =
              gaugeMode === "graded"
                ? reflectionStats.pct
                : gaugeMode === "blocks"
                ? Math.min(100, totalBlocksActiveGrade * 5)
                : Math.min(100, allMaterials.length * 8);
            const radius = 58;
            const circumference = 2 * Math.PI * radius;
            const dashOffset =
              circumference - (Math.max(10, gaugePct) / 100) * circumference;
            return (
              <div className="relative flex flex-col items-center justify-center my-2 z-10">
                <div className="relative flex items-center justify-center">
                  <svg className="w-40 h-40 -rotate-90" viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      strokeWidth="6"
                      strokeDasharray="2 5"
                      className="gauge-circle-track"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className={`transition-all duration-700 ${
                        gaugeMode === "graded"
                          ? "gauge-circle-emerald"
                          : "gauge-circle-gold"
                      }`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-light font-mono tracking-tighter leading-none">
                      {isLoading ? "—" : gaugeValue}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold opacity-65 mt-3 text-center">
                  {gaugeLabel}
                </span>
              </div>
            );
          })()}
          <div className="relative z-10">
            <div className="h-2.5 w-full rounded-full flex overflow-hidden mb-3 chart-track-pill">
              <div
                className="h-full chart-fill-sky"
                style={{
                  width: `${
                    (gradeCountBreakdown.g10 / gradeCountBreakdown.total) * 100
                  }%`,
                }}
              />
              <div
                className="h-full chart-fill-gold"
                style={{
                  width: `${
                    (gradeCountBreakdown.g11 / gradeCountBreakdown.total) * 100
                  }%`,
                }}
              />
              <div
                className="h-full chart-fill-emerald"
                style={{
                  width: `${
                    (gradeCountBreakdown.g12 / gradeCountBreakdown.total) * 100
                  }%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold font-mono tracking-widest uppercase opacity-75 pt-2 border-t border-hairline">
              <span>Kls 10 ({gradeCountBreakdown.g10})</span>
              <span>Kls 11 ({gradeCountBreakdown.g11})</span>
              <span>Kls 12 ({gradeCountBreakdown.g12})</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-6 gap-4 relative z-10">
        <div>
          <div className="text-xs font-bold font-mono uppercase tracking-widest text-gold-accent mb-1">
            MODUL PEMBELAJARAN INTERAKTIF
          </div>
          <h3 className="text-3xl font-light tracking-tight">
            Daftar Unit Materi Kelas {activeGrade} ({materials.length})
          </h3>
          <p className="text-xs font-medium opacity-55 mt-1">
            Klik kartu unit materi untuk menyusun isi pembelajaran dan melihat pratinjau mobile.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="px-6 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest transition-opacity flex items-center gap-2 hover:opacity-90 shadow-md cursor-pointer btn-forest-emerald"
        >
          <Plus size={15} strokeWidth={2.5} /> Tambah Modul Kelas {activeGrade}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 relative z-10">
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[380px] rounded-[2rem] animate-pulse edufit-surface-subtle"
            />
          ))
        ) : materials.length === 0 ? (
          <div className="xl:col-span-3 p-16 text-center rounded-[2rem] border border-dashed border-hairline opacity-60">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <h3 className="text-xl font-light">
              Belum ada unit materi untuk Kelas {activeGrade}.
            </h3>
          </div>
        ) : (
          materials.map((mat, index) => {
            const showcaseClass =
              BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];
            const blocks = parseMaterialToBlocks(mat);
            const totalItemsCount = countTotalBlocksRecursive(blocks);
            const chapterCount = blocks.filter(
              (b) => b.type === "section_container"
            ).length;
            const unitRefStat = reflectionsByUnitMap[mat.unit_name] || {
              total: 0,
              graded: 0,
            };
            const hasThumbnail = Boolean(
              mat.image_url && String(mat.image_url).trim()
            );

            return (
              <div
                key={mat.id}
                onClick={() => openEditForm(mat)}
                className={`p-7 sm:p-8 rounded-[2rem] flex flex-col justify-between min-h-[380px] shadow-sm transition-transform hover:-translate-y-1 relative overflow-hidden group cursor-pointer ${showcaseClass}`}
              >
                <div className="absolute inset-0 pointer-events-none pattern-polkadot" />
                <div className="flex justify-between items-start relative z-10">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-mono tracking-widest uppercase opacity-70">
                      UNIT {index + 1} · KELAS {mat.grade_level}
                    </span>
                    {!hasThumbnail && (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-bold font-mono uppercase badge-tint-rose">
                        BELUM ADA SAMPUL
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditForm(mat);
                      }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                      title="Edit Modul"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(mat.id, mat.unit_name, e)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer badge-tint-rose hover:opacity-80"
                      title="Hapus Modul"
                    >
                      <Trash2 size={15} />
                    </button>
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 dark:bg-white/5">
                      <ArrowUpRight size={18} strokeWidth={1.75} />
                    </div>
                  </div>
                </div>

                {hasThumbnail && (
                  <div className="relative z-10 mt-4 aspect-[4/3] w-full rounded-2xl overflow-hidden border border-black/10 bg-black/5">
                    <img
                      src={mat.image_url}
                      alt={mat.unit_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}

                <div className="my-5 relative z-10">
                  <div className="text-2xl md:text-3xl font-light tracking-tighter leading-tight mb-2">
                    {mat.unit_name}
                  </div>
                  <p className="text-xs font-medium opacity-65 line-clamp-2 italic leading-relaxed">
                    &ldquo;
                    {mat.trigger_question ||
                      "Klik kartu untuk mengatur isi materi dan pertanyaan pemantik refleksi."}
                    &rdquo;
                  </p>
                </div>
                <div className="flex items-end justify-between border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest opacity-55 mb-1">
                      Struktur ({chapterCount} Wadah Bab)
                    </div>
                    <div className="text-3xl font-light font-mono leading-none">
                      {totalItemsCount}{" "}
                      <span className="text-sm font-sans font-medium opacity-60">
                        Bagian
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase tracking-widest opacity-55 mb-1">
                      Refleksi Siswa
                    </div>
                    <div className="text-4xl font-light font-mono leading-none text-gold-accent">
                      {unitRefStat.graded}/{unitRefStat.total}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}