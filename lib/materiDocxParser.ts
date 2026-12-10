import {
  CaseStudyRow,
  ContentBlock,
  FormulaStep,
  GlossaryItem,
  HighlightBoxType,
  NestedPointItem,
  SubPointItem,
  SubPointStyle,
  TableVariant,
  formatPointBadge,
} from "@/components/admin/materi/MateriPage";
import JSZip from "jszip";

// ============================================================================
// 1. TIPE DATA BERSAMA UNTUK IMPORTER DOCX & PDF
// ============================================================================
export type ParsedNodeKind =
  | "title"
  | "subtitle"
  | "heading1"
  | "heading2"
  | "heading3"
  | "paragraph"
  | "list_item"
  | "quote"
  | "caption"
  | "image"
  | "table"
  | "equation"
  | "shortcode";

export interface ParsedEquationData {
  mode: "fraction" | "linear";
  rawText: string;
  left?: string;
  numerator?: string;
  denominator?: string;
  right?: string;
}

export interface ParsedDocNode {
  kind: ParsedNodeKind;
  text: string;
  isItalic?: boolean;
  isBold?: boolean;
  // List metadata
  listOrdered?: boolean;
  listStyle?: SubPointStyle;
  listLevel?: number;
  // Image metadata
  mediaKey?: string;
  // Table metadata
  tableRows?: string[][];
  // Equation metadata
  equation?: ParsedEquationData;
  // Shortcode metadata
  shortcodeType?:
    | "imt_calc"
    | "tkji_calc"
    | "fitt_simulator"
    | "tempo_simulator"
    | "video";
  shortcodePayload?: string;
  shortcodeTitle?: string;
}

export interface ExtractedMediaFile {
  key: string;
  filename: string;
  mimeType: string;
  blob: Blob;
  previewUrl: string;
  sizeBytes: number;
  suggestedCaption?: string;
}

export interface ImportValidationWarning {
  severity: "info" | "warning" | "error";
  section: string;
  message: string;
}

export interface ImportSummaryStats {
  totalChapters: number;
  totalBlocks: number;
  totalImages: number;
  totalTables: number;
  totalFormulas: number;
  totalProcedures: number;
  totalQuizzes: number;
  totalGlossaryTerms: number;
  hasReflection: boolean;
  hasCoverImage: boolean;
}

export interface DocumentImportResult {
  sourceFormat: "docx" | "pdf";
  fileName: string;
  unitName: string;
  detectedGrade: 10 | 11 | 12 | null;
  triggerQuestion: string;
  coverMediaKey: string | null;
  blocks: ContentBlock[];
  mediaFiles: ExtractedMediaFile[];
  warnings: ImportValidationWarning[];
  stats: ImportSummaryStats;
}

// ============================================================================
// 2. UTILITAS UMUM & XML HELPERS (CROSS-BROWSER SAFE)
// ============================================================================
function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getLocalName(node: Node): string {
  const raw = (node as Element).localName || node.nodeName || "";
  const idx = raw.indexOf(":");
  return idx >= 0 ? raw.slice(idx + 1) : raw;
}

function getDirectChildren(el: Element, localName?: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < el.childNodes.length; i++) {
    const child = el.childNodes[i];
    if (child.nodeType === 1) {
      if (!localName || getLocalName(child) === localName) {
        out.push(child as Element);
      }
    }
  }
  return out;
}

function findFirstDescendant(el: Element, localName: string): Element | null {
  const stack: Element[] = getDirectChildren(el);
  while (stack.length > 0) {
    const cur = stack.shift()!;
    if (getLocalName(cur) === localName) return cur;
    const kids = getDirectChildren(cur);
    for (let i = kids.length - 1; i >= 0; i--) {
      stack.unshift(kids[i]);
    }
  }
  return null;
}

function findAllDescendants(el: Element, localName: string): Element[] {
  const result: Element[] = [];
  const traverse = (node: Element) => {
    const kids = getDirectChildren(node);
    for (const k of kids) {
      if (getLocalName(k) === localName) result.push(k);
      traverse(k);
    }
  };
  traverse(el);
  return result;
}

function getAttr(el: Element | null, attrLocalName: string): string {
  if (!el) return "";
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    const name = attr.localName || attr.name.split(":").pop() || "";
    if (name === attrLocalName) return attr.value || "";
  }
  return "";
}

function guessMimeFromFilename(filename: string): string {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "svg") return "image/svg+xml";
  return "image/jpeg";
}

function cleanWhitespace(text: string): string {
  return text.replace(/\u00A0/g, " ").replace(/[ \t]+/g, " ").trim();
}

function detectGradeFromText(text: string): 10 | 11 | 12 | null {
  const up = text.toUpperCase();
  if (/\bKELAS\s*(XII|12)\b/.test(up)) return 12;
  if (/\bKELAS\s*(XI|11)\b/.test(up)) return 11;
  if (/\bKELAS\s*(X|10)\b/.test(up)) return 10;
  return null;
}

function stripLeadingHeadingCode(raw: string): {
  code: string;
  cleanTitle: string;
} {
  const trimmed = cleanWhitespace(raw);
  const m = trimmed.match(/^([A-Za-z]{1,2}|\d{1,2})\.\s+(.+)$/);
  if (m) {
    return { code: m[1].trim(), cleanTitle: m[2].trim() };
  }
  return { code: "", cleanTitle: trimmed };
}

function parseCaptionAndSource(rawCaption: string): {
  caption: string;
  source: string;
} {
  const cleaned = cleanWhitespace(rawCaption);
  if (!cleaned) return { caption: "", source: "" };

  if (cleaned.includes("|")) {
    const parts = cleaned
      .split("|")
      .map((p) => p.trim())
      .filter(Boolean);
    const srcPart = parts.find((p) => /^sumber\s*:/i.test(p));
    const capParts = parts.filter((p) => p !== srcPart);
    return {
      caption: capParts.join(" — ").trim(),
      source: srcPart ? srcPart.trim() : "",
    };
  }

  if (/^sumber\s*:/i.test(cleaned)) {
    return { caption: "", source: cleaned };
  }

  return { caption: cleaned, source: "" };
}

export function detectShortcode(
  rawText: string
): Pick<
  ParsedDocNode,
  "shortcodeType" | "shortcodePayload" | "shortcodeTitle"
> | null {
  const t = cleanWhitespace(rawText);
  if (!t.startsWith("[") || !t.endsWith("]")) return null;

  const inner = t.slice(1, -1).trim();
  const up = inner.toUpperCase();

  if (/^KALKULATOR\s*:\s*IMT$/i.test(up)) {
    return {
      shortcodeType: "imt_calc",
      shortcodeTitle: "Kalkulator Simulasi IMT",
    };
  }
  if (/^KALKULATOR\s*:\s*TKJI$/i.test(up)) {
    return {
      shortcodeType: "tkji_calc",
      shortcodeTitle: "Kalkulator Simulasi Skor 5 Pos TKJI",
    };
  }
  if (/^SIMULASI\s*:\s*FITT$/i.test(up)) {
    return {
      shortcodeType: "fitt_simulator",
      shortcodeTitle: "Simulasi Menyusun Strategi FITT",
    };
  }
  if (/^GRAFIK\s*:\s*(PROGRESI|TEMPO)$/i.test(up)) {
    return {
      shortcodeType: "tempo_simulator",
      shortcodeTitle: "Grafik Progresi Durasi Aktivitas",
    };
  }
  const vidMatch = inner.match(/^VIDEO\s*:\s*(.+)$/i);
  if (vidMatch) {
    const parts = vidMatch[1].split("|").map((s) => s.trim());
    return {
      shortcodeType: "video",
      shortcodePayload: parts[0] || "",
      shortcodeTitle: parts[1] || "Video Pembelajaran",
    };
  }
  return null;
}

function splitColonLabel(raw: string): { label: string; body: string } | null {
  const m = raw.match(/^([^:]{2,48}):\s*(.*)$/);
  if (!m) return null;
  return { label: m[1].trim(), body: m[2].trim() };
}

function detectCalloutFromText(
  text: string,
  isQuoteStyle: boolean
): { type: HighlightBoxType; label: string; body: string } | null {
  const cleaned = cleanWhitespace(text);
  const split = splitColonLabel(cleaned);

  if (split) {
    const lowLbl = split.label.toLowerCase();
    if (lowLbl.includes("pertanyaan pemantik") || lowLbl === "pemantik") {
      return {
        type: "pemantik",
        label: "Pertanyaan Pemantik",
        body: split.body,
      };
    }
    if (
      lowLbl.includes("peringatan") ||
      lowLbl.includes("perhatian") ||
      lowLbl.includes("catatan verifikasi") ||
      lowLbl.includes("keselamatan")
    ) {
      return {
        type: "peringatan",
        label: split.label,
        body: split.body,
      };
    }
    if (
      lowLbl === "kesimpulan" ||
      lowLbl === "kesimpulkan" ||
      lowLbl.includes("inti pembelajaran") ||
      lowLbl.includes("pelajaran utama")
    ) {
      return {
        type: "kesimpulan",
        label: lowLbl === "kesimpulkan" ? "Kesimpulan" : split.label,
        body: split.body,
      };
    }
    if (lowLbl.startsWith("tips") || (isQuoteStyle && lowLbl === "catatan")) {
      return {
        type: "tips",
        label: lowLbl === "catatan" ? "Catatan EduFit" : split.label,
        body: split.body,
      };
    }
  }

  if (isQuoteStyle && cleaned) {
    return {
      type: "tips",
      label: "Catatan Penting",
      body: cleaned,
    };
  }

  return null;
}

