import {
  Activity,
  AlignLeft,
  BookMarked,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Compass,
  FolderOpen,
  GitCompare,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  ListOrdered,
  MessageSquareText,
  MessageSquareWarning,
  Sliders,
  Table as TableIcon,
  Target,
  Video,
  type LucideIcon,
} from "lucide-react";
import type React from "react";

// ============================================================================
// 1. TIPE DATA UNIVERSAL BLOCK TREE (100% STRICT TYPESCRIPT)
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

export type PreviewViewportSize = 440 | 393 | 320 | 768;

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
  topicSegments?: Array<Record<string, unknown>>;
}

export interface MaterialRecord {
  id: string;
  grade_level: number;
  unit_name: string;
  content_text?: string | null;
  trigger_question?: string | null;
  media_url?: string | null;
  image_url?: string | null;
  content_blocks?: ContentBlock[] | string | null;
  order_index?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ReflectionSummaryRow {
  id: string;
  unit_name?: string | null;
  score?: number | null;
  grade?: string | null;
  material_id?: string | null;
}

export interface ProgressSummaryRow {
  id: string;
  material_id?: string | null;
  status?: string | null;
}

export interface PracticeVideoSummaryRow {
  id: string;
  category?: string | null;
  title: string;
  video_url?: string | null;
  duration_label?: string | null;
  technique_steps?: string | null;
  common_mistakes?: string | null;
}

export interface UniversalCatalogItem {
  key: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  badgeClass: string;
  blockType: BlockType;
}

// ============================================================================
// 2. KONSTANTA VISUAL & KATALOG KOMPONEN
// ============================================================================
export const SWOOSH_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='520' height='420' viewBox='0 0 520 420' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-24 236C52 130 144 48 214 96C278 140 166 268 232 304C308 346 404 182 478 240C510 265 538 308 552 340' stroke='white' stroke-opacity='0.14' stroke-width='34' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center",
};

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

