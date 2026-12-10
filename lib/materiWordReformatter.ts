// @ts-nocheck
import type { ContentBlock } from "@/components/admin/materi/MateriPage";
import type {
    DocumentImportResult,
    ExtractedMediaFile,
} from "./materiDocxParser";

export interface ReformatSummary {
  unitTitle: string;
  gradeLevel: 10 | 11 | 12;
  chaptersCount: number;
  subChaptersCount: number;
  tablesCount: number;
  imagesCount: number;
  calloutsCount: number;
  quizzesCount: number;
  glossaryCount: number;
  fixesApplied: string[];
}

export interface RefinedDocumentBundle {
  refinedResult: DocumentImportResult;
  summary: ReformatSummary;
}

// ============================================================================
// 1. HELPER BERSIH-BERSIH XML & TEKS
// ============================================================================
function escapeXml(raw: any): string {
  return String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cleanText(raw: any): string {
  return String(raw ?? "")
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function romanForGrade(grade: number): string {
  if (grade === 11) return "XI";
  if (grade === 12) return "XII";
  return "X";
}

function detectGradeSmart(
  detected: 10 | 11 | 12 | null,
  unitName: string,
  blocks: ContentBlock[],
  fallbackGrade: number
): 10 | 11 | 12 {
  if (detected === 10 || detected === 11 || detected === 12) return detected;
  const sampleText = `${unitName} ${JSON.stringify(blocks).slice(0, 1200)}`;
  if (/kelas\s*(xii|12)\b/i.test(sampleText)) return 12;
  if (/kelas\s*(xi|11)\b/i.test(sampleText)) return 11;
  if (/kelas\s*(x|10)\b/i.test(sampleText)) return 10;
  return fallbackGrade === 11 ? 11 : fallbackGrade === 12 ? 12 : 10;
}

function findMatchingMedia(
  imageRef: string | undefined,
  mediaFiles: ExtractedMediaFile[]
): ExtractedMediaFile | null {
  if (!imageRef || !imageRef.trim()) return null;
  const clean = imageRef.trim();
  return (
    mediaFiles.find(
      (m) =>
        m.key === clean ||
        clean.includes(m.key) ||
        m.previewUrl === clean ||
        (m.filename && clean.endsWith(m.filename))
    ) || null
  );
}

// ============================================================================
// 2. MESIN PENYESUAIAN & PERAPIAN STRUKTUR NASKAH OTOMATIS
// ============================================================================
export function refineImportResultForEduFit(
  rawResult: DocumentImportResult,
  overrideTitle?: string,
  overrideGrade?: number
): RefinedDocumentBundle {
  const fixesApplied: string[] = [
    "Font seluruh naskah diseragamkan ke Times New Roman 12pt (Kertas A4, margin 2,54 cm, spasi 1,15)",
  ];

  const clonedBlocks: ContentBlock[] = JSON.parse(
    JSON.stringify(rawResult.blocks || [])
  );

  let cleanTitle = cleanText(overrideTitle || rawResult.unitName || "Unit Materi PJOK");
  if (/^unit\s*\d+\s*[:\-–—]/i.test(cleanTitle)) {
    cleanTitle = cleanTitle.replace(
      /^unit\s*(\d+)\s*[:\-–—]\s*/i,
      (_, num) => `UNIT ${num} — `
    );
  }

  const gradeLevel = detectGradeSmart(
    overrideGrade === 10 || overrideGrade === 11 || overrideGrade === 12
      ? (overrideGrade as 10 | 11 | 12)
      : rawResult.detectedGrade,
    cleanTitle,
    clonedBlocks,
    overrideGrade || 10
  );

  let autoPromotedCallouts = 0;
  let cleanedEmptyBlocks = 0;

  const sanitizeBlockRecursive = (blk: ContentBlock): ContentBlock | null => {
    if (!blk) return null;

    if (blk.title) blk.title = cleanText(blk.title);
    if (blk.value) blk.value = cleanText(blk.value);

    // Promosikan paragraf yang diawali label sorotan menjadi Kotak Catatan (Callout)
    if (blk.type === "paragraph" && blk.value) {
      const mCall = blk.value.match(
        /^(pertanyaan\s*pemantik|tips(?:\s*edufit)?|catatan\s*penting|perhatian|kesimpulan)\s*:\s*([\s\S]+)$/i
      );
      if (mCall) {
        const prefixLow = mCall[1].toLowerCase();
        const hlType = prefixLow.includes("pemantik")
          ? "pemantik"
          : prefixLow.includes("kesimpulan")
          ? "kesimpulan"
          : prefixLow.includes("perhatian") || prefixLow.includes("catatan")
          ? "peringatan"
          : "tips";
        autoPromotedCallouts += 1;
        return {
          ...blk,
          type: "callout",
          highlightType: hlType,
          highlightCustomLabel: mCall[1].trim(),
          title: mCall[1].trim(),
          value: cleanText(mCall[2]),
          highlightPoints: [],
        };
      }
    }

    if (
      blk.type === "paragraph" &&
      !blk.value &&
      !blk.title
    ) {
      cleanedEmptyBlocks += 1;
      return null;
    }

    if (blk.type === "list") {
      if (Array.isArray(blk.subPoints)) {
        blk.subPoints = blk.subPoints
          .map((sp) => ({
            ...sp,
            title: cleanText(sp.title),
            text: cleanText(sp.text),
            extraParagraph: cleanText(sp.extraParagraph),
          }))
          .filter((sp) => sp.title || sp.text || sp.imageUrl);
      }
      if (Array.isArray(blk.items)) {
        blk.items = blk.items.map(cleanText).filter(Boolean);
      }
    }

    if (blk.type === "table" && Array.isArray(blk.tableVariants)) {
      blk.tableVariants = blk.tableVariants.map((v) => ({
        ...v,
        label: cleanText(v.label || "Data"),
        headers: (v.headers || []).map((h, i) => cleanText(h) || `Kolom ${i + 1}`),
        rows: (v.rows || [])
          .map((row) => row.map(cleanText))
          .filter((row) => row.some(Boolean)),
        summaryText: cleanText(v.summaryText),
        summaryBadge: cleanText(v.summaryBadge),
      }));
    }

    if (blk.type === "glossary" && Array.isArray(blk.glossaryItems)) {
      blk.glossaryItems = blk.glossaryItems
        .map((g) => ({
          term: cleanText(g.term),
          definition: cleanText(g.definition),
        }))
        .filter((g) => g.term || g.definition);
    }

    if (Array.isArray(blk.children) && blk.children.length > 0) {
      blk.children = blk.children
        .map(sanitizeBlockRecursive)
        .filter(Boolean) as ContentBlock[];
    }

    return blk;
  };

  let cleanedTopBlocks = clonedBlocks
    .map(sanitizeBlockRecursive)
    .filter(Boolean) as ContentBlock[];

  // Pastikan Bab A adalah Identitas & Tujuan Pembelajaran bila ada cp_tp
  const cpIdx = cleanedTopBlocks.findIndex((b) => b.type === "cp_tp");
  if (cpIdx > 0) {
    const [cpBlk] = cleanedTopBlocks.splice(cpIdx, 1);
    cleanedTopBlocks.unshift(cpBlk);
  }

  // Pastikan ada blok Refleksi agar tidak error saat disimpan ke EduFit
  const hasReflection = cleanedTopBlocks.some((b) => b.type === "reflection");
  const fallbackReflectionPrompt =
    cleanText(rawResult.triggerQuestion) ||
    "Tuliskan pemahaman utama yang Anda peroleh setelah mempelajari unit materi ini.";

  if (!hasReflection) {
    const reflInsertIdx = cleanedTopBlocks.findIndex(
      (b) => b.type === "quiz" || b.type === "glossary"
    );
    const autoReflection: ContentBlock = {
      id: `auto-refl-${Date.now()}`,
      type: "reflection",
      headingCode: "",
      title: "Refleksi Pemahaman",
      reflectionPrompt: fallbackReflectionPrompt,
      reflectionGuideLabel: "Panduan Refleksi:",
      reflectionGuide:
        "Jawablah dengan kalimat sendiri berdasarkan materi yang telah dipelajari.",
      value: "",
    };
    if (reflInsertIdx >= 0) {
      cleanedTopBlocks.splice(reflInsertIdx, 0, autoReflection);
    } else {
      cleanedTopBlocks.push(autoReflection);
    }
    fixesApplied.push(
      "Menambahkan bagian Refleksi Pemahaman wajib agar siap diimpor tanpa kendala"
    );
  }

  // Penomoran ulang huruf Bab Utama (A, B, C, ...) & Sub-Bab (1, 2, 3, ...) secara rapi
  let subChaptersCount = 0;
  let tablesCount = 0;
  let calloutsCount = 0;
  let quizzesCount = 0;
  let glossaryCount = 0;

  const countMetrics = (blk: ContentBlock) => {
    if (blk.type === "topic_section") subChaptersCount += 1;
    if (blk.type === "table") tablesCount += 1;
    if (blk.type === "callout") calloutsCount += 1;
    if (blk.type === "quiz") quizzesCount += 1;
    if (blk.type === "glossary") {
      glossaryCount += (blk.glossaryItems || []).length;
    }
    if (Array.isArray(blk.children)) {
      let subIdx = 1;
      blk.children.forEach((c) => {
        if (c.type === "topic_section") {
          c.headingCode = String(subIdx++);
        }
        countMetrics(c);
      });
    }
  };

  cleanedTopBlocks.forEach((blk, idx) => {
    blk.headingCode = String.fromCharCode(65 + (idx % 26));
    if (!blk.title) {
      if (blk.type === "cp_tp") blk.title = "Identitas dan Tujuan Pembelajaran";
      else if (blk.type === "reflection") blk.title = "Refleksi Pemahaman";
      else if (blk.type === "quiz") blk.title = "Asesmen Formatif";
      else if (blk.type === "glossary") blk.title = "Glosarium";
      else if (blk.type === "learning_activity")
        blk.title = "Aktivitas Pembelajaran";
    }
    countMetrics(blk);
  });

  fixesApplied.push(
    `Menata ${cleanedTopBlocks.length} Bab Utama dengan Heading 1 berurutan (A–${String.fromCharCode(
      65 + Math.max(0, cleanedTopBlocks.length - 1)
    )})`
  );
  if (subChaptersCount > 0) {
    fixesApplied.push(
      `Merapikan ${subChaptersCount} Sub-Bab dengan Heading 2 bernomor otomatis`
    );
  }
  if (tablesCount > 0) {
    fixesApplied.push(
      `Memberi bingkai rapi, warna kepala kolom, dan judul Tabel 1–${tablesCount} di atas tabel`
    );
  }
  if ((rawResult.mediaFiles || []).length > 0) {
    fixesApplied.push(
      `Menyematkan ${rawResult.mediaFiles.length} gambar sejajar teks beserta keterangan Gambar 1–${rawResult.mediaFiles.length}`
    );
  }
  if (autoPromotedCallouts > 0) {
    fixesApplied.push(
      `Mengubah ${autoPromotedCallouts} kalimat Pemantik/Tips/Catatan menjadi kotak sorotan (Quote)`
    );
  }
  if (cleanedEmptyBlocks > 0) {
    fixesApplied.push(
      `Membersihkan ${cleanedEmptyBlocks} baris kosong yang tidak diperlukan`
    );
  }

  const refinedResult: DocumentImportResult = {
    ...rawResult,
    unitName: cleanTitle,
    detectedGrade: gradeLevel,
    triggerQuestion: fallbackReflectionPrompt,
    blocks: cleanedTopBlocks,
    stats: {
      ...rawResult.stats,
      totalChapters: cleanedTopBlocks.length,
      totalTables: tablesCount,
      totalQuizzes: quizzesCount,
      totalGlossaryTerms: glossaryCount,
    },
  };

  return {
    refinedResult,
    summary: {
      unitTitle: cleanTitle,
      gradeLevel,
      chaptersCount: cleanedTopBlocks.length,
      subChaptersCount,
      tablesCount,
      imagesCount: (rawResult.mediaFiles || []).length,
      calloutsCount,
      quizzesCount,
      glossaryCount,
      fixesApplied,
    },
  };
}

// ============================================================================
// 3. KONVERSI GAMBAR KE PNG/JPEG + UKURAN ASPEK RASIO UNTUK MICROSOFT WORD
// ============================================================================
interface PreparedWordImage {
  rId: string;
  targetPath: string;
  ext: "png" | "jpeg";
  bytes: Uint8Array;
  cxEmu: number;
  cyEmu: number;
  caption: string;
  sourceKey: string;
}

async function prepareImageBytesForWord(
  media: ExtractedMediaFile
): Promise<{ bytes: Uint8Array; ext: "png" | "jpeg"; width: number; height: number } | null> {
  try {
    const rawMime = String(media.mimeType || "").toLowerCase();
    const isJpeg = rawMime.includes("jpeg") || rawMime.includes("jpg");
    const isPng = rawMime.includes("png");

    const dimensions = await new Promise<{ width: number; height: number; imgEl: HTMLImageElement }>(
      (resolve, reject) => {
        const url = URL.createObjectURL(media.blob);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve({
            width: img.naturalWidth || 800,
            height: img.naturalHeight || 500,
            imgEl: img,
          });
        };
        img.onerror = (err) => {
          URL.revokeObjectURL(url);
          reject(err);
        };
        img.src = url;
      }
    );

    if (isJpeg || isPng) {
      const buf = await media.blob.arrayBuffer();
      return {
        bytes: new Uint8Array(buf),
        ext: isJpeg ? "jpeg" : "png",
        width: dimensions.width,
        height: dimensions.height,
      };
    }

    // Konversi WebP / format lain ke PNG agar 100% kompatibel dengan semua versi Microsoft Word
    const canvas = document.createElement("canvas");
    const maxW = 1200;
    let w = dimensions.width;
    let h = dimensions.height;
    if (w > maxW) {
      h = Math.round((h * maxW) / w);
      w = maxW;
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(dimensions.imgEl, 0, 0, w, h);

    const pngBlob = await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/png")
    );
    if (!pngBlob) return null;
    const buf = await pngBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(buf),
      ext: "png",
      width: w,
      height: h,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// 4. PEMBANGUN ZIP STANDAR (ZERO EXTERNAL DEPENDENCY — STORE MODE + CRC32)
// ============================================================================
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildDocxZipBlob(entries: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  entries.forEach((entry) => {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = computeCrc32(data);
    const size = data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  });

  const cdOffset = offset;
  const cdSize = centralParts.reduce((acc, part) => acc + part.length, 0);

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdOffset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

// ============================================================================
// 5. GENERATOR XML WORD (.DOCX) — TIMES NEW ROMAN 12PT, HEADING, TABEL, CAPTION
// ============================================================================
function buildWordParagraphXml(
  text: string,
  options?: {
    style?: string;
    bold?: boolean;
    italic?: boolean;
    boldPrefix?: string;
    align?: "left" | "center" | "both";
  }
): string {
  const clean = cleanText(text);
  const pStyle = options?.style
    ? `<w:pStyle w:val="${escapeXml(options.style)}"/>`
    : "";
  const jc = options?.align ? `<w:jc w:val="${options.align}"/>` : "";
  const pPr = pStyle || jc ? `<w:pPr>${pStyle}${jc}</w:pPr>` : "";

  const rPrFont =
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';

  let runs = "";
  if (options?.boldPrefix) {
    runs += `<w:r><w:rPr>${rPrFont}<w:b/></w:rPr><w:t xml:space="preserve">${escapeXml(
      options.boldPrefix
    )} </w:t></w:r>`;
  }

  const rPrMain = `<w:rPr>${rPrFont}${options?.bold ? "<w:b/>" : ""}${
    options?.italic ? "<w:i/>" : ""
  }</w:rPr>`;
  runs += `<w:r>${rPrMain}<w:t xml:space="preserve">${escapeXml(
    clean
  )}</w:t></w:r>`;

  return `<w:p>${pPr}${runs}</w:p>`;
}

function buildWordTableXml(headers: string[], rows: string[][]): string {
  const safeHeaders = headers.length > 0 ? headers : ["Kolom 1", "Kolom 2"];
  const colCount = safeHeaders.length;
  const colWidthPct = Math.floor(5000 / Math.max(1, colCount));

  const renderCell = (text: string, isHeader: boolean) => {
    const shd = isHeader
      ? '<w:shd w:val="clear" w:color="auto" w:fill="E6F4F0"/>'
      : "";
    const textXml = `<w:p><w:pPr><w:spacing w:before="60" w:after="60" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="22"/><w:szCs w:val="22"/>${
      isHeader ? "<w:b/>" : ""
    }</w:rPr><w:t xml:space="preserve">${escapeXml(
      cleanText(text)
    )}</w:t></w:r></w:p>`;
    return `<w:tc><w:tcPr><w:tcW w:w="${colWidthPct}" w:type="pct"/>${shd}<w:vAlign w:val="center"/></w:tcPr>${textXml}</w:tc>`;
  };

  const headerRowXml = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${safeHeaders
    .map((h) => renderCell(h, true))
    .join("")}</w:tr>`;

  const bodyRowsXml = (rows || [])
    .map((row) => {
      const padded = [...row];
      while (padded.length < colCount) padded.push("");
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${padded
        .slice(0, colCount)
        .map((cell) => renderCell(cell, false))
        .join("")}</w:tr>`;
    })
    .join("");

  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="5000" w:type="pct"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      </w:tblBorders>
      <w:tblCellMar>
        <w:top w:w="80" w:type="dxa"/>
        <w:left w:w="120" w:type="dxa"/>
        <w:bottom w:w="80" w:type="dxa"/>
        <w:right w:w="120" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
    ${headerRowXml}
    ${bodyRowsXml}
  </w:tbl>`;
}

function buildWordImageXml(img: PreparedWordImage, docPrId: number): string {
  return `<w:p>
    <w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="60"/></w:pPr>
    <w:r>
      <w:drawing>
        <wp:inline distT="0" distB="0" distL="0" distR="0">
          <wp:extent cx="${img.cxEmu}" cy="${img.cyEmu}"/>
          <wp:effectExtent l="0" t="0" r="0" b="0"/>
          <wp:docPr id="${docPrId}" name="Gambar ${docPrId}"/>
          <wp:cNvGraphicFramePr>
            <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
          </wp:cNvGraphicFramePr>
          <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
            <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:nvPicPr>
                  <pic:cNvPr id="${docPrId}" name="image_${docPrId}.${img.ext}"/>
                  <pic:cNvPicPr/>
                </pic:nvPicPr>
                <pic:blipFill>
                  <a:blip r:embed="${img.rId}"/>
                  <a:stretch><a:fillRect/></a:stretch>
                </pic:blipFill>
                <pic:spPr>
                  <a:xfrm>
                    <a:off x="0" y="0"/>
                    <a:ext cx="${img.cxEmu}" cy="${img.cyEmu}"/>
                  </a:xfrm>
                  <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                </pic:spPr>
              </pic:pic>
            </a:graphicData>
          </a:graphic>
        </wp:inline>
      </w:drawing>
    </w:r>
  </w:p>`;
}

function buildStylesXml(): string {
  const tnr =
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        ${tnr}
        <w:sz w:val="24"/>
        <w:szCs w:val="24"/>
        <w:color w:val="111111"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="120" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:jc w:val="both"/><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr>
    <w:rPr>${tnr}<w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="111111"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:jc w:val="left"/><w:spacing w:before="0" w:after="80"/></w:pPr>
    <w:rPr>${tnr}<w:b/><w:sz w:val="32"/><w:szCs w:val="32"/><w:color w:val="0D5C4D"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle">
    <w:name w:val="Subtitle"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:jc w:val="left"/><w:spacing w:before="0" w:after="200"/></w:pPr>
    <w:rPr>${tnr}<w:i/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="475569"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:keepNext/><w:jc w:val="left"/><w:spacing w:before="260" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr>
    <w:rPr>${tnr}<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/><w:color w:val="0D5C4D"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:keepNext/><w:jc w:val="left"/><w:spacing w:before="180" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr>
    <w:rPr>${tnr}<w:b/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="111111"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:keepNext/><w:jc w:val="left"/><w:spacing w:before="140" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr>
    <w:rPr>${tnr}<w:b/><w:i/><w:sz w:val="24"/><w:szCs w:val="24"/><w:color w:val="1E293B"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Quote">
    <w:name w:val="Quote"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="0D7A65"/></w:pBdr>
      <w:shd w:val="clear" w:color="auto" w:fill="EEF6F3"/>
      <w:ind w:left="320" w:right="200"/>
      <w:spacing w:before="120" w:after="140" w:line="276" w:lineRule="auto"/>
    </w:pPr>
    <w:rPr>${tnr}<w:i/><w:sz w:val="23"/><w:szCs w:val="23"/><w:color w:val="132A23"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Caption">
    <w:name w:val="caption"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:jc w:val="center"/><w:spacing w:before="60" w:after="140"/></w:pPr>
    <w:rPr>${tnr}<w:i/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="334155"/></w:rPr>
  </w:style>
</w:styles>`;
}

export async function generatePolishedEduFitDocxBlob(
  refined: DocumentImportResult,
  selectedCoverKey?: string | null
): Promise<Blob> {
  const mediaFiles = refined.mediaFiles || [];
  const preparedImages: PreparedWordImage[] = [];
  const preparedByMediaKey = new Map<string, PreparedWordImage>();

  let imgCounter = 0;
  for (const m of mediaFiles) {
    const norm = await prepareImageBytesForWord(m);
    if (!norm) continue;
    imgCounter += 1;

    // Lebar maksimal 14,5 cm (5.220.000 EMU), tinggi maksimal 12 cm (4.320.000 EMU)
    const maxCx = 5220000;
    const maxCy = 4320000;
    const aspect = norm.height / Math.max(1, norm.width);
    let cx = maxCx;
    let cy = Math.round(cx * aspect);
    if (cy > maxCy) {
      cy = maxCy;
      cx = Math.round(cy / Math.max(0.05, aspect));
    }

    const prep: PreparedWordImage = {
      rId: `rIdImg${imgCounter}`,
      targetPath: `media/image${imgCounter}.${norm.ext}`,
      ext: norm.ext,
      bytes: norm.bytes,
      cxEmu: Math.max(914400, cx),
      cyEmu: Math.max(600000, cy),
      caption: cleanText(m.suggestedCaption || ""),
      sourceKey: m.key,
    };
    preparedImages.push(prep);
    preparedByMediaKey.set(m.key, prep);
  }

  const bodyChunks: string[] = [];
  let figureNumber = 0;
  let tableNumber = 0;
  let drawingIdSeq = 1;
  const embeddedMediaKeys = new Set<string>();

  const gradeLevel = refined.detectedGrade || 10;
  const faseLabel = gradeLevel === 10 ? "Fase E" : "Fase F";

  // 1. Judul Unit (Style Title) & Jenjang (Style Subtitle)
  bodyChunks.push(
    buildWordParagraphXml(refined.unitName || "UNIT 1 — Materi PJOK", {
      style: "Title",
      align: "left",
    })
  );
  bodyChunks.push(
    buildWordParagraphXml(
      `EduFit Kelas ${romanForGrade(gradeLevel)} (${faseLabel})`,
      {
        style: "Subtitle",
        align: "left",
      }
    )
  );

  // Sisipkan Sampul di atas Bab A bila dipilih agar re-import mengenali Sampul otomatis
  const coverKey = selectedCoverKey || refined.coverMediaKey || null;
  if (coverKey && preparedByMediaKey.has(coverKey)) {
    const coverImg = preparedByMediaKey.get(coverKey)!;
    figureNumber += 1;
    bodyChunks.push(buildWordImageXml(coverImg, drawingIdSeq++));
    bodyChunks.push(
      buildWordParagraphXml(
        `Gambar ${figureNumber}: ${
          coverImg.caption || `Ilustrasi Sampul ${refined.unitName}`
        } | Sumber: EduFit PJOK`,
        { style: "Caption", align: "center" }
      )
    );
    embeddedMediaKeys.add(coverKey);
  }

  const appendImageIfFound = (
    imageRef?: string,
    customCaption?: string,
    customSource?: string
  ) => {
    const matched = findMatchingMedia(imageRef, mediaFiles);
    if (!matched) return;
    const prep = preparedByMediaKey.get(matched.key);
    if (!prep) return;
    figureNumber += 1;
    bodyChunks.push(buildWordImageXml(prep, drawingIdSeq++));
    const capText = cleanText(customCaption || prep.caption || `Ilustrasi ${figureNumber}`);
    const srcPart = cleanText(customSource) ? ` | Sumber: ${cleanText(customSource)}` : "";
    bodyChunks.push(
      buildWordParagraphXml(`Gambar ${figureNumber}: ${capText}${srcPart}`, {
        style: "Caption",
        align: "center",
      })
    );
    embeddedMediaKeys.add(matched.key);
  };

  const renderBlockToWordXml = (blk: ContentBlock, depth = 0) => {
    const headingPrefix = blk.headingCode ? `${blk.headingCode}. ` : "";

    switch (blk.type) {
      case "cp_tp": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Identitas dan Tujuan Pembelajaran"}`,
            { style: "Heading1", align: "left" }
          )
        );
        if (blk.cpMain) {
          bodyChunks.push(
            buildWordParagraphXml(blk.cpMain, {
              boldPrefix: `${blk.cpMainLabel || "Elemen CP Utama"}:`,
            })
          );
        }
        if (blk.cpSupport) {
          bodyChunks.push(
            buildWordParagraphXml(blk.cpSupport, {
              boldPrefix: `${blk.cpSupportLabel || "Elemen Pendukung"}:`,
            })
          );
        }
        if (blk.learningFocus) {
          bodyChunks.push(
            buildWordParagraphXml(blk.learningFocus, {
              boldPrefix: `${blk.learningFocusLabel || "Fokus Pembelajaran"}:`,
            })
          );
        }
        const objs = (blk.objectivesList || []).map(cleanText).filter(Boolean);
        if (objs.length > 0) {
          bodyChunks.push(
            buildWordParagraphXml(
              blk.objectivesHeader ||
                "Tujuan Pembelajaran — Setelah mempelajari unit ini, peserta didik diharapkan mampu:",
              { bold: true }
            )
          );
          objs.forEach((obj, i) => {
            const letter = String.fromCharCode(97 + (i % 26));
            bodyChunks.push(buildWordParagraphXml(`${letter}. ${obj}`));
          });
        }
        if (blk.operationalNote) {
          bodyChunks.push(
            buildWordParagraphXml(blk.operationalNote, { italic: true })
          );
        }
        break;
      }

      case "section_container": {
        bodyChunks.push(
          buildWordParagraphXml(`${headingPrefix}${blk.title || "Bab Materi"}`, {
            style: "Heading1",
            align: "left",
          })
        );
        if (blk.sectionSummary) {
          bodyChunks.push(buildWordParagraphXml(blk.sectionSummary));
        }
        (blk.children || []).forEach((child) =>
          renderBlockToWordXml(child, depth + 1)
        );
        break;
      }

      case "topic_section": {
        const subStyle = depth <= 1 ? "Heading2" : "Heading3";
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(`${headingPrefix}${blk.title}`, {
              style: subStyle,
              align: "left",
            })
          );
        }
        (blk.children || []).forEach((child) =>
          renderBlockToWordXml(child, depth + 1)
        );
        break;
      }

      case "paragraph": {
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(blk.title, {
              style: depth === 0 ? "Heading2" : "Heading3",
              align: "left",
            })
          );
        }
        (blk.value || "")
          .split(/\n\s*\n/)
          .map(cleanText)
          .filter(Boolean)
          .forEach((para) => {
            bodyChunks.push(buildWordParagraphXml(para));
          });
        break;
      }

      case "list": {
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(`${headingPrefix}${blk.title}`, {
              style: depth === 0 ? "Heading1" : "Heading2",
              align: "left",
            })
          );
        }
        if (blk.introText) {
          bodyChunks.push(buildWordParagraphXml(blk.introText));
        }
        const sps = blk.subPoints || [];
        if (sps.length > 0) {
          sps.forEach((sp, idx) => {
            const badge =
              sp.code ||
              (blk.subPointStyle === "number"
                ? `${idx + 1}.`
                : `${String.fromCharCode(97 + (idx % 26))}.`);
            if (sp.title && sp.text) {
              bodyChunks.push(
                buildWordParagraphXml(sp.text, {
                  boldPrefix: `${badge} ${sp.title}:`,
                })
              );
            } else {
              bodyChunks.push(
                buildWordParagraphXml(`${badge} ${sp.title || sp.text}`)
              );
            }
            (sp.nestedPoints || []).forEach((np, nIdx) => {
              const nBadge = np.code || `${nIdx + 1})`;
              bodyChunks.push(
                buildWordParagraphXml(
                  `   ${nBadge} ${np.title ? `${np.title}: ` : ""}${np.text}`
                )
              );
            });
            if (sp.extraParagraph) {
              bodyChunks.push(
                buildWordParagraphXml(sp.extraParagraph, { italic: true })
              );
            }
            if (sp.imageUrl) {
              appendImageIfFound(sp.imageUrl, sp.title, sp.imageSource);
            }
            (sp.attachedBlocks || []).forEach((ab) =>
              renderBlockToWordXml(ab, depth + 1)
            );
          });
        } else {
          (blk.items || []).forEach((it, idx) => {
            bodyChunks.push(buildWordParagraphXml(`${idx + 1}. ${it}`));
          });
        }
        if (blk.listFooterNote) {
          bodyChunks.push(
            buildWordParagraphXml(blk.listFooterNote, { italic: true })
          );
        }
        break;
      }

      case "callout": {
        const label =
          cleanText(blk.highlightCustomLabel || blk.title) || "Catatan Penting";
        const bodyTxt = cleanText(blk.value);
        if (bodyTxt) {
          bodyChunks.push(
            buildWordParagraphXml(`${label}: ${bodyTxt}`, { style: "Quote" })
          );
        } else {
          bodyChunks.push(buildWordParagraphXml(`${label}:`, { style: "Quote" }));
        }
        (blk.highlightPoints || [])
          .map(cleanText)
          .filter(Boolean)
          .forEach((pt) => {
            bodyChunks.push(
              buildWordParagraphXml(`• ${pt}`, { style: "Quote" })
            );
          });
        if (blk.highlightFooterText) {
          bodyChunks.push(buildWordParagraphXml(blk.highlightFooterText));
        }
        break;
      }

      case "figure": {
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(blk.title, {
              style: "Heading3",
              align: "left",
            })
          );
        }
        appendImageIfFound(
          blk.imageUrl,
          blk.caption || blk.title,
          blk.imageSource
        );
        if (blk.conclusionText) {
          bodyChunks.push(buildWordParagraphXml(blk.conclusionText));
        }
        break;
      }

      case "table": {
        const variants = blk.tableVariants || [];
        variants.forEach((v, vIdx) => {
          tableNumber += 1;
          const tTitle =
            cleanText(blk.tableTitle || blk.title) || `Data ${tableNumber}`;
          const varSuffix =
            variants.length > 1 && v.label ? ` (${v.label})` : "";
          const srcSuffix = cleanText(blk.tableSource)
            ? ` | Sumber: ${cleanText(blk.tableSource)}`
            : "";
          bodyChunks.push(
            buildWordParagraphXml(
              `Tabel ${tableNumber}: ${tTitle}${varSuffix}${srcSuffix}`,
              { style: "Caption", align: "left" }
            )
          );
          bodyChunks.push(buildWordTableXml(v.headers || [], v.rows || []));
          if (v.summaryText) {
            bodyChunks.push(
              buildWordParagraphXml(`Catatan: ${v.summaryText}`, {
                italic: true,
              })
            );
          }
        });
        break;
      }

      case "formula": {
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(`${headingPrefix}${blk.title}`, {
              style: depth === 0 ? "Heading2" : "Heading3",
              align: "left",
            })
          );
        }
        if (blk.formulaMode === "imt_calc") {
          bodyChunks.push(buildWordParagraphXml("[KALKULATOR: IMT]"));
        } else if (blk.formulaMode === "tkji_calc") {
          bodyChunks.push(buildWordParagraphXml("[KALKULATOR: TKJI]"));
        } else if (blk.formulaMode === "linear" && blk.formulaLinearExpr) {
          bodyChunks.push(
            buildWordParagraphXml(blk.formulaLinearExpr, {
              style: "Quote",
              align: "center",
            })
          );
        } else {
          const expr = `${blk.formulaLeft || "Rumus"} = (${
            blk.formulaNumerator || ""
          }) / (${blk.formulaDenominator || ""})`;
          bodyChunks.push(
            buildWordParagraphXml(expr, { style: "Quote", align: "center" })
          );
        }
        (blk.formulaSteps || []).forEach((st) => {
          if (st.label || st.expression) {
            bodyChunks.push(
              buildWordParagraphXml(st.expression || "", {
                boldPrefix: st.label ? `${st.label}:` : undefined,
              })
            );
          }
        });
        if (blk.formulaResult) {
          bodyChunks.push(
            buildWordParagraphXml(blk.formulaResult, {
              boldPrefix: blk.formulaResultLabel || "Hasil Akhir:",
            })
          );
        }
        break;
      }

      case "procedure": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Prosedur Pelaksanaan"}`,
            { style: depth === 0 ? "Heading2" : "Heading3", align: "left" }
          )
        );
        if (blk.imageUrl) {
          appendImageIfFound(blk.imageUrl, blk.title, blk.imageSource);
        }
        if (blk.procPurpose) {
          bodyChunks.push(
            buildWordParagraphXml(blk.procPurpose, {
              boldPrefix: `${blk.procPurposeLabel || "Tujuan"}:`,
            })
          );
        }
        if (blk.procTools) {
          bodyChunks.push(
            buildWordParagraphXml(blk.procTools, {
              boldPrefix: `${blk.procToolsLabel || "Alat & Fasilitas"}:`,
            })
          );
        }
        if ((blk.procSteps || []).length > 0) {
          bodyChunks.push(
            buildWordParagraphXml(
              blk.procStepsHeader || "Langkah Pelaksanaan:",
              { bold: true }
            )
          );
          (blk.procSteps || []).forEach((st) => {
            bodyChunks.push(
              buildWordParagraphXml(st.text || "", {
                boldPrefix: st.label ? `${st.label}:` : undefined,
              })
            );
          });
        }
        if (blk.procMistakes) {
          bodyChunks.push(
            buildWordParagraphXml(`Perhatian: ${blk.procMistakes}`, {
              style: "Quote",
            })
          );
        }
        if (blk.procBeginnerVariations) {
          bodyChunks.push(
            buildWordParagraphXml(`Tips: ${blk.procBeginnerVariations}`, {
              style: "Quote",
            })
          );
        }
        break;
      }

      case "case_study": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Studi Kasus"}`,
            { style: depth === 0 ? "Heading1" : "Heading2", align: "left" }
          )
        );
        if ((blk.caseRows || []).length > 0) {
          tableNumber += 1;
          bodyChunks.push(
            buildWordParagraphXml(
              `Tabel ${tableNumber}: ${blk.title || "Perbandingan Studi Kasus"}`,
              { style: "Caption", align: "left" }
            )
          );
          bodyChunks.push(
            buildWordTableXml(
              [
                "Aspek",
                blk.caseSubjectALabel || "Siswa A",
                blk.caseSubjectBLabel || "Siswa B",
              ],
              (blk.caseRows || []).map((r) => [
                r.aspect || "",
                r.subjectA || "",
                r.subjectB || "",
              ])
            )
          );
        }
        if (blk.caseKeyTakeaway) {
          bodyChunks.push(
            buildWordParagraphXml(`Kesimpulan: ${blk.caseKeyTakeaway}`, {
              style: "Quote",
            })
          );
        }
        break;
      }

      case "fitt_simulator": {
        bodyChunks.push(buildWordParagraphXml("[SIMULASI: FITT]"));
        break;
      }

      case "tempo_simulator": {
        bodyChunks.push(buildWordParagraphXml("[GRAFIK: PROGRESI]"));
        break;
      }

      case "learning_activity": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Aktivitas Pembelajaran"}`,
            { style: depth === 0 ? "Heading1" : "Heading2", align: "left" }
          )
        );
        if (blk.activityOptionAText) {
          bodyChunks.push(
            buildWordParagraphXml(blk.activityOptionAText, {
              boldPrefix: `${blk.activityOptionATitle || "Pilihan A"}:`,
            })
          );
        }
        if (blk.activityOptionBText) {
          bodyChunks.push(
            buildWordParagraphXml(blk.activityOptionBText, {
              boldPrefix: `${blk.activityOptionBTitle || "Pilihan B"}:`,
            })
          );
        }
        if (blk.activityNote) {
          bodyChunks.push(
            buildWordParagraphXml(`Catatan: ${blk.activityNote}`, {
              italic: true,
            })
          );
        }
        break;
      }

      case "reflection": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Refleksi Pemahaman"}`,
            { style: "Heading1", align: "left" }
          )
        );
        bodyChunks.push(
          buildWordParagraphXml(
            blk.reflectionPrompt || refined.triggerQuestion || ""
          )
        );
        if (blk.reflectionGuide) {
          bodyChunks.push(
            buildWordParagraphXml(`Tips: ${blk.reflectionGuide}`, {
              style: "Quote",
            })
          );
        }
        break;
      }

      case "quiz": {
        bodyChunks.push(
          buildWordParagraphXml(
            `${headingPrefix}${blk.title || "Asesmen Formatif"}`,
            { style: depth === 0 ? "Heading1" : "Heading2", align: "left" }
          )
        );
        if (blk.question) {
          bodyChunks.push(buildWordParagraphXml(blk.question, { bold: true }));
        }
        (blk.options || []).forEach((opt) => {
          bodyChunks.push(buildWordParagraphXml(`${opt.key}. ${opt.text}`));
        });
        if (blk.correctOption) {
          bodyChunks.push(
            buildWordParagraphXml(`Kunci: ${blk.correctOption}`, { bold: true })
          );
        }
        if (blk.explanation) {
          bodyChunks.push(
            buildWordParagraphXml(`Pembahasan: ${blk.explanation}`)
          );
        }
        break;
      }

      case "glossary": {
        bodyChunks.push(
          buildWordParagraphXml(`${headingPrefix}${blk.title || "Glosarium"}`, {
            style: "Heading1",
            align: "left",
          })
        );
        const items = (blk.glossaryItems || []).filter(
          (g) => g.term || g.definition
        );
        if (items.length > 0) {
          tableNumber += 1;
          bodyChunks.push(
            buildWordParagraphXml(
              `Tabel ${tableNumber}: Daftar Istilah (Glosarium)`,
              { style: "Caption", align: "left" }
            )
          );
          bodyChunks.push(
            buildWordTableXml(
              ["Istilah", "Pengertian"],
              items.map((g) => [g.term, g.definition])
            )
          );
        }
        break;
      }

      case "video": {
        if (blk.videoUrl) {
          bodyChunks.push(
            buildWordParagraphXml(
              `[VIDEO: ${blk.videoUrl}${blk.title ? ` | ${blk.title}` : ""}]`
            )
          );
        }
        break;
      }

      case "collapsible": {
        if (blk.title) {
          bodyChunks.push(
            buildWordParagraphXml(`${headingPrefix}${blk.title}`, {
              style: "Heading2",
              align: "left",
            })
          );
        }
        (blk.collapsibleItems || []).forEach((ci) => {
          bodyChunks.push(
            buildWordParagraphXml(ci.text || "", {
              boldPrefix: ci.label ? `${ci.label}:` : undefined,
            })
          );
        });
        break;
      }

      default: {
        if (blk.value) bodyChunks.push(buildWordParagraphXml(blk.value));
      }
    }
  };

  (refined.blocks || []).forEach((blk) => renderBlockToWordXml(blk, 0));

  // Lampirkan sisa gambar yang belum sempat terhubung ke blok mana pun agar tidak hilang
  const remainingImages = preparedImages.filter(
    (img) => !embeddedMediaKeys.has(img.sourceKey)
  );
  if (remainingImages.length > 0) {
    bodyChunks.push(
      buildWordParagraphXml("Lampiran Gambar Naskah", {
        style: "Heading2",
        align: "left",
      })
    );
    remainingImages.forEach((img) => {
      figureNumber += 1;
      bodyChunks.push(buildWordImageXml(img, drawingIdSeq++));
      bodyChunks.push(
        buildWordParagraphXml(
          `Gambar ${figureNumber}: ${img.caption || `Ilustrasi ${figureNumber}`}`,
          { style: "Caption", align: "center" }
        )
      );
    });
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document
  xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    ${bodyChunks.join("\n")}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const imageRelTags = preparedImages
    .map(
      (img) =>
        `  <Relationship Id="${img.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${img.targetPath}"/>`
    )
    .join("\n");

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
${imageRelTags}
</Relationships>`;

  const encoder = new TextEncoder();
  const entries: { name: string; data: Uint8Array }[] = [
    { name: "[Content_Types].xml", data: encoder.encode(contentTypesXml) },
    { name: "_rels/.rels", data: encoder.encode(rootRelsXml) },
    { name: "word/_rels/document.xml.rels", data: encoder.encode(docRelsXml) },
    { name: "word/styles.xml", data: encoder.encode(buildStylesXml()) },
    { name: "word/document.xml", data: encoder.encode(documentXml) },
  ];

  preparedImages.forEach((img) => {
    entries.push({
      name: `word/${img.targetPath}`,
      data: img.bytes,
    });
  });

  return buildDocxZipBlob(entries);
}