// Deteksi rumus teks biasa bila dosen tidak memakai Insert Equation Word
function tryParsePlainTextFormula(text: string): ParsedEquationData | null {
  const t = cleanWhitespace(text);
  if (t.length < 6 || t.length > 105) return null;
  if (!t.includes("=")) return null;
  if (/[.?!]\s+[A-Z]/.test(t)) return null;

  const looksLikeFormula =
    /^(imt|total nilai|tinggi loncatan|skor total|denyut nadi maksimal|dnm|hr\s*max|\d[\d,\.\s]*[+\-×x*/−])/i.test(
      t
    );
  if (!looksLikeFormula) return null;

  const fracMatch = t.match(
    /^([^=]+)=\s*([^\/=]+)\/\s*([^=]+?)(?:\s*([=≈].+))?$/
  );
  if (fracMatch) {
    return {
      mode: "fraction",
      rawText: t,
      left: fracMatch[1].trim(),
      numerator: fracMatch[2].trim(),
      denominator: fracMatch[3].trim(),
      right: (fracMatch[4] || "").trim(),
    };
  }

  return {
    mode: "linear",
    rawText: t,
  };
}

// Deteksi daftar poin manual bila dosen mengetik "• ", "- ", "a. ", "1) " tanpa tombol list Word
function detectManualListPrefix(text: string): {
  ordered: boolean;
  style: SubPointStyle;
  cleaned: string;
} | null {
  const t = text.trim();
  if (/^[•●▪▫○◦■\-–]\s+/.test(t)) {
    return {
      ordered: false,
      style: "bullet",
      cleaned: t.replace(/^[•●▪▫○◦■\-–]\s+/, "").trim(),
    };
  }
  if (/^\d{1,2}\)\s+/.test(t)) {
    return {
      ordered: true,
      style: "paren_number",
      cleaned: t.replace(/^\d{1,2}\)\s+/, "").trim(),
    };
  }
  if (/^[a-z]\.\s+/.test(t)) {
    return {
      ordered: true,
      style: "alpha_lower",
      cleaned: t.replace(/^[a-z]\.\s+/, "").trim(),
    };
  }
  return null;
}

const KNOWN_CHAPTER_KEYWORD_REGEX =
  /(identitas|tujuan pembelajaran|pengantar|pengertian|konsep|komponen|prosedur|panduan gerakan|norma|analisis|studi kasus|aktivitas pembelajaran|refleksi|soal formatif|asesmen formatif|latihan soal|rangkuman|glosarium|penutup)/i;

// ============================================================================
// 3. PARSER OMML EQUATION (<m:oMath>) -> ParsedEquationData
// ============================================================================
function extractMathText(el: Element): string {
  const tNodes = findAllDescendants(el, "t");
  return cleanWhitespace(tNodes.map((t) => t.textContent || "").join(""));
}

function parseOmmlElement(mathEl: Element): ParsedEquationData | null {
  const fracEl = findFirstDescendant(mathEl, "f");
  if (fracEl) {
    const numEl = findFirstDescendant(fracEl, "num");
    const denEl = findFirstDescendant(fracEl, "den");
    const numerator = numEl ? extractMathText(numEl) : "";
    const denominator = denEl ? extractMathText(denEl) : "";

    const leftParts: string[] = [];
    const rightParts: string[] = [];
    let seenFrac = false;
    const kids = getDirectChildren(mathEl);
    for (const k of kids) {
      if (k === fracEl || findFirstDescendant(k, "f") === fracEl) {
        seenFrac = true;
        continue;
      }
      const txt = extractMathText(k);
      if (!txt) continue;
      if (!seenFrac) leftParts.push(txt);
      else rightParts.push(txt);
    }

    const leftClean = cleanWhitespace(leftParts.join(" "))
      .replace(/=\s*$/, "")
      .trim();
    const rightClean = cleanWhitespace(rightParts.join(" "));
    const rawCombined = `${leftClean ? `${leftClean} = ` : ""}(${numerator}) / (${denominator})${
      rightClean ? ` ${rightClean}` : ""
    }`;

    return {
      mode: "fraction",
      rawText: rawCombined,
      left: leftClean || "Hasil",
      numerator,
      denominator,
      right: rightClean,
    };
  }

  const linearText = extractMathText(mathEl);
  if (!linearText) return null;
  return {
    mode: "linear",
    rawText: linearText,
  };
}

// ============================================================================
// 4. PARSER NATIVE DOCX (JSZip + XML DOMParser + SMART HEURISTIC FALLBACK)
// ============================================================================
function mapWordNumFmtToSubPointStyle(numFmt: string): {
  ordered: boolean;
  style: SubPointStyle;
} {
  const f = numFmt.toLowerCase();
  if (f === "bullet") return { ordered: false, style: "bullet" };
  if (f === "lowerletter") return { ordered: true, style: "alpha_lower" };
  if (f === "upperletter") return { ordered: true, style: "alpha_upper" };
  if (f === "decimal") return { ordered: true, style: "number" };
  return { ordered: true, style: "number" };
}

