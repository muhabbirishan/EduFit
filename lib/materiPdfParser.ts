import { SubPointStyle } from "@/components/admin/materi/MateriPage";
import {
    DocumentImportResult,
    ImportValidationWarning,
    ParsedDocNode,
    ParsedEquationData,
    buildBlocksFromParsedNodes,
    detectShortcode,
} from "./materiDocxParser";

interface RawPdfSpan {
  text: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  fontName: string;
  isBold: boolean;
  isItalic: boolean;
}

interface RawPdfLine {
  pageNumber: number;
  pageHeight: number;
  y: number;
  minX: number;
  maxFontSize: number;
  avgFontSize: number;
  isBold: boolean;
  isItalic: boolean;
  text: string;
  spans: RawPdfSpan[];
  columns: { x: number; text: string }[];
}

function cleanPdfText(raw: string): string {
  return raw
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function isBoldFontName(fontName: string): boolean {
  return /(bold|black|heavy|semibold|demi|medi)/i.test(fontName);
}

function isItalicFontName(fontName: string): boolean {
  return /(italic|oblique|slanted)/i.test(fontName);
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 11;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Mengelompokkan fragmen teks (spans) dalam 1 baris menjadi kolom-kolom
 * berdasarkan jarak horizontal (gap) untuk mendeteksi tabel PDF.
 */
function splitLineIntoColumns(
  spans: RawPdfSpan[],
  avgFontSize: number
): { x: number; text: string }[] {
  if (spans.length === 0) return [];
  const gapThreshold = Math.max(18, avgFontSize * 2.1);
  const cols: { x: number; endX: number; parts: string[] }[] = [];

  for (const sp of spans) {
    if (!sp.text.trim()) continue;
    const prev = cols[cols.length - 1];
    if (!prev) {
      cols.push({
        x: sp.x,
        endX: sp.x + Math.max(sp.width, sp.text.length * avgFontSize * 0.45),
        parts: [sp.text],
      });
      continue;
    }

    const gap = sp.x - prev.endX;
    if (gap >= gapThreshold) {
      cols.push({
        x: sp.x,
        endX: sp.x + Math.max(sp.width, sp.text.length * avgFontSize * 0.45),
        parts: [sp.text],
      });
    } else {
      const needsSpace = gap > avgFontSize * 0.14;
      prev.parts.push(needsSpace ? ` ${sp.text}` : sp.text);
      prev.endX = Math.max(
        prev.endX,
        sp.x + Math.max(sp.width, sp.text.length * avgFontSize * 0.45)
      );
    }
  }

  return cols.map((c) => ({
    x: c.x,
    text: cleanPdfText(c.parts.join("")),
  }));
}

/**
 * Menyaring baris header/footer berulang (nomor halaman, judul berjalan).
 */
function isRunningHeaderOrFooter(line: RawPdfLine): boolean {
  const txt = line.text.trim();
  if (!txt) return true;

  const isNearTop = line.y > line.pageHeight * 0.93;
  const isNearBottom = line.y < line.pageHeight * 0.07;

  if (isNearTop || isNearBottom) {
    if (/^(halaman|page)?\s*\d+(\s*\/\s*\d+)?$/i.test(txt)) return true;
    if (/standar naskah impor edufit/i.test(txt)) return true;
    if (/edufit\s+pjok\s+kelas\s+(x|xi|xii|10|11|12)\s*[·\-]/i.test(txt)) {
      return true;
    }
  }

  return false;
}

function tryParseStandaloneEquation(text: string): ParsedEquationData | null {
  const t = cleanPdfText(text);
  if (t.length < 5 || t.length > 95) return null;
  if (!t.includes("=")) return null;

  // Jangan anggap paragraf panjang berkalimat biasa sebagai rumus
  if (/[.?!]\s+[A-Z]/.test(t)) return null;

  const looksLikeFormula =
    /^(imt|total nilai|tinggi loncatan|skor total|\d[\d,\.\s]*[+\-×x*/−])/i.test(t);
  if (!looksLikeFormula) return null;

  // Format pecahan sederhana: "IMT = A / B"
  const fracMatch = t.match(/^([^=]+)=\s*([^\/=]+)\/\s*([^=]+?)(?:\s*([=≈].+))?$/);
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

function detectListPrefix(text: string): {
  ordered: boolean;
  style: SubPointStyle;
  cleaned: string;
} | null {
  const t = text.trim();

  // Bullet simbol
  if (/^[•●▪▫○◦■\-–]\s+/.test(t)) {
    return {
      ordered: false,
      style: "bullet",
      cleaned: t.replace(/^[•●▪▫○◦■\-–]\s+/, "").trim(),
    };
  }

  // Angka kurung: "1) ..."
  if (/^\d{1,2}\)\s+/.test(t)) {
    return {
      ordered: true,
      style: "paren_number",
      cleaned: t.replace(/^\d{1,2}\)\s+/, "").trim(),
    };
  }

  // Huruf kecil: "a. ..." (hindari opsi soal A. B. C. D.)
  if (/^[a-z]\.\s+/.test(t)) {
    return {
      ordered: true,
      style: "alpha_lower",
      cleaned: t.replace(/^[a-z]\.\s+/, "").trim(),
    };
  }

  return null;
}

function isLikelyTableHeaderLine(line: RawPdfLine): boolean {
  if (line.columns.length < 2) return false;
  const joined = line.columns.map((c) => c.text.toLowerCase()).join("|");
  if (
    joined.includes("istilah") ||
    joined.includes("aspek") ||
    joined.includes("pengertian") ||
    joined.includes("data|nilai") ||
    joined.includes("butir tes") ||
    joined.includes("jumlah nilai")
  ) {
    return true;
  }
  return line.isBold && line.columns.length >= 2 && line.columns.length <= 5;
}

function alignRowToColumnAnchors(
  cols: { x: number; text: string }[],
  anchors: number[]
): string[] {
  const cells = anchors.map(() => "");
  for (const c of cols) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < anchors.length; i++) {
      const dist = Math.abs(c.x - anchors[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    cells[bestIdx] = cells[bestIdx]
      ? `${cells[bestIdx]} ${c.text}`.trim()
      : c.text;
  }
  return cells;
}

function looksLikeExplicitSectionBoundary(
  line: RawPdfLine,
  bodyFontSize: number
): boolean {
  const t = line.text.trim();
  if (!t) return true;
  if (detectShortcode(t)) return true;
  if (/^[A-L]\.\s+[A-Z]/.test(t)) return true;
  if (/^(Gambar|Tabel)\s+\d+\s*:/i.test(t)) return true;
  if (/^(Pertanyaan pemantik|Kesimpulan|Perhatian|Catatan|Tips|Peringatan|Kunci|Pembahasan|Panduan|Acuan)\s*:/i.test(t)) {
    return true;
  }
  if (/^[A-E]\.\s+/.test(t)) return true;
  if (line.maxFontSize >= bodyFontSize * 1.18 && line.isBold) return true;
  return false;
}

/**
 * Mengekstrak dokumen PDF secara lokal di browser menggunakan `pdfjs-dist`
 * lalu mengonversinya ke struktur `DocumentImportResult` EduFit.
 */
export async function parsePdfToEduFitMateri(
  file: File
): Promise<DocumentImportResult> {
  const pdfjsLib = await import("pdfjs-dist");

  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
    } catch {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    }
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;

  const allLines: RawPdfLine[] = [];
  const fontSizeSamples: number[] = [];
  let detectedRasterImageOps = 0;

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    // Hitung jumlah gambar raster di dalam PDF untuk peringatan di Staging Modal
    try {
      const opList = await page.getOperatorList();
      const paintImgOp = pdfjsLib.OPS.paintImageXObject;
      const paintInlineOp = pdfjsLib.OPS.paintInlineImageXObject;
      for (const fn of opList.fnArray) {
        if (fn === paintImgOp || fn === paintInlineOp) {
          detectedRasterImageOps++;
        }
      }
    } catch {
      // Abaikan jika operator list gagal dibaca
    }

    const spans: RawPdfSpan[] = [];
    for (const rawItem of textContent.items as any[]) {
      const str = String(rawItem?.str || "");
      if (!str.trim()) continue;
      const tx = Array.isArray(rawItem.transform)
        ? rawItem.transform
        : [1, 0, 0, 1, 0, 0];
      const fontSize = Math.max(6, Math.hypot(tx[0], tx[1]) || Math.abs(tx[3]) || 10.5);
      const x = Number(tx[4]) || 0;
      const y = Number(tx[5]) || 0;
      const width = Number(rawItem.width) || 0;
      const fontName = String(rawItem.fontName || "");

      spans.push({
        text: str,
        x,
        y,
        width,
        fontSize,
        fontName,
        isBold: isBoldFontName(fontName),
        isItalic: isItalicFontName(fontName),
      });
      fontSizeSamples.push(Math.round(fontSize * 2) / 2);
    }

    // Kelompokkan spans berdasarkan posisi Y yang berdekatan
    spans.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.2) return b.y - a.y;
      return a.x - b.x;
    });

    const pageLines: RawPdfLine[] = [];
    for (const sp of spans) {
      const lastLine = pageLines[pageLines.length - 1];
      if (lastLine && Math.abs(lastLine.y - sp.y) <= Math.max(3.4, sp.fontSize * 0.35)) {
        lastLine.spans.push(sp);
        lastLine.minX = Math.min(lastLine.minX, sp.x);
        lastLine.maxFontSize = Math.max(lastLine.maxFontSize, sp.fontSize);
      } else {
        pageLines.push({
          pageNumber: pageNum,
          pageHeight: viewport.height,
          y: sp.y,
          minX: sp.x,
          maxFontSize: sp.fontSize,
          avgFontSize: sp.fontSize,
          isBold: sp.isBold,
          isItalic: sp.isItalic,
          text: "",
          spans: [sp],
          columns: [],
        });
      }
    }

    for (const ln of pageLines) {
      ln.spans.sort((a, b) => a.x - b.x);
      const avgFs =
        ln.spans.reduce((acc, s) => acc + s.fontSize, 0) /
        Math.max(1, ln.spans.length);
      ln.avgFontSize = avgFs;
      ln.columns = splitLineIntoColumns(ln.spans, avgFs);
      ln.text = cleanPdfText(ln.columns.map((c) => c.text).join(" "));
      ln.isBold =
        ln.spans.filter((s) => s.isBold).length >= Math.ceil(ln.spans.length * 0.6);
      ln.isItalic =
        ln.spans.filter((s) => s.isItalic).length >= Math.ceil(ln.spans.length * 0.6);

      if (!isRunningHeaderOrFooter(ln)) {
        allLines.push(ln);
      }
    }
  }

  const bodyFontSize = computeMedian(fontSizeSamples);
  const leftMarginBaseline = computeMedian(
    allLines.map((l) => Math.round(l.minX))
  );

  const parsedNodes: ParsedDocNode[] = [];
  let inGlossaryOrCaseTable = false;
  let i = 0;

  while (i < allLines.length) {
    const ln = allLines[i];
    const txt = ln.text;
    if (!txt) {
      i++;
      continue;
    }

    // 1. Smart Shortcode [KALKULATOR: IMT], [SIMULASI: FITT], dll.
    const sc = detectShortcode(txt);
    if (sc) {
      parsedNodes.push({ kind: "shortcode", text: txt, ...sc });
      i++;
      continue;
    }

    // 2. Title & Subtitle pada halaman 1
    if (
      ln.pageNumber === 1 &&
      parsedNodes.length === 0 &&
      (ln.maxFontSize >= bodyFontSize * 1.38 || /^UNIT\s+\d+/i.test(txt))
    ) {
      let titleText = txt;
      let j = i + 1;
      // Gabungkan judul yang membungkus ke baris 2
      while (
        j < allLines.length &&
        allLines[j].pageNumber === 1 &&
        allLines[j].maxFontSize >= bodyFontSize * 1.3 &&
        !/^EduFit\s+Kelas/i.test(allLines[j].text)
      ) {
        titleText = `${titleText} ${allLines[j].text}`.trim();
        j++;
      }
      parsedNodes.push({ kind: "title", text: titleText });

      if (
        j < allLines.length &&
        allLines[j].pageNumber === 1 &&
        /(edufit|kelas\s+(x|xi|xii|10|11|12)|fase\s+[ef])/i.test(allLines[j].text)
      ) {
        parsedNodes.push({ kind: "subtitle", text: allLines[j].text });
        j++;
      }
      i = j;
      continue;
    }

    // 3. Heading 1 (Bab A. - L.)
    if (
      /^[A-L]\.\s+/.test(txt) &&
      (ln.maxFontSize >= bodyFontSize * 1.12 || ln.isBold || txt.length < 90)
    ) {
      let h1Text = txt;
      if (
        i + 1 < allLines.length &&
        allLines[i + 1].pageNumber === ln.pageNumber &&
        allLines[i + 1].maxFontSize >= bodyFontSize * 1.12 &&
        allLines[i + 1].isBold &&
        !/^([A-L]|\d+)\.\s+/.test(allLines[i + 1].text)
      ) {
        h1Text = `${h1Text} ${allLines[i + 1].text}`.trim();
        i++;
      }
      inGlossaryOrCaseTable = /(glosarium|studi kasus)/i.test(h1Text);
      parsedNodes.push({ kind: "heading1", text: h1Text });
      i++;
      continue;
    }

    // 4. Caption Gambar / Tabel
    if (/^Gambar\s+\d+\s*:/i.test(txt)) {
      // Buat placeholder figure agar posisi & caption gambar tetap rapi di blok Editor
      parsedNodes.push({ kind: "image", text: "", mediaKey: "" });
      parsedNodes.push({ kind: "caption", text: txt });
      i++;
      continue;
    }
    if (/^Tabel\s+\d+\s*:/i.test(txt)) {
      parsedNodes.push({ kind: "caption", text: txt });
      i++;
      continue;
    }

    // 5. Deteksi Blok Tabel Multi-Kolom (termasuk yang melintasi batas halaman)
    const prevNode = parsedNodes[parsedNodes.length - 1];
    const captionExpectsTable =
      prevNode?.kind === "caption" && /^tabel\s+\d+\s*:/i.test(prevNode.text);

    if (
      (captionExpectsTable || inGlossaryOrCaseTable || isLikelyTableHeaderLine(ln)) &&
      ln.columns.length >= 2 &&
      ln.columns.length <= 5
    ) {
      const anchors = ln.columns.map((c) => c.x);
      const tableRows: string[][] = [ln.columns.map((c) => c.text)];
      let j = i + 1;

      while (j < allLines.length) {
        const nextLn = allLines[j];
        if (looksLikeExplicitSectionBoundary(nextLn, bodyFontSize)) break;

        if (nextLn.columns.length >= 2) {
          const aligned = alignRowToColumnAnchors(nextLn.columns, anchors);
          // Jika baris ini adalah lanjutan teks yang terbungkus dari baris sebelumnya (kolom 0 kosong)
          if (!aligned[0] && tableRows.length > 1) {
            const lastRow = tableRows[tableRows.length - 1];
            for (let cIdx = 0; cIdx < aligned.length; cIdx++) {
              if (aligned[cIdx]) {
                lastRow[cIdx] = `${lastRow[cIdx]} ${aligned[cIdx]}`.trim();
              }
            }
          } else {
            tableRows.push(aligned);
          }
          j++;
          continue;
        }

        // Baris 1-kolom yang terbungkus di kolom kanan/kiri pada baris tabel aktif
        const lastRow = tableRows[tableRows.length - 1];
        if (tableRows.length > 1 && nextLn.minX > anchors[0] + 24) {
          const aligned = alignRowToColumnAnchors(nextLn.columns, anchors);
          for (let cIdx = 0; cIdx < aligned.length; cIdx++) {
            if (aligned[cIdx]) {
              lastRow[cIdx] = `${lastRow[cIdx]} ${aligned[cIdx]}`.trim();
            }
          }
          j++;
          continue;
        }

        break;
      }

      if (tableRows.length >= 2) {
        parsedNodes.push({ kind: "table", text: "", tableRows });
        i = j;
        continue;
      }
    }

    // 6. Heading 2 (1. Sub-Bab...) vs Numbered List Item
    if (/^\d{1,2}\.\s+/.test(txt)) {
      const isHeading2Style =
        ln.maxFontSize >= bodyFontSize * 1.07 ||
        (ln.isBold && txt.length < 95 && !txt.endsWith("."));

      if (isHeading2Style) {
        parsedNodes.push({ kind: "heading2", text: txt });
      } else {
        parsedNodes.push({
          kind: "list_item",
          text: txt.replace(/^\d{1,2}\.\s+/, "").trim(),
          listOrdered: true,
          listStyle: "number",
          listLevel: ln.minX > leftMarginBaseline + 22 ? 1 : 0,
        });
      }
      i++;
      continue;
    }

    // 7. Heading 3 (Tahap 1 — ..., a. Contoh Siswa...)
    if (
      (/^Tahap\s+\d+/i.test(txt) || (/^[a-z]\.\s+/.test(txt) && ln.isBold)) &&
      txt.length < 80
    ) {
      parsedNodes.push({ kind: "heading3", text: txt });
      i++;
      continue;
    }

    // 8. Kotak Sorotan / Quote
    if (
      /^(Pertanyaan pemantik|Tips EduFit|Tips|Perhatian|Catatan verifikasi|Peringatan|Kesimpulan|Inti pembelajaran)\s*:/i.test(
        txt
      )
    ) {
      let quoteText = txt;
      let j = i + 1;
      while (
        j < allLines.length &&
        allLines[j].pageNumber === ln.pageNumber &&
        Math.abs(allLines[j - 1].y - allLines[j].y) <= bodyFontSize * 1.75 &&
        !looksLikeExplicitSectionBoundary(allLines[j], bodyFontSize) &&
        !detectListPrefix(allLines[j].text)
      ) {
        quoteText = `${quoteText} ${allLines[j].text}`.trim();
        j++;
      }
      parsedNodes.push({ kind: "quote", text: quoteText });
      i = j;
      continue;
    }

    // 9. Daftar Poin (Bullet / Alpha / Paren)
    const listPref = detectListPrefix(txt);
    if (listPref) {
      let itemText = listPref.cleaned;
      let j = i + 1;
      while (
        j < allLines.length &&
        allLines[j].pageNumber === ln.pageNumber &&
        Math.abs(allLines[j - 1].y - allLines[j].y) <= bodyFontSize * 1.75 &&
        !looksLikeExplicitSectionBoundary(allLines[j], bodyFontSize) &&
        !detectListPrefix(allLines[j].text) &&
        !/^\d{1,2}\.\s+/.test(allLines[j].text)
      ) {
        itemText = `${itemText} ${allLines[j].text}`.trim();
        j++;
      }
      parsedNodes.push({
        kind: "list_item",
        text: itemText,
        listOrdered: listPref.ordered,
        listStyle: listPref.style,
        listLevel: ln.minX > leftMarginBaseline + 22 ? 1 : 0,
      });
      i = j;
      continue;
    }

    // 10. Rumus berdiri sendiri
    const eq = tryParseStandaloneEquation(txt);
    if (eq) {
      parsedNodes.push({
        kind: "equation",
        text: eq.rawText,
        equation: eq,
      });
      i++;
      continue;
    }

    // 11. Paragraf biasa (gabungkan baris terbungkus dalam 1 paragraf)
    let paraText = txt;
    const paraItalic = ln.isItalic;
    const isLabelStart = /^[^:]{2,42}:\s+/.test(txt);
    const isOptionStart = /^[A-E]\.\s+/.test(txt);
    let j = i + 1;

    while (
      j < allLines.length &&
      allLines[j].pageNumber === ln.pageNumber &&
      Math.abs(allLines[j - 1].y - allLines[j].y) <= bodyFontSize * 1.72 &&
      !looksLikeExplicitSectionBoundary(allLines[j], bodyFontSize) &&
      !detectListPrefix(allLines[j].text) &&
      !/^\d{1,2}\.\s+/.test(allLines[j].text) &&
      !/^[^:]{2,36}:\s+/.test(allLines[j].text) &&
      !tryParseStandaloneEquation(allLines[j].text)
    ) {
      if (isOptionStart && /^[A-E]\.\s+/.test(allLines[j].text)) break;
      if (isLabelStart && allLines[j].isBold && allLines[j].text.length < 40) break;
      paraText = `${paraText} ${allLines[j].text}`.trim();
      j++;
    }

    parsedNodes.push({
      kind: "paragraph",
      text: paraText,
      isItalic: paraItalic,
      isBold: ln.isBold,
    });
    i = j;
  }

  const result = buildBlocksFromParsedNodes({
    sourceFormat: "pdf",
    fileName: file.name,
    nodes: parsedNodes,
    mediaFiles: [],
  });

  // Tambahkan peringatan khusus PDF agar admin tahu batas ekstraksi PDF dibanding .docx
  const pdfWarnings: ImportValidationWarning[] = [
    {
      severity: "warning",
      section: "Mode Impor PDF",
      message:
        detectedRasterImageOps > 0
          ? `Terdeteksi ~${detectedRasterImageOps} objek gambar di dalam PDF. Format PDF tidak menyimpan gambar terpisah secara utuh—unggah file .docx asli untuk impor gambar otomatis, atau lengkapi gambar manual di Editor Blok.`
          : "Impor PDF memproses teks & tabel secara heuristik. Untuk hasil paling presisi (termasuk ekstraksi gambar & rumus Word otomatis), gunakan file .docx sesuai Standar EduFit.",
    },
    ...result.warnings,
  ];

  return {
    ...result,
    warnings: pdfWarnings,
  };
}