export const UNIVERSAL_INSERT_CATALOG: UniversalCatalogItem[] = [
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
    badgeClass: "badge-tint-amber",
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

export const BLOCK_CATALOG_GROUPS: {
  groupId: string;
  groupLabel: string;
  items: {
    type: BlockType;
    label: string;
    shortDesc: string;
    icon: LucideIcon;
  }[];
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

// ============================================================================
// 3. UTILITAS ENCODING, FORMATTER, PARSER, & NORMALIZER BLOK
// ============================================================================
const EDUFIT_BLOCKS_MARKER_START = "<!--EDUFIT_SAAS_BLOCKS_START:";
const EDUFIT_BLOCKS_MARKER_END = ":EDUFIT_SAAS_BLOCKS_END-->";

export function formatPointBadge(
  style: SubPointStyle | string | undefined,
  idx: number
): string {
  const mode = style || "alpha_lower";
  if (mode === "none") return "";
  if (mode === "alpha_lower" || mode === "alpha") {
    return `${String.fromCharCode(97 + (idx % 26))}.`;
  }
  if (mode === "alpha_upper") {
    return `${String.fromCharCode(65 + (idx % 26))}.`;
  }
  if (mode === "number") return `${idx + 1}.`;
  if (mode === "paren_number" || mode === "paren") return `${idx + 1})`;
  return "•";
}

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

export function encodeBlocksToMarker(blocks: ContentBlock[]): string {
  try {
    const base64 = safeUtf8ToBase64(JSON.stringify(blocks));
    return base64
      ? `${EDUFIT_BLOCKS_MARKER_START}${base64}${EDUFIT_BLOCKS_MARKER_END}`
      : "";
  } catch {
    return "";
  }
}

export function decodeBlocksFromMarker(htmlString: string): ContentBlock[] | null {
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

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function extractYouTubeId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const match = url
    .trim()
    .match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
    );
  return match && match[1] ? match[1] : null;
}

export function getFriendlyImageName(url?: string | null): string {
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

export function isValidMobileImageUrl(url?: string | null): boolean {
  const clean = String(url || "").trim();
  return (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image")
  );
}

export function compressImageToDataUrl(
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
    ) {
      continue;
    }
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

export function getHighlightTypeMeta(
  type?: HighlightBoxType,
  customLabel?: string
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

export function getBlockTypeMeta(type: BlockType): {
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

export function getBlockSummaryPreview(b: ContentBlock): string {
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

export function countTotalBlocksRecursive(blocks: ContentBlock[]): number {
  let count = 0;
  blocks.forEach((b) => {
    count += 1;
    if (Array.isArray(b.children) && b.children.length > 0) {
      count += countTotalBlocksRecursive(b.children);
    }
  });
  return count;
}

export function ensureUnifiedListBlock(b: ContentBlock): ContentBlock {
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

export function ensureUnifiedCalloutBlock(b: ContentBlock): ContentBlock {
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

export function ensureNormalizedBlockTree(block: ContentBlock): ContentBlock {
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
      block.topicSegments.forEach((rawSeg) => {
        const seg = rawSeg as Record<string, unknown>;
        if (seg.type === "embedded_block" && seg.blockData) {
          migratedChildren.push(
            ensureNormalizedBlockTree(seg.blockData as ContentBlock)
          );
        } else if (seg.type === "paragraph") {
          migratedChildren.push({
            id: String(seg.id || generateId()),
            type: "paragraph",
            title: String(seg.title || ""),
            value: String(seg.text ?? ""),
          });
        } else if (seg.type === "subpoints") {
          const style = (seg.subPointStyle as SubPointStyle) || "alpha_lower";
          migratedChildren.push(
            ensureUnifiedListBlock({
              id: String(seg.id || generateId()),
              type: "list",
              headingCode: "",
              title: String(seg.title || ""),
              introText: String(seg.introText || ""),
              listFooterNote: String(seg.closingText || ""),
              listStyle: style,
              subPointStyle: style,
              subPoints: (seg.subPoints as SubPointItem[]) || [],
              value: "",
            })
          );
        } else if (seg.type === "image") {
          migratedChildren.push({
            id: String(seg.id || generateId()),
            type: "figure",
            title: String(seg.title || ""),
            imageUrl: String(seg.imageUrl || ""),
            caption: String(seg.caption || ""),
            imageSource: String(seg.imageSource || ""),
            conclusionText: String(seg.afterImageText || ""),
            value: "",
          });
        } else if (seg.type === "highlight") {
          migratedChildren.push(
            ensureUnifiedCalloutBlock({
              id: String(seg.id || generateId()),
              type: "callout",
              highlightType: (seg.highlightType as HighlightBoxType) || "tips",
              highlightCustomLabel:
                seg.highlightCustomLabel !== undefined
                  ? String(seg.highlightCustomLabel)
                  : "Tips EduFit",
              value: String(seg.conclusionText || ""),
              highlightPointStyle:
                (seg.highlightPointStyle as SubPointStyle) || "bullet",
              highlightPoints: (seg.highlightPoints as string[]) || [],
              highlightFooterText: String(seg.highlightFooterText || ""),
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

export function collectAncestorIdsForNode(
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

export function extractGranularPreviewNodes(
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

export function createDefaultBlock(type: BlockType): ContentBlock {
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
}

export function ensureMandatoryReflectionBlock(
  blocks: ContentBlock[],
  fallbackPrompt: string
): ContentBlock[] {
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
}

function compileSingleBlockToHTML(b: ContentBlock): string {
  let html = "";
  const val = b.value || "";
  if (b.type === "cp_tp") {
    html += `<p><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
      b.title || ""
    }</strong></p>`;
  } else if (b.type === "section_container" || b.type === "topic_section") {
    html += `<section data-section-code="${b.headingCode || ""}">`;
    if (b.title?.trim()) {
      html += `<h2><strong>${b.headingCode ? `${b.headingCode}. ` : ""}${
        b.title
      }</strong></h2>`;
    }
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
}

export function compileBlocksToHTML(blocks: ContentBlock[]): string {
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
}

export function buildClassPresetData(targetGrade: 10 | 11 | 12): {
  unitName: string;
  triggerQuestion: string;
  blocks: ContentBlock[];
} {
  if (targetGrade === 10) {
    const unitName =
      "Unit 1: Konsep Dasar Kebugaran Jasmani dan Keselamatan Aktivitas Fisik";
    const triggerQuestion =
      "Mengapa dua siswa dengan jumlah nilai TKJI yang sama belum tentu membutuhkan prioritas latihan yang sama?";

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
      reflectionPrompt: triggerQuestion,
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

    return {
      unitName,
      triggerQuestion,
      blocks: [cp, babB, babC, reflBlock, quizBlock, rangkumanBlock],
    };
  }

  if (targetGrade === 12) {
    const unitName =
      "Unit 1: Analisis Kondisi Kebugaran Awal (Evaluasi Fisik & TKJI)";
    const triggerQuestion =
      "Mengapa analisis kondisi kebugaran awal penting sebelum menyusun program latihan?";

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
      reflectionPrompt: triggerQuestion,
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
        { key: "D", text: "Siswa tidak memerlukan latihan lagi." },
      ],
      correctOption: "C",
      explanation:
        "Jawaban C benar karena dua komponen dengan skor terendah (2) menjadi prioritas utama program FITT.",
    };

    return {
      unitName,
      triggerQuestion,
      blocks: [cp, babB, babC, reflBlock, quizBlock],
    };
  }

  // Default: Kelas 11
  const unitName =
    "Unit 1: Kebugaran Terkait Keterampilan dan Analisis Gerak Olahraga";
  const triggerQuestion =
    "Bagaimana cara membedakan latihan yang berfokus pada kelincahan (agility) dengan latihan kecepatan lurus (sprint)?";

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
    reflectionPrompt: triggerQuestion,
  };

  return {
    unitName,
    triggerQuestion,
    blocks: [cp, babB, reflBlock],
  };
}

export function parseRawWordTextToBlocks(
  rawText: string,
  fallbackUnitName: string
): {
  detectedUnitTitle: string;
  detectedTriggerQuestion: string;
  blocks: ContentBlock[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let detectedUnitTitle = fallbackUnitName;
  let detectedTriggerQuestion = "";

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

  let parseMode: "header" | "objectives" | "body" | "rangkuman" | "glosarium" =
    "header";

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
          detectedTriggerQuestion = nextLine;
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
      rangkumanBlock.items?.push(line.replace(/^(\d+[\.\)]\s*|[-•]\s*)/, ""));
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
  if (!glossaryBlock.glossaryItems?.length) {
    glossaryBlock.glossaryItems = [{ term: "", definition: "" }];
  }

  return {
    detectedUnitTitle,
    detectedTriggerQuestion,
    blocks: [
      cpTpBlock,
      ...generatedContainers,
      createDefaultBlock("learning_activity"),
      reflectionBlock,
      quizBlock,
      ensureUnifiedListBlock(rangkumanBlock),
      glossaryBlock,
    ].map(ensureNormalizedBlockTree),
  };
}