export async function parseDocxToEduFitMateri(
  file: File
): Promise<DocumentImportResult> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  const docXmlStr = await zip.file("word/document.xml")?.async("string");
  if (!docXmlStr) {
    throw new Error(
      "File .docx tidak valid: word/document.xml tidak ditemukan."
    );
  }

  const parser = new DOMParser();
  const docXml = parser.parseFromString(docXmlStr, "application/xml");

  // 4A. Peta Relasi Gambar (rId -> word/media/xxx)
  const ridToMediaPath: Record<string, string> = {};
  const relsXmlStr = await zip
    .file("word/_rels/document.xml.rels")
    ?.async("string");
  if (relsXmlStr) {
    const relsXml = parser.parseFromString(relsXmlStr, "application/xml");
    const rels = findAllDescendants(relsXml.documentElement, "Relationship");
    for (const rel of rels) {
      const id = getAttr(rel, "Id");
      const target = getAttr(rel, "Target");
      if (id && target && target.toLowerCase().includes("media/")) {
        const normalized = target.startsWith("word/")
          ? target
          : `word/${target.replace(/^\/+/, "")}`;
        ridToMediaPath[id] = normalized;
      }
    }
  }

  // 4B. Peta Numbering (numId -> level -> numFmt)
  const numIdToStyle: Record<
    string,
    Record<number, { ordered: boolean; style: SubPointStyle }>
  > = {};
  const numberingXmlStr = await zip.file("word/numbering.xml")?.async("string");
  if (numberingXmlStr) {
    const numXml = parser.parseFromString(numberingXmlStr, "application/xml");
    const abstractMap: Record<
      string,
      Record<number, { ordered: boolean; style: SubPointStyle }>
    > = {};

    const abstractNums = findAllDescendants(
      numXml.documentElement,
      "abstractNum"
    );
    for (const abs of abstractNums) {
      const absId = getAttr(abs, "abstractNumId");
      if (!absId) continue;
      abstractMap[absId] = {};
      const lvls = getDirectChildren(abs, "lvl");
      for (const lvl of lvls) {
        const ilvl = Number(getAttr(lvl, "ilvl") || "0");
        const numFmtEl = findFirstDescendant(lvl, "numFmt");
        const numFmt = getAttr(numFmtEl, "val") || "decimal";
        const lvlTextEl = findFirstDescendant(lvl, "lvlText");
        const lvlText = getAttr(lvlTextEl, "val") || "";
        const mapped = mapWordNumFmtToSubPointStyle(numFmt);
        if (mapped.style === "number" && lvlText.includes(")")) {
          mapped.style = "paren_number";
        }
        abstractMap[absId][ilvl] = mapped;
      }
    }

    const nums = findAllDescendants(numXml.documentElement, "num");
    for (const numEl of nums) {
      const numId = getAttr(numEl, "numId");
      const absRef = findFirstDescendant(numEl, "abstractNumId");
      const absId = getAttr(absRef, "val");
      if (numId && absId && abstractMap[absId]) {
        numIdToStyle[numId] = abstractMap[absId];
      }
    }
  }

  // 4C. Peta Style Name (styleId -> canonical name)
  const styleIdToName: Record<string, string> = {};
  const stylesXmlStr = await zip.file("word/styles.xml")?.async("string");
  if (stylesXmlStr) {
    const stylesXml = parser.parseFromString(stylesXmlStr, "application/xml");
    const styles = findAllDescendants(stylesXml.documentElement, "style");
    for (const st of styles) {
      const sid = getAttr(st, "styleId");
      const nameEl = findFirstDescendant(st, "name");
      const sname = getAttr(nameEl, "val") || sid;
      if (sid) styleIdToName[sid] = sname;
    }
  }

  // 4D. Ekstraksi Media Unik
  const mediaFiles: ExtractedMediaFile[] = [];
  const mediaPathToKey: Record<string, string> = {};

  const ensureMediaExtracted = async (
    mediaPath: string
  ): Promise<string | null> => {
    if (mediaPathToKey[mediaPath]) return mediaPathToKey[mediaPath];
    const zipEntry = zip.file(mediaPath);
    if (!zipEntry) return null;
    const rawBuf = await zipEntry.async("arraybuffer");
    const fname =
      mediaPath.split("/").pop() || `image_${mediaFiles.length + 1}.jpg`;
    const mimeType = guessMimeFromFilename(fname);
    const blob = new Blob([rawBuf], { type: mimeType });
    const key = `__EDUFIT_MEDIA_${mediaFiles.length}__`;
    const previewUrl = URL.createObjectURL(blob);
    mediaFiles.push({
      key,
      filename: fname,
      mimeType,
      blob,
      previewUrl,
      sizeBytes: blob.size,
    });
    mediaPathToKey[mediaPath] = key;
    return key;
  };

  // 4E. Traverse Body Elements -> ParsedDocNode[]
  const body = findFirstDescendant(docXml.documentElement, "body");
  if (!body) {
    throw new Error("Struktur body dokumen Word tidak ditemukan.");
  }

  const parsedNodes: ParsedDocNode[] = [];
  const bodyChildren = getDirectChildren(body);
  let seenAnyHeading1 = false;
  let inQuizSection = false;

  for (const el of bodyChildren) {
    const tag = getLocalName(el);

    if (tag === "tbl") {
      const trNodes = getDirectChildren(el, "tr");
      const tableRows: string[][] = [];
      for (const tr of trNodes) {
        const tcNodes = getDirectChildren(tr, "tc");
        const rowCells: string[] = [];
        for (const tc of tcNodes) {
          const pNodes = findAllDescendants(tc, "p");
          const cellLines = pNodes
            .map((p) => {
              const tParts = findAllDescendants(p, "t").map(
                (t) => t.textContent || ""
              );
              return cleanWhitespace(tParts.join(""));
            })
            .filter(Boolean);
          rowCells.push(cellLines.join(" "));
        }
        if (rowCells.some((c) => c.trim() !== "")) {
          tableRows.push(rowCells);
        }
      }
      if (tableRows.length >= 2) {
        parsedNodes.push({ kind: "table", text: "", tableRows });
      }
      continue;
    }

    if (tag !== "p") continue;

    const pPr = findFirstDescendant(el, "pPr");
    const pStyleEl = pPr ? findFirstDescendant(pPr, "pStyle") : null;
    const rawStyleId = getAttr(pStyleEl, "val");
    const styleName = (
      styleIdToName[rawStyleId] ||
      rawStyleId ||
      ""
    ).toLowerCase();

    // Cek gambar inline (a:blip)
    const blips = findAllDescendants(el, "blip");
    const extractedImgKeys: string[] = [];
    for (const blip of blips) {
      const rId = getAttr(blip, "embed");
      const mediaPath = rId ? ridToMediaPath[rId] : "";
      if (mediaPath) {
        const mKey = await ensureMediaExtracted(mediaPath);
        if (mKey) extractedImgKeys.push(mKey);
      }
    }

    // Cek OMML equation (<m:oMath>)
    const oMathEls = findAllDescendants(el, "oMath");
    let parsedEq: ParsedEquationData | null = null;
    if (oMathEls.length > 0) {
      parsedEq = parseOmmlElement(oMathEls[0]);
    }

    // Ekstrak teks non-math, format bold/italic, dan ukuran huruf (pt)
    const runTextParts: string[] = [];
    let italicRunCount = 0;
    let totalTextRuns = 0;
    let boldRunCount = 0;
    let maxFontSizePt = 0;

    for (const child of getDirectChildren(el)) {
      const cTag = getLocalName(child);
      if (cTag === "r" || cTag === "hyperlink") {
        const runs = cTag === "r" ? [child] : findAllDescendants(child, "r");
        for (const r of runs) {
          const rPr = findFirstDescendant(r, "rPr");
          const tNodes = findAllDescendants(r, "t");
          const brNodes = findAllDescendants(r, "br");
          let rTxt = tNodes.map((t) => t.textContent || "").join("");
          if (brNodes.length > 0) rTxt += "\n";
          if (rTxt.trim()) {
            totalTextRuns++;
            if (rPr && findFirstDescendant(rPr, "i")) italicRunCount++;
            if (rPr && findFirstDescendant(rPr, "b")) boldRunCount++;
            const szEl = rPr ? findFirstDescendant(rPr, "sz") : null;
            const szHalfPt = Number(getAttr(szEl, "val") || "0");
            if (szHalfPt > 0) {
              maxFontSizePt = Math.max(maxFontSizePt, szHalfPt / 2);
            }
          }
          runTextParts.push(rTxt);
        }
      }
    }

    const plainText = cleanWhitespace(runTextParts.join(""));
    const isAllItalic = totalTextRuns > 0 && italicRunCount === totalTextRuns;
    const isAllBold = totalTextRuns > 0 && boldRunCount === totalTextRuns;

    if (extractedImgKeys.length > 0 && !plainText && !parsedEq) {
      for (const mKey of extractedImgKeys) {
        parsedNodes.push({ kind: "image", text: "", mediaKey: mKey });
      }
      continue;
    }

    if (parsedEq && !plainText) {
      parsedNodes.push({
        kind: "equation",
        text: parsedEq.rawText,
        equation: parsedEq,
      });
      continue;
    }

    if (extractedImgKeys.length > 0) {
      for (const mKey of extractedImgKeys) {
        parsedNodes.push({ kind: "image", text: "", mediaKey: mKey });
      }
    }

    if (!plainText && !parsedEq) continue;

    // Smart Shortcode [KALKULATOR: IMT], [VIDEO: ...], dll.
    const sc = detectShortcode(plainText);
    if (sc) {
      parsedNodes.push({ kind: "shortcode", text: plainText, ...sc });
      continue;
    }

    // ------------------------------------------------------------------------
    // PRIORITAS 1: STYLE BAWAAN RESMI MICROSOFT WORD
    // ------------------------------------------------------------------------
    if (styleName === "title") {
      parsedNodes.push({ kind: "title", text: plainText });
      continue;
    }
    if (styleName === "subtitle") {
      parsedNodes.push({ kind: "subtitle", text: plainText });
      continue;
    }
    if (styleName === "heading 1" || styleName === "heading1") {
      seenAnyHeading1 = true;
      inQuizSection = /(soal formatif|asesmen formatif|latihan soal)/i.test(
        plainText
      );
      parsedNodes.push({ kind: "heading1", text: plainText });
      continue;
    }
    if (styleName === "heading 2" || styleName === "heading2") {
      parsedNodes.push({ kind: "heading2", text: plainText });
      continue;
    }
    if (styleName === "heading 3" || styleName === "heading3") {
      parsedNodes.push({ kind: "heading3", text: plainText });
      continue;
    }
    if (
      styleName === "caption" ||
      /^(gambar|tabel)\s*\d+\s*[:\.\-—]/i.test(plainText)
    ) {
      parsedNodes.push({ kind: "caption", text: plainText });
      continue;
    }
    if (styleName.includes("quote")) {
      parsedNodes.push({ kind: "quote", text: plainText });
      continue;
    }

    // List resmi Word (numPr atau ListBullet / ListNumber)
    const numPr = pPr ? findFirstDescendant(pPr, "numPr") : null;
    if (
      numPr ||
      styleName.includes("list bullet") ||
      styleName.includes("listbullet") ||
      styleName.includes("list number") ||
      styleName.includes("listnumber")
    ) {
      const ilvlEl = numPr ? findFirstDescendant(numPr, "ilvl") : null;
      const numIdEl = numPr ? findFirstDescendant(numPr, "numId") : null;
      const ilvl = Number(getAttr(ilvlEl, "val") || "0");
      const numId = getAttr(numIdEl, "val");

      let ordered = styleName.includes("number");
      let lStyle: SubPointStyle = ordered ? "number" : "bullet";
      if (numId && numIdToStyle[numId] && numIdToStyle[numId][ilvl]) {
        ordered = numIdToStyle[numId][ilvl].ordered;
        lStyle = numIdToStyle[numId][ilvl].style;
      }

      parsedNodes.push({
        kind: "list_item",
        text: plainText,
        listOrdered: ordered,
        listStyle: lStyle,
        listLevel: ilvl,
        isItalic: isAllItalic,
        isBold: isAllBold,
      });
      continue;
    }

    // ------------------------------------------------------------------------
    // PRIORITAS 2: DETEKSI CERDAS UNTUK NASKAH DOSEN TANPA STYLE WORD
    // (Mengatasi masalah naskah yang hanya di-Bold / ketik manual di Normal)
    // ------------------------------------------------------------------------
    // 2A. Deteksi Title & Subtitle di awal dokumen
    if (!seenAnyHeading1 && parsedNodes.length < 3) {
      const hasTitleAlready = parsedNodes.some((n) => n.kind === "title");
      if (
        !hasTitleAlready &&
        (/^unit\s+\d+/i.test(plainText) ||
          (maxFontSizePt >= 14.5 && plainText.length < 130) ||
          (isAllBold && plainText.length < 110 && !/^[A-L]\.\s+/.test(plainText)))
      ) {
        parsedNodes.push({ kind: "title", text: plainText });
        continue;
      }
      if (
        hasTitleAlready &&
        !parsedNodes.some((n) => n.kind === "subtitle") &&
        plainText.length < 110 &&
        /(edufit|kelas\s*(x|xi|xii|10|11|12)|fase\s+[ef]|pjok)/i.test(plainText) &&
        !/^[A-L]\.\s+/.test(plainText)
      ) {
        parsedNodes.push({ kind: "subtitle", text: plainText });
        continue;
      }
    }

    // 2B. Deteksi Heading 1 (A. ..., B. ..., s.d. L. ...) dengan pelindung opsi soal A-E
    const h1Match = plainText.match(/^([A-L])\.\s+(.+)$/);
    if (h1Match) {
      const letter = h1Match[1].toUpperCase();
      const restText = h1Match[2].trim();
      const isKnownChapter = KNOWN_CHAPTER_KEYWORD_REGEX.test(restText);
      const isQuizOptionLetter = ["A", "B", "C", "D", "E"].includes(letter);
      const looksLikeRealH1 =
        (!inQuizSection || !isQuizOptionLetter || isKnownChapter) &&
        (isAllBold ||
          maxFontSizePt >= 13 ||
          isKnownChapter ||
          (restText.length <= 80 && !restText.endsWith(".")));

      if (looksLikeRealH1) {
        seenAnyHeading1 = true;
        inQuizSection = /(soal formatif|asesmen formatif|latihan soal)/i.test(
          restText
        );
        parsedNodes.push({ kind: "heading1", text: plainText });
        continue;
      }
    }

    // 2C. Deteksi Heading 2 (1. Sub-Bab...) vs Numbered List Manual
    if (/^\d{1,2}\.\s+\S+/.test(plainText)) {
      const looksLikeSubChapter =
        !inQuizSection &&
        plainText.length <= 100 &&
        (isAllBold || maxFontSizePt >= 12.5) &&
        (!plainText.endsWith(".") || plainText.length < 65);

      if (looksLikeSubChapter) {
        parsedNodes.push({ kind: "heading2", text: plainText });
      } else {
        parsedNodes.push({
          kind: "list_item",
          text: plainText.replace(/^\d{1,2}\.\s+/, "").trim(),
          listOrdered: true,
          listStyle: "number",
          listLevel: 0,
          isItalic: isAllItalic,
          isBold: isAllBold,
        });
      }
      continue;
    }

    // 2D. Deteksi Heading 3 (Tahap 1 — ..., atau sub-langkah bold)
    if (
      (/^Tahap\s+\d+/i.test(plainText) ||
        (/^[a-z]\.\s+/.test(plainText) && isAllBold && plainText.length < 85)) &&
      plainText.length < 90
    ) {
      parsedNodes.push({ kind: "heading3", text: plainText });
      continue;
    }

    // 2E. Deteksi Daftar Poin Manual (•, -, a., 1))
    const manualList = detectManualListPrefix(plainText);
    if (manualList) {
      parsedNodes.push({
        kind: "list_item",
        text: manualList.cleaned,
        listOrdered: manualList.ordered,
        listStyle: manualList.style,
        listLevel: 0,
        isItalic: isAllItalic,
        isBold: isAllBold,
      });
      continue;
    }

    // 2F. Persamaan OMML atau Rumus Teks Biasa
    if (parsedEq) {
      parsedNodes.push({
        kind: "equation",
        text: `${plainText} ${parsedEq.rawText}`.trim(),
        equation: parsedEq,
      });
      continue;
    }

    const plainFormula = tryParsePlainTextFormula(plainText);
    if (plainFormula) {
      parsedNodes.push({
        kind: "equation",
        text: plainFormula.rawText,
        equation: plainFormula,
      });
      continue;
    }

    // Default: Paragraf biasa
    parsedNodes.push({
      kind: "paragraph",
      text: plainText,
      isItalic: isAllItalic,
      isBold: isAllBold,
    });
  }

  return buildBlocksFromParsedNodes({
    sourceFormat: "docx",
    fileName: file.name,
    nodes: parsedNodes,
    mediaFiles,
  });
}

// ============================================================================
// 5. COMPILER UNIVERSAL: ParsedDocNode[] -> ContentBlock[] (19 BLOK EDUFIT)
// ============================================================================
function buildListBlockFromItems(
  items: ParsedDocNode[],
  options?: { headingCode?: string; title?: string; introText?: string }
): ContentBlock {
  const firstStyle: SubPointStyle = items[0]?.listStyle || "bullet";
  const subPoints: SubPointItem[] = [];

  for (const item of items) {
    const lvl = item.listLevel || 0;
    const raw = item.text
      .replace(/^(\d+[\.\)]\s*|[a-zA-Z][\.\)]\s*|[•\-*]\s*)/, "")
      .trim();
    const colon = splitColonLabel(raw);

    if (lvl > 0 && subPoints.length > 0) {
      const parentSp = subPoints[subPoints.length - 1];
      const existingNested = parentSp.nestedPoints || [];
      const np: NestedPointItem = {
        id: genId(),
        code: formatPointBadge(
          item.listStyle || "paren_number",
          existingNested.length
        ),
        title: colon && colon.body ? colon.label : "",
        text: colon && colon.body ? colon.body : raw,
      };
      parentSp.nestedPoints = [...existingNested, np];
      parentSp.nestedPointStyle = item.listStyle || "paren_number";
    } else {
      subPoints.push({
        id: genId(),
        code: formatPointBadge(firstStyle, subPoints.length),
        title: colon && colon.body ? colon.label : "",
        text: colon && colon.body ? colon.body : raw,
        extraParagraph: "",
        nestedPointStyle: "paren_number",
        nestedPoints: [],
        attachedBlocks: [],
      });
    }
  }

  return {
    id: genId(),
    type: "list",
    headingCode: options?.headingCode || "",
    title: options?.title || "",
    introText: options?.introText || "",
    listStyle: firstStyle,
    subPointStyle: firstStyle,
    subPoints,
    items: subPoints.map((sp) =>
      sp.title ? `${sp.title}: ${sp.text}` : sp.text
    ),
    listFooterNote: "",
    value: "",
  };
}

function buildShortcodeBlock(node: ParsedDocNode): ContentBlock {
  const id = genId();
  if (node.shortcodeType === "imt_calc") {
    return {
      id,
      type: "formula",
      overline: "SIMULASI IMT OTOMATIS EDUFIT",
      title: node.shortcodeTitle || "Kalkulator Simulasi IMT",
      formulaMode: "imt_calc",
      formulaResultLabel: "Rentang Normal:",
      formulaResult: "18,5 – 24,9 kg/m²",
      formulaCategoryBadge: "INTERAKTIF",
      value: "",
    };
  }
  if (node.shortcodeType === "tkji_calc") {
    return {
      id,
      type: "formula",
      overline: "SIMULASI SKOR 5 POS TKJI",
      title: node.shortcodeTitle || "Kalkulator Simulasi Skor TKJI",
      formulaMode: "tkji_calc",
      formulaResultLabel: "Skor Maksimal:",
      formulaResult: "25 Poin",
      formulaCategoryBadge: "USIA 16–19 THN",
      value: "",
    };
  }
  if (node.shortcodeType === "fitt_simulator") {
    return {
      id,
      type: "fitt_simulator",
      overline: "SIMULASI PRINSIP FITT",
      title: node.shortcodeTitle || "Simulasi Menyusun Strategi FITT",
      fittFrequencies: [2, 3, 4],
      fittIntensities: ["Ringan", "Sedang", "Berat"],
      fittDurations: [10, 15, 20],
      fittTypes: ["Jalan cepat", "Jogging ringan", "Bersepeda"],
      value: "",
    };
  }
  if (node.shortcodeType === "tempo_simulator") {
    return {
      id,
      type: "tempo_simulator",
      simulatorTitle: node.shortcodeTitle || "Grafik Progresi Durasi Aktivitas",
      simulatorFootnote: "",
      tempoMethods: [
        {
          id: genId(),
          name: "Progresi Durasi",
          steps: [
            { label: "Minggu 1 (10m)", level: 1 },
            { label: "Minggu 2 (12m)", level: 2 },
            { label: "Minggu 3 (15m)", level: 2 },
            { label: "Minggu 4 (18m)", level: 3 },
          ],
        },
      ],
      value: "",
    };
  }
  return {
    id,
    type: "video",
    title: node.shortcodeTitle || "Video Pembelajaran",
    videoUrl: node.shortcodePayload || "",
    value: "",
  };
}

function buildTableBlockFromNode(
  tableNode: ParsedDocNode,
  captionAbove?: string,
  summaryBelow?: string
): ContentBlock {
  const rows = tableNode.tableRows || [];
  const headers = rows[0] || ["Kolom 1", "Kolom 2"];
  const bodyRows = rows.slice(1);
  const { caption, source } = parseCaptionAndSource(captionAbove || "");
  const cleanTitle = caption.replace(/^tabel\s*\d+\s*[:\.\-—]?\s*/i, "").trim();

  const variant: TableVariant = {
    id: genId(),
    label: /putra/i.test(cleanTitle)
      ? "Putra"
      : /putri/i.test(cleanTitle)
      ? "Putri"
      : "Data",
    headers,
    rows: bodyRows.length > 0 ? bodyRows : [headers.map(() => "")],
    summaryText: summaryBelow || "",
    summaryBadge: "",
  };

  return {
    id: genId(),
    type: "table",
    headingCode: "",
    tableTitle: cleanTitle || caption || "Tabel Data",
    title: cleanTitle || caption || "Tabel Data",
    tableSource: source,
    hasCategoryFilter: false,
    tableVariants: [variant],
    value: "",
  };
}

function parseSectionChildren(
  nodes: ParsedDocNode[],
  mediaFiles: ExtractedMediaFile[],
  warnings: ImportValidationWarning[],
  options: { isProcedureChapter?: boolean } = {}
): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];

    if (node.kind === "heading2") {
      const { code, cleanTitle } = stripLeadingHeadingCode(node.text);
      const subNodes: ParsedDocNode[] = [];
      let j = i + 1;
      while (j < nodes.length && nodes[j].kind !== "heading2") {
        subNodes.push(nodes[j]);
        j++;
      }

      const shouldBeProcedure =
        options.isProcedureChapter && isLikelyProcedureSubSection(subNodes);

      if (shouldBeProcedure) {
        const procBundle = buildProcedureBundle(
          code,
          cleanTitle,
          subNodes,
          mediaFiles
        );
        blocks.push(...procBundle);
      } else {
        const children = parseFlatContentNodes(subNodes, mediaFiles, warnings);
        blocks.push({
          id: genId(),
          type: "topic_section",
          headingCode: code,
          title: cleanTitle,
          value: "",
          children:
            children.length > 0
              ? children
              : [{ id: genId(), type: "paragraph", title: "", value: "" }],
        });
      }

      i = j;
      continue;
    }

    const flatChunk: ParsedDocNode[] = [];
    let j = i;
    while (j < nodes.length && nodes[j].kind !== "heading2") {
      flatChunk.push(nodes[j]);
      j++;
    }
    blocks.push(...parseFlatContentNodes(flatChunk, mediaFiles, warnings));
    i = j;
  }

  return blocks;
}

function isLikelyProcedureSubSection(subNodes: ParsedDocNode[]): boolean {
  let labelHits = 0;
  for (const n of subNodes) {
    if (n.kind !== "paragraph") continue;
    const split = splitColonLabel(n.text);
    if (!split) continue;
    const low = split.label.toLowerCase();
    if (
      low === "tujuan" ||
      low === "alat" ||
      low.includes("kesalahan") ||
      low === "tahapan" ||
      low === "ketentuan" ||
      low === "pencatatan" ||
      low === "hasil" ||
      low.includes("variasi")
    ) {
      labelHits++;
    }
  }
  return labelHits >= 2;
}

function buildProcedureBundle(
  code: string,
  title: string,
  subNodes: ParsedDocNode[],
  mediaFiles: ExtractedMediaFile[]
): ContentBlock[] {
  const proc: ContentBlock = {
    id: genId(),
    type: "procedure",
    headingCode: code,
    procCode: code,
    title,
    imageUrl: "",
    imageSource: "",
    procPurposeLabel: "Tujuan",
    procPurpose: "",
    procToolsLabel: "Alat & Fasilitas",
    procTools: "",
    procStepsHeader: "Tahapan & Ketentuan Pelaksanaan:",
    procSteps: [],
    procMistakesLabel: "Kesalahan yang Perlu Dihindari:",
    procMistakes: "",
    procVariationsLabel: "Variasi / Catatan Penting:",
    procBeginnerVariations: "",
    value: "",
  };

  const extraTrailingBlocks: ContentBlock[] = [];
  let i = 0;

  while (i < subNodes.length) {
    const n = subNodes[i];

    if (n.kind === "image" && !proc.imageUrl) {
      proc.imageUrl = n.mediaKey || "";
      if (i + 1 < subNodes.length && subNodes[i + 1].kind === "caption") {
        const { caption, source } = parseCaptionAndSource(subNodes[i + 1].text);
        proc.imageSource = source || caption;
        const mFile = mediaFiles.find((m) => m.key === n.mediaKey);
        if (mFile) mFile.suggestedCaption = caption || title;
        i += 2;
        continue;
      }
      i++;
      continue;
    }

    if (n.kind === "heading3") {
      const stepLabel = n.text;
      const stepTexts: string[] = [];
      let j = i + 1;
      while (
        j < subNodes.length &&
        subNodes[j].kind === "paragraph" &&
        !splitColonLabel(subNodes[j].text)
      ) {
        stepTexts.push(subNodes[j].text);
        j++;
      }
      proc.procSteps = [
        ...(proc.procSteps || []),
        { label: stepLabel, text: stepTexts.join("\n") },
      ];
      i = j;
      continue;
    }

    if (n.kind === "equation" && n.equation) {
      const fBlock = buildFormulaWithExamples(subNodes, i);
      extraTrailingBlocks.push(fBlock.block);
      i = fBlock.nextIndex;
      continue;
    }

    if (n.kind === "quote") {
      const call = detectCalloutFromText(n.text, true);
      if (call) {
        extraTrailingBlocks.push({
          id: genId(),
          type: "callout",
          highlightType: call.type,
          highlightCustomLabel: call.label,
          title: call.label,
          value: call.body,
          highlightPointStyle: "bullet",
          highlightPoints: [],
          highlightFooterText: "",
        });
      }
      i++;
      continue;
    }

    if (n.kind === "shortcode") {
      extraTrailingBlocks.push(buildShortcodeBlock(n));
      i++;
      continue;
    }

    if (n.kind === "paragraph") {
      const split = splitColonLabel(n.text);
      if (split) {
        const low = split.label.toLowerCase();
        if (low === "tujuan") {
          proc.procPurpose = split.body;
          i++;
          continue;
        }
        if (low.startsWith("alat")) {
          proc.procTools = split.body;
          i++;
          continue;
        }
        if (low.includes("kesalahan")) {
          proc.procMistakes = split.body;
          i++;
          continue;
        }
        if (low.includes("variasi")) {
          proc.procBeginnerVariations = split.body;
          i++;
          continue;
        }
        if (
          low === "rumus" &&
          i + 1 < subNodes.length &&
          subNodes[i + 1].kind === "equation"
        ) {
          const fBlock = buildFormulaWithExamples(subNodes, i + 1, split.body);
          extraTrailingBlocks.push(fBlock.block);
          i = fBlock.nextIndex;
          continue;
        }
        if (low === "tahapan") {
          if (split.body) {
            proc.procStepsHeader = split.body;
          }
          i++;
          continue;
        }
        proc.procSteps = [
          ...(proc.procSteps || []),
          { label: split.label, text: split.body },
        ];
        i++;
        continue;
      }

      proc.procSteps = [
        ...(proc.procSteps || []),
        { label: "Keterangan", text: n.text },
      ];
      i++;
      continue;
    }

    i++;
  }

  return [proc, ...extraTrailingBlocks];
}

function buildFormulaWithExamples(
  nodes: ParsedDocNode[],
  eqIndex: number,
  customTitle?: string
): { block: ContentBlock; nextIndex: number } {
  const eqNode = nodes[eqIndex];
  const eq = eqNode.equation!;
  const steps: FormulaStep[] = [];
  let resultText = "";
  let resultLabel = "Hasil Akhir:";
  let j = eqIndex + 1;

  while (j < nodes.length) {
    const nxt = nodes[j];
    if (nxt.kind === "paragraph") {
      const split = splitColonLabel(nxt.text);
      if (split) {
        const low = split.label.toLowerCase();
        if (low === "contoh" || low === "perhitungan") {
          j++;
          continue;
        }
        if (low === "hasil akhir" || low === "hasil") {
          resultLabel = `${split.label}:`;
          resultText = split.body;
          j++;
          continue;
        }
        if (low === "interpretasi" || low === "interpetasi") {
          resultLabel = "Interpretasi:";
          resultText = resultText ? `${resultText} — ${split.body}` : split.body;
          j++;
          continue;
        }
      }
      break;
    } else if (nxt.kind === "list_item") {
      const split = splitColonLabel(nxt.text);
      steps.push({
        label: split ? split.label : `Data ${steps.length + 1}`,
        expression: split ? split.body : nxt.text,
      });
      j++;
      continue;
    } else if (nxt.kind === "equation" && nxt.equation) {
      steps.push({
        label: "Perhitungan",
        expression: nxt.equation.rawText,
      });
      j++;
      continue;
    }
    break;
  }

  const formulaBlock: ContentBlock = {
    id: genId(),
    type: "formula",
    headingCode: "",
    overline: "Rumus & Perhitungan",
    title:
      customTitle ||
      (eq.mode === "fraction"
        ? `Rumus ${eq.left || ""}`.trim()
        : "Rumus Perhitungan"),
    formulaMode: eq.mode,
    formulaLeft: eq.left || "",
    formulaNumerator: eq.numerator || "",
    formulaDenominator: eq.denominator || "",
    formulaLinearExpr: eq.rawText,
    formulaCaseTitle: steps.length > 0 ? "Contoh Perhitungan:" : "",
    formulaSteps: steps,
    formulaResultLabel: resultLabel,
    formulaResult: resultText || eq.right || "",
    formulaCategoryBadge: "",
    value: "",
  };

  return { block: formulaBlock, nextIndex: j };
}

function parseFlatContentNodes(
  nodes: ParsedDocNode[],
  mediaFiles: ExtractedMediaFile[],
  warnings: ImportValidationWarning[]
): ContentBlock[] {
  const out: ContentBlock[] = [];
  let i = 0;

  while (i < nodes.length) {
    const n = nodes[i];

    if (n.kind === "shortcode") {
      out.push(buildShortcodeBlock(n));
      i++;
      continue;
    }

    if (n.kind === "heading3") {
      const { code, cleanTitle } = stripLeadingHeadingCode(n.text);
      const subNodes: ParsedDocNode[] = [];
      let j = i + 1;
      while (j < nodes.length && nodes[j].kind !== "heading3") {
        subNodes.push(nodes[j]);
        j++;
      }
      const subChildren = parseFlatContentNodes(subNodes, mediaFiles, warnings);
      out.push({
        id: genId(),
        type: "topic_section",
        headingCode: code,
        title: cleanTitle,
        value: "",
        children:
          subChildren.length > 0
            ? subChildren
            : [{ id: genId(), type: "paragraph", title: "", value: "" }],
      });
      i = j;
      continue;
    }

    if (n.kind === "image") {
      let caption = "";
      let source = "";
      let nextIdx = i + 1;

      if (nextIdx < nodes.length && nodes[nextIdx].kind === "caption") {
        const parsedCap = parseCaptionAndSource(nodes[nextIdx].text);
        caption = parsedCap.caption;
        source = parsedCap.source;
        nextIdx++;
      } else if (
        nextIdx < nodes.length &&
        nodes[nextIdx].kind === "paragraph" &&
        /^sumber\s*:/i.test(nodes[nextIdx].text)
      ) {
        source = nodes[nextIdx].text;
        nextIdx++;
      } else {
        warnings.push({
          severity: "info",
          section: "Gambar / Infografis",
          message:
            "Ada gambar tanpa keterangan di bawahnya. Keterangan otomatis akan ditambahkan saat Anda mengunduh versi Word Rapi.",
        });
      }

      const mFile = mediaFiles.find((m) => m.key === n.mediaKey);
      if (mFile && caption) mFile.suggestedCaption = caption;

      out.push({
        id: genId(),
        type: "figure",
        title: "",
        imageUrl: n.mediaKey || "",
        caption,
        imageSource: source,
        conclusionText: "",
        value: "",
      });
      i = nextIdx;
      continue;
    }

    if (
      n.kind === "caption" &&
      i + 1 < nodes.length &&
      nodes[i + 1].kind === "table"
    ) {
      out.push(buildTableBlockFromNode(nodes[i + 1], n.text));
      i += 2;
      continue;
    }

    if (n.kind === "table") {
      out.push(buildTableBlockFromNode(n));
      i++;
      continue;
    }

    if (n.kind === "equation" && n.equation) {
      const prevBlock = out[out.length - 1];
      let customTitle: string | undefined;
      if (
        prevBlock &&
        prevBlock.type === "paragraph" &&
        /^(rumus|perhitungan)\b/i.test(prevBlock.value) &&
        prevBlock.value.length < 70
      ) {
        customTitle = prevBlock.value.replace(/:$/, "").trim();
        out.pop();
      }
      const fRes = buildFormulaWithExamples(nodes, i, customTitle);
      out.push(fRes.block);
      i = fRes.nextIndex;
      continue;
    }

    if (n.kind === "quote" || detectCalloutFromText(n.text, false)) {
      const call = detectCalloutFromText(n.text, n.kind === "quote");
      if (call) {
        const hlPoints: string[] = [];
        let j = i + 1;
        while (j < nodes.length && nodes[j].kind === "list_item") {
          hlPoints.push(nodes[j].text);
          j++;
        }
        out.push({
          id: genId(),
          type: "callout",
          highlightType: call.type,
          highlightCustomLabel: call.label,
          title: call.label,
          value: call.body,
          highlightPointStyle: "bullet",
          highlightPoints: hlPoints,
          highlightFooterText: "",
        });
        i = j;
        continue;
      }
    }

    if (n.kind === "list_item") {
      const group: ParsedDocNode[] = [];
      let j = i;
      while (j < nodes.length && nodes[j].kind === "list_item") {
        group.push(nodes[j]);
        j++;
      }

      let introText = "";
      const prev = out[out.length - 1];
      if (
        prev &&
        prev.type === "paragraph" &&
        !prev.title &&
        prev.value.trim().endsWith(":") &&
        prev.value.length < 180
      ) {
        introText = prev.value.trim();
        out.pop();
      }

      out.push(buildListBlockFromItems(group, { introText }));
      i = j;
      continue;
    }

    if (n.kind === "paragraph" || n.kind === "caption") {
      const prev = out[out.length - 1];
      if (
        prev &&
        prev.type === "paragraph" &&
        !prev.title &&
        !n.text.trim().endsWith(":") &&
        !/^(cara membaca|hasil akhir|interpretasi|contoh|alat|tujuan)\s*:/i.test(
          n.text
        )
      ) {
        prev.value = `${prev.value}\n\n${n.text}`;
      } else {
        out.push({
          id: genId(),
          type: "paragraph",
          title: "",
          value: n.text,
        });
      }
      i++;
      continue;
    }

    i++;
  }

  return out;
}

// ============================================================================
// 5B. PARSER BAB KHUSUS (A: CP/TP, G: STUDI KASUS, H: AKTIVITAS, I: REFLEKSI,
//     J: SOAL FORMATIF, K: RANGKUMAN, L: GLOSARIUM)
// ============================================================================
function buildCpTpBlock(
  code: string,
  title: string,
  nodes: ParsedDocNode[]
): ContentBlock {
  const cpBlock: ContentBlock = {
    id: genId(),
    type: "cp_tp",
    headingCode: code || "A",
    title: title || "Identitas dan Tujuan Pembelajaran",
    cpMainLabel: "1. Elemen CP Utama",
    cpMain: "",
    cpSupportLabel: "2. Elemen Pendukung",
    cpSupport: "",
    learningFocusLabel: "3. Fokus Pembelajaran",
    learningFocus: "",
    objectivesHeader:
      "4. Tujuan Pembelajaran — Setelah mempelajari unit ini, peserta didik diharapkan mampu:",
    objectivesStyle: "number",
    objectivesList: [],
    operationalNote: "",
    value: "",
  };

  for (const n of nodes) {
    if (n.kind === "list_item") {
      cpBlock.objectivesList?.push(n.text);
      if (n.listStyle) cpBlock.objectivesStyle = n.listStyle;
      continue;
    }
    const split = splitColonLabel(n.text);
    if (split) {
      const low = split.label.toLowerCase();
      if (low.includes("cp utama")) {
        cpBlock.cpMain = split.body;
        continue;
      }
      if (low.includes("pendukung")) {
        cpBlock.cpSupport = split.body;
        continue;
      }
      if (low.includes("fokus")) {
        cpBlock.learningFocus = split.body;
        continue;
      }
    }
    if (/^setelah mempelajari/i.test(n.text)) {
      cpBlock.objectivesHeader = n.text;
      continue;
    }
    if (
      n.isItalic ||
      /^tujuan tersebut merupakan/i.test(n.text) ||
      /^rumusan operasional/i.test(n.text)
    ) {
      cpBlock.operationalNote = n.text;
    }
  }

  if (!cpBlock.objectivesList || cpBlock.objectivesList.length === 0) {
    cpBlock.objectivesList = [""];
  }
  return cpBlock;
}

function buildCaseStudyChapter(
  code: string,
  title: string,
  nodes: ParsedDocNode[],
  mediaFiles: ExtractedMediaFile[],
  warnings: ImportValidationWarning[]
): ContentBlock {
  const tableIdx = nodes.findIndex((n) => n.kind === "table");
  if (tableIdx === -1) {
    return {
      id: genId(),
      type: "section_container",
      headingCode: code,
      title,
      value: "",
      children: parseSectionChildren(nodes, mediaFiles, warnings),
    };
  }

  const tbl = nodes[tableIdx].tableRows || [];
  const headers = tbl[0] || ["Aspek", "Siswa A", "Siswa B"];
  const caseRows: CaseStudyRow[] = tbl.slice(1).map((r) => ({
    aspect: r[0] || "",
    subjectA: r[1] || "",
    subjectB: r[2] || "",
  }));

  const afterTableNodes = nodes.slice(tableIdx + 1);
  let keyTakeaway = "";
  const remainingAfterTable: ParsedDocNode[] = [];
  for (const n of afterTableNodes) {
    const call = detectCalloutFromText(n.text, n.kind === "quote");
    if (call && call.type === "kesimpulan" && !keyTakeaway) {
      keyTakeaway = call.body;
      continue;
    }
    remainingAfterTable.push(n);
  }

  const caseBlock: ContentBlock = {
    id: genId(),
    type: "case_study",
    headingCode: "",
    title: "Perbandingan Data Kasus",
    caseSubjectALabel: headers[1] || "Siswa A",
    caseSubjectBLabel: headers[2] || "Siswa B",
    caseRows,
    caseKeyTakeawayLabel: "Pelajaran Utama:",
    caseKeyTakeaway: keyTakeaway,
    value: "",
  };

  const extraChildren = parseSectionChildren(
    remainingAfterTable,
    mediaFiles,
    warnings
  );
  if (extraChildren.length === 0) {
    caseBlock.headingCode = code;
    caseBlock.title = title;
    return caseBlock;
  }

  return {
    id: genId(),
    type: "section_container",
    headingCode: code,
    title,
    value: "",
    children: [caseBlock, ...extraChildren],
  };
}

function buildLearningActivityChapter(
  code: string,
  title: string,
  nodes: ParsedDocNode[],
  mediaFiles: ExtractedMediaFile[],
  warnings: ImportValidationWarning[]
): ContentBlock {
  const actBlock: ContentBlock = {
    id: genId(),
    type: "learning_activity",
    headingCode: code,
    title,
    activityOptionATitle: "Pilihan A — Praktik Opsional",
    activityOptionAText: "",
    activityOptionBTitle: "Pilihan B — Analisis Data Simulasi",
    activityOptionBText: "",
    activityNote: "",
    value: "",
  };

  const extraNodes: ParsedDocNode[] = [];
  let mode: "none" | "A" | "B" = "none";
  const optALines: string[] = [];
  const optBLines: string[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.kind === "heading2" || n.kind === "heading3") {
      const clean = stripLeadingHeadingCode(n.text).cleanTitle;
      if (/pilihan\s*a/i.test(clean)) {
        actBlock.activityOptionATitle = clean;
        mode = "A";
        continue;
      }
      if (/pilihan\s*b/i.test(clean)) {
        actBlock.activityOptionBTitle = clean;
        mode = "B";
        continue;
      }
    }

    if (
      n.kind === "table" ||
      n.kind === "equation" ||
      n.kind === "image" ||
      n.kind === "shortcode" ||
      (n.kind === "caption" && nodes[i + 1]?.kind === "table")
    ) {
      extraNodes.push(n);
      continue;
    }

    if (n.kind === "quote") {
      const call = detectCalloutFromText(n.text, true);
      actBlock.activityNote = call ? call.body : n.text;
      continue;
    }

    if (n.kind === "paragraph" || n.kind === "list_item") {
      if (mode === "A") optALines.push(n.text);
      else if (mode === "B") optBLines.push(n.text);
      else extraNodes.push(n);
    }
  }

  actBlock.activityOptionAText = optALines.join("\n");
  actBlock.activityOptionBText = optBLines.join("\n");

  if (extraNodes.length === 0) {
    return actBlock;
  }

  const extraBlocks = parseFlatContentNodes(extraNodes, mediaFiles, warnings);
  actBlock.headingCode = "";
  return {
    id: genId(),
    type: "section_container",
    headingCode: code,
    title,
    value: "",
    children: [actBlock, ...extraBlocks],
  };
}

function buildReflectionBlock(
  code: string,
  title: string,
  nodes: ParsedDocNode[]
): ContentBlock {
  let prompt = "";
  let guide = "";
  let sample = "";

  for (const n of nodes) {
    if (
      n.kind !== "paragraph" &&
      n.kind !== "list_item" &&
      n.kind !== "quote"
    ) {
      continue;
    }
    const split = splitColonLabel(n.text);
    if (split) {
      const low = split.label.toLowerCase();
      if (low.includes("panduan")) {
        guide = split.body;
        continue;
      }
      if (low.includes("acuan") || low.includes("kunci")) {
        sample = split.body;
        continue;
      }
    }
    if (!prompt) prompt = n.text;
    else if (!guide) guide = n.text;
  }

  return {
    id: genId(),
    type: "reflection",
    headingCode: code || "I",
    title: title || "Refleksi Pemahaman",
    reflectionPrompt: prompt,
    reflectionGuideLabel: "Panduan Refleksi:",
    reflectionGuide: guide,
    reflectionSampleAnswer: sample,
    value: "",
  };
}

function buildQuizBlocks(
  code: string,
  title: string,
  nodes: ParsedDocNode[],
  warnings: ImportValidationWarning[]
): ContentBlock[] {
  const groups: ParsedDocNode[][] = [];
  let curGroup: ParsedDocNode[] = [];

  for (const n of nodes) {
    if (
      (n.kind === "heading2" || n.kind === "heading3") &&
      curGroup.length > 0
    ) {
      groups.push(curGroup);
      curGroup = [];
      continue;
    }
    if (n.kind === "paragraph" && /^periksa jawaban$/i.test(n.text.trim())) {
      continue;
    }
    curGroup.push(n);
  }
  if (curGroup.length > 0) groups.push(curGroup);

  const out: ContentBlock[] = [];
  groups.forEach((grp, gIdx) => {
    let question = "";
    const options: { key: string; text: string }[] = [];
    let correctOption = "";
    let explanation = "";

    for (const n of grp) {
      const txt = n.text.trim();
      const optMatch = txt.match(/^([A-E])[\.\)]\s+(.+)$/);
      if (optMatch) {
        options.push({
          key: optMatch[1].toUpperCase(),
          text: optMatch[2].trim(),
        });
        continue;
      }
      const split = splitColonLabel(txt);
      if (split) {
        const low = split.label.toLowerCase();
        if (low === "kunci" || low === "kunci jawaban" || low === "jawaban") {
          const letterMatch = split.body.toUpperCase().match(/[A-E]/);
          if (letterMatch) correctOption = letterMatch[0];
          continue;
        }
        if (low === "pembahasan" || low === "penjelasan") {
          explanation = split.body;
          continue;
        }
      }
      if (!question && (n.kind === "paragraph" || n.kind === "list_item")) {
        question = txt;
      }
    }

    if (!correctOption) {
      correctOption = options[0]?.key || "A";
      warnings.push({
        severity: "warning",
        section: title || "Soal Latihan",
        message: `Soal #${gIdx + 1} belum memiliki baris "Kunci: [A-E]". Kunci sementara diatur ke "${correctOption}".`,
      });
    }

    out.push({
      id: genId(),
      type: "quiz",
      headingCode: gIdx === 0 ? code || "J" : "",
      title:
        groups.length > 1
          ? `${title} #${gIdx + 1}`
          : title || "Soal Latihan",
      question,
      options:
        options.length >= 2
          ? options
          : [
              { key: "A", text: "" },
              { key: "B", text: "" },
              { key: "C", text: "" },
              { key: "D", text: "" },
            ],
      correctOption,
      explanation,
      value: "",
    });
  });

  return out;
}

function buildGlossaryBlock(
  code: string,
  title: string,
  nodes: ParsedDocNode[]
): ContentBlock {
  const glossaryItems: GlossaryItem[] = [];

  for (const n of nodes) {
    if (n.kind === "table" && n.tableRows) {
      const rows = n.tableRows;
      const startIdx =
        rows[0] && /istilah/i.test(rows[0][0] || "") ? 1 : 0;
      for (let r = startIdx; r < rows.length; r++) {
        const term = (rows[r][0] || "").trim();
        const definition = (rows[r][1] || "").trim();
        if (term && definition) {
          glossaryItems.push({ term, definition });
        }
      }
    } else if (n.kind === "paragraph" || n.kind === "list_item") {
      const split = splitColonLabel(n.text);
      if (split && split.body) {
        glossaryItems.push({ term: split.label, definition: split.body });
      }
    }
  }

  return {
    id: genId(),
    type: "glossary",
    headingCode: code || "L",
    title: title || "Glosarium",
    glossaryItems:
      glossaryItems.length > 0
        ? glossaryItems
        : [{ term: "", definition: "" }],
    value: "",
  };
}

export function buildBlocksFromParsedNodes(params: {
  sourceFormat: "docx" | "pdf";
  fileName: string;
  nodes: ParsedDocNode[];
  mediaFiles: ExtractedMediaFile[];
}): DocumentImportResult {
  const { sourceFormat, fileName, nodes, mediaFiles } = params;
  const warnings: ImportValidationWarning[] = [];

  let unitName = "";
  let detectedGrade: 10 | 11 | 12 | null = detectGradeFromText(fileName);
  let coverMediaKey: string | null = null;
  let triggerQuestion = "";

  const firstH1Idx = nodes.findIndex((n) => n.kind === "heading1");
  const headerNodes = firstH1Idx >= 0 ? nodes.slice(0, firstH1Idx) : [];
  const bodyNodes = firstH1Idx >= 0 ? nodes.slice(firstH1Idx) : nodes;

  for (const hn of headerNodes) {
    if (hn.kind === "title" && !unitName) {
      unitName = hn.text;
    } else if (hn.kind === "subtitle") {
      const g = detectGradeFromText(hn.text);
      if (g) detectedGrade = g;
    } else if (hn.kind === "image" && !coverMediaKey) {
      coverMediaKey = hn.mediaKey || null;
    } else if (
      !unitName &&
      hn.kind === "paragraph" &&
      /^unit\s+\d+/i.test(hn.text)
    ) {
      unitName = hn.text;
    }
  }

  if (!unitName) {
    unitName = fileName
      .replace(/\.(docx|pdf)$/i, "")
      .replace(/_/g, " ")
      .trim();
    warnings.push({
      severity: "info",
      section: "Judul Unit",
      message: `Judul utama belum terdeteksi di baris awal. Judul sementara memakai nama file ("${unitName}") dan bisa diubah langsung di atas.`,
    });
  }

  const chapters: { heading: ParsedDocNode | null; items: ParsedDocNode[] }[] =
    [];
  let curChap: {
    heading: ParsedDocNode | null;
    items: ParsedDocNode[];
  } | null = null;

  for (const n of bodyNodes) {
    if (n.kind === "heading1") {
      if (curChap) chapters.push(curChap);
      curChap = { heading: n, items: [] };
    } else {
      if (!curChap) curChap = { heading: null, items: [] };
      curChap.items.push(n);
    }
  }
  if (curChap) chapters.push(curChap);

  const finalBlocks: ContentBlock[] = [];

  for (const chap of chapters) {
    if (!chap.heading) {
      finalBlocks.push(
        ...parseFlatContentNodes(chap.items, mediaFiles, warnings)
      );
      continue;
    }

    const { code, cleanTitle } = stripLeadingHeadingCode(chap.heading.text);
    const lowTitle = cleanTitle.toLowerCase();

    if (
      lowTitle.includes("identitas") ||
      lowTitle.includes("tujuan pembelajaran")
    ) {
      finalBlocks.push(buildCpTpBlock(code, cleanTitle, chap.items));
    } else if (lowTitle.includes("studi kasus")) {
      finalBlocks.push(
        buildCaseStudyChapter(code, cleanTitle, chap.items, mediaFiles, warnings)
      );
    } else if (lowTitle.includes("aktivitas pembelajaran")) {
      finalBlocks.push(
        buildLearningActivityChapter(
          code,
          cleanTitle,
          chap.items,
          mediaFiles,
          warnings
        )
      );
    } else if (lowTitle.startsWith("refleksi")) {
      const refBlk = buildReflectionBlock(code, cleanTitle, chap.items);
      if (refBlk.reflectionPrompt) triggerQuestion = refBlk.reflectionPrompt;
      finalBlocks.push(refBlk);
    } else if (
      lowTitle.includes("soal formatif") ||
      lowTitle.includes("asesmen formatif") ||
      lowTitle.includes("latihan soal")
    ) {
      finalBlocks.push(
        ...buildQuizBlocks(code, cleanTitle, chap.items, warnings)
      );
    } else if (lowTitle.startsWith("rangkuman")) {
      const listNodes = chap.items.filter(
        (x) => x.kind === "list_item" || x.kind === "paragraph"
      );
      const rangkumanBlk = buildListBlockFromItems(
        listNodes.map((x) => ({
          ...x,
          kind: "list_item",
          listOrdered: true,
          listStyle: "number",
          listLevel: 0,
        })),
        { headingCode: code || "K", title: cleanTitle || "Rangkuman" }
      );
      finalBlocks.push(rangkumanBlk);
    } else if (lowTitle.startsWith("glosarium")) {
      finalBlocks.push(buildGlossaryBlock(code, cleanTitle, chap.items));
    } else {
      const isProcedureChapter =
        lowTitle.includes("prosedur") || lowTitle.includes("panduan gerakan");
      const children = parseSectionChildren(chap.items, mediaFiles, warnings, {
        isProcedureChapter,
      });

      finalBlocks.push({
        id: genId(),
        type: "section_container",
        headingCode: code,
        title: cleanTitle,
        sectionSummary: "",
        value: "",
        children:
          children.length > 0
            ? children
            : [{ id: genId(), type: "paragraph", title: "", value: "" }],
      });
    }
  }

  let totalBlocks = 0;
  let totalTables = 0;
  let totalFormulas = 0;
  let totalProcedures = 0;
  let totalQuizzes = 0;
  let totalGlossaryTerms = 0;
  let hasReflection = false;

  const countRec = (list: ContentBlock[]) => {
    for (const b of list) {
      totalBlocks++;
      if (b.type === "table") totalTables++;
      if (b.type === "formula") totalFormulas++;
      if (b.type === "procedure") totalProcedures++;
      if (b.type === "quiz") totalQuizzes++;
      if (b.type === "glossary") {
        totalGlossaryTerms += (b.glossaryItems || []).filter(
          (g) => g.term
        ).length;
      }
      if (b.type === "reflection") hasReflection = true;
      if (b.children?.length) countRec(b.children);
    }
  };
  countRec(finalBlocks);

  if (!hasReflection) {
    warnings.push({
      severity: "info",
      section: "Refleksi Pemahaman",
      message:
        'Bagian "Refleksi Pemahaman" otomatis dilengkapi agar unit siap disimpan tanpa kendala.',
    });
  }

  if (!coverMediaKey && mediaFiles.length > 0) {
    warnings.push({
      severity: "info",
      section: "Sampul Unit",
      message:
        "Pilih salah satu gambar di bawah sebagai Sampul Unit, atau unggah sampul terpisah nanti.",
    });
  }

  return {
    sourceFormat,
    fileName,
    unitName,
    detectedGrade,
    triggerQuestion,
    coverMediaKey,
    blocks: finalBlocks,
    mediaFiles,
    warnings,
    stats: {
      totalChapters: finalBlocks.length,
      totalBlocks,
      totalImages: mediaFiles.length,
      totalTables,
      totalFormulas,
      totalProcedures,
      totalQuizzes,
      totalGlossaryTerms,
      hasReflection,
      hasCoverImage: Boolean(coverMediaKey),
    },
  };
}

// ============================================================================
// 6. PENGGANTI PLACEHOLDER MEDIA -> URL HTTPS SUPABASE STORAGE
// ============================================================================
export function replaceMediaPlaceholdersInBlocks(
  blocks: ContentBlock[],
  urlMap: Record<string, string>
): ContentBlock[] {
  const walk = (b: ContentBlock): ContentBlock => {
    const copy: ContentBlock = { ...b };
    if (copy.imageUrl && urlMap[copy.imageUrl]) {
      copy.imageUrl = urlMap[copy.imageUrl];
    }
    if (Array.isArray(copy.children) && copy.children.length > 0) {
      copy.children = copy.children.map(walk);
    }
    if (Array.isArray(copy.subPoints) && copy.subPoints.length > 0) {
      copy.subPoints = copy.subPoints.map((sp) => ({
        ...sp,
        imageUrl:
          sp.imageUrl && urlMap[sp.imageUrl]
            ? urlMap[sp.imageUrl]
            : sp.imageUrl,
        attachedBlocks: sp.attachedBlocks ? sp.attachedBlocks.map(walk) : [],
      }));
    }
    return copy;
  };
  return blocks.map(walk);
}

// ============================================================================
// 7. GENERATOR TEMPLATE WORD BAKU EDUFIT (TIMES NEW ROMAN 12PT)
// ============================================================================
export async function generateEduFitWordTemplateBlob(): Promise<Blob> {
  const zip = new JSZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    "word/_rels/document.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  const tnr =
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';

  zip.file(
    "word/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr>${tnr}<w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="111111"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:rPr>${tnr}<w:b/><w:sz w:val="32"/><w:szCs w:val="32"/><w:color w:val="0D5C4D"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle">
    <w:name w:val="Subtitle"/>
    <w:rPr>${tnr}<w:i/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="475569"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:rPr>${tnr}<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/><w:color w:val="0D5C4D"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:rPr>${tnr}<w:b/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="111111"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:rPr>${tnr}<w:b/><w:i/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="1E293B"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Caption">
    <w:name w:val="caption"/>
    <w:rPr>${tnr}<w:i/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="334155"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Quote">
    <w:name w:val="Quote"/>
    <w:rPr>${tnr}<w:i/><w:sz w:val="23"/><w:szCs w:val="23"/><w:color w:val="0D5C4D"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="ListBullet">
    <w:name w:val="List Bullet"/>
    <w:rPr>${tnr}<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="ListNumber">
    <w:name w:val="List Number"/>
    <w:rPr>${tnr}<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>
  </w:style>
</w:styles>`
  );

  const p = (style: string, text: string) =>
    `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr><w:r><w:t xml:space="preserve">${text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</w:t></w:r></w:p>`;

  const docContent = [
    p("Title", "UNIT 1 — JUDUL MATERI PEMBELAJARAN PJOK"),
    p("Subtitle", "EduFit Kelas X · PJOK Fase E · Naskah Materi Pembelajaran"),
    p("Heading1", "A. Identitas dan Tujuan Pembelajaran"),
    p("Normal", "Elemen CP utama: Bergaya Hidup Aktif."),
    p(
      "Normal",
      "Elemen pendukung: Memilih Hidup yang Menyehatkan dan Terampil Bergerak."
    ),
    p(
      "Normal",
      "Fokus pembelajaran: Tuliskan ringkasan fokus pembelajaran unit ini."
    ),
    p(
      "Normal",
      "Setelah mempelajari unit ini, peserta didik diharapkan mampu:"
    ),
    p("ListNumber", "Menjelaskan konsep utama materi pada unit ini."),
    p(
      "ListNumber",
      "Menerapkan prosedur pengukuran atau latihan dengan benar."
    ),
    p("Normal", "Tujuan tersebut merupakan turunan operasional untuk EduFit."),
    p("Heading1", "B. Pengantar Materi"),
    p(
      "Normal",
      "Tuliskan paragraf pengantar materi di sini menggunakan huruf Times New Roman 12pt."
    ),
    p(
      "Quote",
      "Pertanyaan pemantik: Tuliskan pertanyaan pemantik diskusi untuk siswa di sini?"
    ),
    p("Heading1", "C. Pembahasan Konsep & Tabel Data"),
    p("Heading2", "1. Sub-Bab Pembahasan Pertama"),
    p(
      "Normal",
      "Jelaskan konsep utama pada sub-bab ini. Jika menyisipkan gambar, letakkan sejajar teks lalu beri keterangan di bawahnya (Gambar 1: Keterangan | Sumber: EduFit)."
    ),
    p(
      "Caption",
      "Tabel 1: Contoh Tabel Perbandingan | Sumber: EduFit PJOK"
    ),
    `<w:tbl><w:tr><w:tc>${p("Normal", "Aspek")}</w:tc><w:tc>${p("Normal", "Pengertian")}</w:tc><w:tc>${p("Normal", "Contoh")}</w:tc></w:tr><w:tr><w:tc>${p("Normal", "Pengukuran")}</w:tc><w:tc>${p("Normal", "Memperoleh data kuantitatif")}</w:tc><w:tc>${p("Normal", "Lari 60m dalam 9,0 detik")}</w:tc></w:tr></w:tbl>`,
    p(
      "Quote",
      "Kesimpulan: Tuliskan kesimpulan singkat dari tabel di atas."
    ),
    p("Heading1", "D. Prosedur Pengukuran / Panduan Gerakan"),
    p("Heading2", "1. Nama Gerakan atau Tes Pertama"),
    p("Normal", "Tujuan: Tuliskan tujuan gerakan/tes."),
    p("Normal", "Alat: Tuliskan alat yang dibutuhkan."),
    p("Normal", "Tahapan: Pelaksanaan gerakan dilakukan sebagai berikut:"),
    p("Heading3", "Tahap 1 — Sikap Awal"),
    p("Normal", "Jelaskan posisi persiapan tubuh."),
    p("Heading3", "Tahap 2 — Pelaksanaan"),
    p("Normal", "Jelaskan rangkaian gerakan yang sah."),
    p(
      "Normal",
      "Kesalahan yang perlu dihindari: Jelaskan kesalahan umum agar tidak terulang."
    ),
    p("Normal", "[KALKULATOR: IMT]"),
    p("Heading1", "G. Studi Kasus: Perbandingan Kondisi Siswa"),
    p(
      "Caption",
      "Tabel 2: Data Perbandingan Siswa A dan Siswa B | Sumber: EduFit PJOK"
    ),
    `<w:tbl><w:tr><w:tc>${p("Normal", "Aspek")}</w:tc><w:tc>${p("Normal", "Siswa A")}</w:tc><w:tc>${p("Normal", "Siswa B")}</w:tc></w:tr><w:tr><w:tc>${p("Normal", "IMT")}</w:tc><w:tc>${p("Normal", "22,0 kg/m2")}</w:tc><w:tc>${p("Normal", "22,0 kg/m2")}</w:tc></w:tr><w:tr><w:tc>${p("Normal", "Hasil TKJI")}</w:tc><w:tc>${p("Normal", "Baik")}</w:tc><w:tc>${p("Normal", "Kurang")}</w:tc></w:tr></w:tbl>`,
    p(
      "Quote",
      "Kesimpulan: IMT yang sama belum tentu menghasilkan tingkat kebugaran yang sama."
    ),
    p("Heading1", "H. Aktivitas Pembelajaran"),
    p("Heading2", "1. Pilihan A — Praktik Opsional"),
    p(
      "ListBullet",
      "Tuliskan langkah aktivitas praktik lapangan/mandiri yang aman."
    ),
    p("Heading2", "2. Pilihan B — Analisis Data Simulasi"),
    p(
      "Normal",
      "Tuliskan instruksi analisis data simulasi tanpa praktik fisik."
    ),
    p("Heading1", "I. Refleksi Pemahaman"),
    p(
      "Normal",
      "Tuliskan pertanyaan refleksi utama yang wajib dijawab siswa di aplikasi HP."
    ),
    p("Normal", "Panduan: Berikan arahan singkat cara menjawab refleksi."),
    p(
      "Normal",
      "Acuan: Tuliskan poin kunci jawaban untuk membantu koreksi Guru."
    ),
    p("Heading1", "J. Soal Formatif"),
    p("Normal", "Tuliskan pertanyaan pilihan ganda di sini?"),
    p("Normal", "A. Pilihan jawaban A."),
    p("Normal", "B. Pilihan jawaban B (benar)."),
    p("Normal", "C. Pilihan jawaban C."),
    p("Normal", "D. Pilihan jawaban D."),
    p("Normal", "Kunci: B"),
    p(
      "Normal",
      "Pembahasan: Jelaskan alasan mengapa pilihan B adalah jawaban yang tepat."
    ),
    p("Heading1", "K. Rangkuman"),
    p("ListNumber", "Poin rangkuman pertama."),
    p("ListNumber", "Poin rangkuman kedua."),
    p("Heading1", "L. Glosarium"),
    p("Caption", "Tabel 3: Daftar Istilah Unit | Sumber: EduFit PJOK"),
    `<w:tbl><w:tr><w:tc>${p("Normal", "Istilah")}</w:tc><w:tc>${p("Normal", "Pengertian")}</w:tc></w:tr><w:tr><w:tc>${p("Normal", "TKJI")}</w:tc><w:tc>${p("Normal", "Tes Kebugaran Jasmani Indonesia.")}</w:tc></w:tr></w:tbl>`,
  ].join("");

  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${docContent}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  return zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}