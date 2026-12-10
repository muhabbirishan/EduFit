"use client";

import {
  DocumentImportResult,
  ExtractedMediaFile,
  generateEduFitWordTemplateBlob,
  parseDocxToEduFitMateri,
  replaceMediaPlaceholdersInBlocks,
} from "@/lib/materiDocxParser";
import { parsePdfToEduFitMateri } from "@/lib/materiPdfParser";
import {
  ReformatSummary,
  generatePolishedEduFitDocxBlob,
  refineImportResultForEduFit,
} from "@/lib/materiWordReformatter";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPaste,
  Download,
  FileCheck2,
  FileUp,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  Table as TableIcon,
  UploadCloud,
  Wand2,
  X
} from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ContentBlock } from "./MateriPage";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

export interface DocumentImportAppliedPayload {
  unitName: string;
  detectedGrade: 10 | 11 | 12 | null;
  triggerQuestion: string;
  coverImageUrl: string;
  blocks: ContentBlock[];
  sourceFormat: "docx" | "pdf";
  uploadedImageCount: number;
}

export interface DocumentImportModalProps {
  isOpen: boolean;
  defaultGrade: number;
  onClose: () => void;
  onApplyImport: (payload: DocumentImportAppliedPayload) => void;
  onNotify: (
    title: string,
    message: string,
    type?: "success" | "error" | "info"
  ) => void;
  onApplyLegacyRawText?: (rawText: string) => void;
}

type ModalTab = "upload" | "guide" | "paste";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function compressBlobToWebpDataUrl(
  blob: Blob,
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
        if (!ctx) return reject(new Error("Canvas tidak tersedia"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", quality));
      };
      img.onerror = (err) => reject(err);
      img.src = String(ev.target?.result || "");
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(blob);
  });
}

async function uploadMediaSilentToSupabase(
  media: ExtractedMediaFile
): Promise<string> {
  try {
    const cleanExt = (media.filename.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const filePath = `materi/import-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 8)}.${cleanExt || "jpg"}`;

    const fileObj = new File([media.blob], media.filename, {
      type: media.mimeType || "image/jpeg",
    });

    const { error: uploadError } = await supabase.storage
      .from("edufit_media")
      .upload(filePath, fileObj, {
        cacheControl: "3600",
        upsert: true,
        contentType: fileObj.type,
      });

    if (uploadError) {
      return await compressBlobToWebpDataUrl(media.blob);
    }

    const { data } = supabase.storage
      .from("edufit_media")
      .getPublicUrl(filePath);
    return data.publicUrl;
  } catch {
    return await compressBlobToWebpDataUrl(media.blob);
  }
}

function getBlockTypeBadgeLabel(type: string): string {
  switch (type) {
    case "cp_tp":
      return "Identitas & TP";
    case "section_container":
      return "Bab Utama";
    case "topic_section":
      return "Sub-Bab";
    case "procedure":
      return "Panduan Gerak";
    case "table":
      return "Tabel Data";
    case "formula":
      return "Rumus / Kalkulator";
    case "case_study":
      return "Studi Kasus";
    case "learning_activity":
      return "Aktivitas A/B";
    case "reflection":
      return "Refleksi";
    case "quiz":
      return "Soal Latihan";
    case "glossary":
      return "Glosarium";
    case "list":
      return "Daftar Poin";
    case "callout":
      return "Kotak Catatan";
    case "figure":
      return "Gambar";
    case "fitt_simulator":
      return "Simulasi FITT";
    case "tempo_simulator":
      return "Grafik Latihan";
    case "video":
      return "Video";
    default:
      return "Paragraf";
  }
}

export default function DocumentImportModal({
  isOpen,
  defaultGrade,
  onClose,
  onApplyImport,
  onNotify,
  onApplyLegacyRawText,
}: DocumentImportModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [parsedResult, setParsedResult] = useState<DocumentImportResult | null>(
    null
  );
  const [reformatSummary, setReformatSummary] =
    useState<ReformatSummary | null>(null);
  const [editableUnitName, setEditableUnitName] = useState("");
  const [editableGrade, setEditableGrade] = useState<10 | 11 | 12>(
    defaultGrade === 11 ? 11 : defaultGrade === 12 ? 12 : 10
  );
  const [selectedCoverKey, setSelectedCoverKey] = useState<string | null>(null);

  const [isGeneratingPolishedDocx, setIsGeneratingPolishedDocx] =
    useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  }>({ done: 0, total: 0 });
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

  const [rawPasteText, setRawPasteText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const revokeParsedMediaUrls = useCallback(
    (result: DocumentImportResult | null) => {
      if (!result) return;
      result.mediaFiles.forEach((m) => {
        if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
      });
    },
    []
  );

  useEffect(() => {
    return () => {
      revokeParsedMediaUrls(parsedResult);
    };
  }, [parsedResult, revokeParsedMediaUrls]);

  const handleResetStaging = () => {
    revokeParsedMediaUrls(parsedResult);
    setParsedResult(null);
    setReformatSummary(null);
    setParseError(null);
    setEditableUnitName("");
    setSelectedCoverKey(null);
    setUploadProgress({ done: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCloseSafe = () => {
    if (isUploadingMedia || isParsing || isGeneratingPolishedDocx) return;
    handleResetStaging();
    onClose();
  };

  const processSelectedFile = async (file: File) => {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (ext !== "docx" && ext !== "pdf") {
      setParseError(
        "Format berkas belum didukung. Unggah dokumen Word (.docx) atau PDF (.pdf)."
      );
      return;
    }

    revokeParsedMediaUrls(parsedResult);
    setParsedResult(null);
    setReformatSummary(null);
    setParseError(null);
    setIsParsing(true);

    try {
      const rawResult =
        ext === "docx"
          ? await parseDocxToEduFitMateri(file)
          : await parsePdfToEduFitMateri(file);

      // Langsung jalankan Penyesuaian & Perapian Otomatis agar naskah dosen selalu siap pakai
      const { refinedResult, summary } = refineImportResultForEduFit(
        rawResult,
        rawResult.unitName,
        defaultGrade
      );

      setParsedResult(refinedResult);
      setReformatSummary(summary);
      setEditableUnitName(refinedResult.unitName);
      setEditableGrade(summary.gradeLevel);
      setSelectedCoverKey(
        refinedResult.coverMediaKey || refinedResult.mediaFiles[0]?.key || null
      );
    } catch (err: any) {
      setParseError(
        err?.message ||
          "Gagal membaca isi dokumen. Pastikan berkas tidak dikunci kata sandi atau rusak."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processSelectedFile(file);
  };

  const handleDownloadPolishedDocx = async () => {
    if (!parsedResult || isGeneratingPolishedDocx) return;
    setIsGeneratingPolishedDocx(true);
    try {
      const { refinedResult } = refineImportResultForEduFit(
        parsedResult,
        editableUnitName,
        editableGrade
      );
      const blob = await generatePolishedEduFitDocxBlob(
        refinedResult,
        selectedCoverKey
      );
      const safeFilename = (editableUnitName || refinedResult.unitName || "Materi")
        .replace(/[^a-zA-Z0-9\s\-_]/g, "")
        .trim()
        .replace(/\s+/g, "_")
        .slice(0, 64);

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `EduFit_Rapi_Kls${editableGrade}_${safeFilename || "Unit"}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onNotify(
        "Word Rapi Berhasil Diunduh",
        "Naskah Times New Roman 12pt beserta Heading, Tabel, dan Caption siap dibuka di Word atau disimpan ke PDF.",
        "success"
      );
    } catch (err: any) {
      onNotify(
        "Gagal Menyusun Word Rapi",
        err?.message || "Terjadi kendala saat menyusun ulang berkas Word.",
        "error"
      );
    } finally {
      setIsGeneratingPolishedDocx(false);
    }
  };

  const handleDownloadTemplateDocx = async () => {
    if (isDownloadingTemplate) return;
    setIsDownloadingTemplate(true);
    try {
      const blob = await generateEduFitWordTemplateBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Template_Unit_Materi_EduFit.docx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onNotify(
        "Template Word Diunduh",
        "Buka Template_Unit_Materi_EduFit.docx di Microsoft Word lalu isi sesuai contoh.",
        "success"
      );
    } catch {
      onNotify(
        "Gagal Membuat Template",
        "Terjadi gangguan saat menyusun template Word.",
        "error"
      );
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleCommitImportToEditor = async () => {
    if (!parsedResult || isUploadingMedia) return;

    const cleanTitle = editableUnitName.trim() || parsedResult.unitName;
    const mediaList = parsedResult.mediaFiles;

    setIsUploadingMedia(true);
    setUploadProgress({ done: 0, total: mediaList.length });

    try {
      const urlMap: Record<string, string> = {};

      const batchSize = 3;
      for (let i = 0; i < mediaList.length; i += batchSize) {
        const chunk = mediaList.slice(i, i + batchSize);
        const uploadedUrls = await Promise.all(
          chunk.map((m) => uploadMediaSilentToSupabase(m))
        );
        chunk.forEach((m, idx) => {
          urlMap[m.key] = uploadedUrls[idx];
        });
        setUploadProgress({
          done: Math.min(mediaList.length, i + chunk.length),
          total: mediaList.length,
        });
      }

      const hydratedBlocks = replaceMediaPlaceholdersInBlocks(
        parsedResult.blocks,
        urlMap
      );
      const resolvedCoverUrl =
        selectedCoverKey && urlMap[selectedCoverKey]
          ? urlMap[selectedCoverKey]
          : "";

      onApplyImport({
        unitName: cleanTitle,
        detectedGrade: editableGrade,
        triggerQuestion: parsedResult.triggerQuestion,
        coverImageUrl: resolvedCoverUrl,
        blocks: hydratedBlocks,
        sourceFormat: parsedResult.sourceFormat,
        uploadedImageCount: mediaList.length,
      });

      handleResetStaging();
      onClose();
    } catch (err: any) {
      onNotify(
        "Gagal Memasukkan Materi",
        err?.message || "Periksa koneksi internet saat mengunggah gambar.",
        "error"
      );
    } finally {
      setIsUploadingMedia(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-5 edufit-modal-open">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/75 backdrop-blur-xs"
          onClick={handleCloseSafe}
        />

        <motion.div
          initial={{ y: 36, scale: 0.98, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          exit={{ y: 28, scale: 0.98, opacity: 0 }}
          transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
          className="w-full sm:max-w-4xl max-h-[93vh] overflow-hidden flex flex-col relative z-10 edufit-sheet-modal"
        >
          <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mt-3 shrink-0" />

          {/* HEADER MODAL */}
          <div className="p-4 sm:p-6 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <span className="text-xs font-semibold text-role-accent block mb-0.5">
                Penyesuaian Naskah Otomatis
              </span>
              <h3 className="text-lg sm:text-2xl font-semibold tracking-tight truncate">
                Rapikan &amp; Impor Dokumen Word / PDF
              </h3>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-full edufit-surface-subtle">
                {(
                  [
                    { key: "upload", label: "Unggah & Rapikan", icon: Wand2 },
                    { key: "guide", label: "Panduan", icon: BookOpen },
                    { key: "paste", label: "Tempel Teks", icon: ClipboardPaste },
                  ] as const
                ).map((t) => {
                  const IconC = t.icon;
                  const active = activeTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      disabled={isUploadingMedia || isGeneratingPolishedDocx}
                      onClick={() => setActiveTab(t.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-all ${
                        active
                          ? "seg-btn-active font-semibold shadow-2xs"
                          : "seg-btn-idle"
                      }`}
                    >
                      <IconC size={13} />
                      <span className="hidden min-[425px]:inline">
                        {t.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={
                  isUploadingMedia || isParsing || isGeneratingPolishedDocx
                }
                onClick={handleCloseSafe}
                className="w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle disabled:opacity-35 edufit-tactile"
                title="Tutup"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* BODY MODAL */}
          <div className="p-4 sm:p-6 overflow-y-auto no-scrollbar flex-1 space-y-5">
            {activeTab === "upload" ? (
              !parsedResult ? (
                /* ZONA UNGGAH DRAG & DROP */
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => !isParsing && fileInputRef.current?.click()}
                    className={`p-7 sm:p-11 rounded-[24px] border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-3.5 ${
                      isDragging
                        ? "border-[var(--role-accent)] bg-[var(--role-accent)]/5 scale-[1.005]"
                        : "border-hairline edufit-surface-subtle hover:opacity-95"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".docx,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />

                    <div className="w-14 h-14 rounded-2xl telemetry-bar-primary flex items-center justify-center shadow-md">
                      {isParsing ? (
                        <Loader2 size={24} className="animate-spin" />
                      ) : (
                        <UploadCloud size={24} />
                      )}
                    </div>

                    <div className="space-y-1.5 max-w-xl">
                      <h4 className="text-base sm:text-lg font-semibold">
                        {isParsing
                          ? "Sedang Membaca & Merapikan Naskah..."
                          : "Pilih atau Seret Dokumen Word (.docx) atau PDF"}
                      </h4>
                      <p className="text-xs opacity-70 leading-relaxed">
                        {isParsing
                          ? "Menyesuaikan susunan bab, tabel, gambar, dan keterangan agar sesuai standar aplikasi EduFit."
                          : "Tidak perlu memformat ulang secara manual di Word. Unggah naskah asli Anda, lalu sistem akan otomatis merapikannya ke format Times New Roman lengkap dengan Heading, Tabel, dan Caption yang siap diunduh kembali atau langsung masuk ke materi."}
                      </p>
                    </div>

                    {!isParsing && (
                      <span className="h-11 px-6 rounded-full text-xs font-semibold inline-flex items-center gap-2 btn-role-primary shadow-sm edufit-tactile">
                        <FileUp size={14} /> Pilih Dokumen dari Perangkat
                      </span>
                    )}
                  </div>

                  {parseError && (
                    <div className="p-4 rounded-[20px] badge-tint-rose flex items-start gap-3 text-xs">
                      <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <strong className="block">
                          Dokumen Belum Dapat Dibaca
                        </strong>
                        <p className="opacity-90">{parseError}</p>
                      </div>
                    </div>
                  )}

                  {/* KEUNGGULAN PERAPI OTOMATIS + UNDUH TEMPLATE */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-7 p-4 rounded-[20px] edufit-card-secondary space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-role-accent">
                        <Wand2 size={14} />
                        <span>Otomatis Rapi &amp; Siap Bagikan / Cetak PDF</span>
                      </div>
                      <p className="text-xs opacity-70 leading-relaxed">
                        Hasil perapian bisa langsung diunduh menjadi berkas{" "}
                        <strong>Word baru (.docx)</strong> berhuruf Times New
                        Roman 12pt dengan margin A4 standar, Heading 1–3, tabel
                        berbingkai, dan keterangan gambar/tabel otomatis.
                      </p>
                    </div>

                    <div className="md:col-span-5 p-4 rounded-[20px] edufit-surface-subtle flex flex-col justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold block">
                          Ingin Mulai dari Kosong?
                        </span>
                        <p className="text-[11.5px] opacity-65 mt-0.5">
                          Unduh contoh kerangka Word resmi EduFit sebagai acuan
                          penulisan baru.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isDownloadingTemplate}
                        onClick={handleDownloadTemplateDocx}
                        className="w-full h-10 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer badge-tint-role edufit-tactile"
                      >
                        <Download size={13} />
                        <span>
                          {isDownloadingTemplate
                            ? "Menyusun..."
                            : "Unduh Contoh Template"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* HASIL PENYESUAIAN OTOMATIS: UNDUH WORD RAPI ATAU LANGSUNG TERAPKAN */
                <div className="space-y-4">
                  {/* Banner Status Perapian Otomatis */}
                  <div className="p-4 rounded-[22px] edufit-card-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl telemetry-bar-primary flex items-center justify-center shrink-0">
                        <FileCheck2 size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-semibold truncate">
                            {parsedResult.fileName}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold uppercase badge-tint-role shrink-0">
                            Sudah Dirapikan
                          </span>
                        </div>
                        <p className="text-[11.5px] opacity-70 mt-0.5">
                          Anda bisa mengunduh Word yang sudah rapi untuk
                          diperiksa/dicetak, atau langsung terapkan ke materi.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isUploadingMedia || isGeneratingPolishedDocx}
                      onClick={handleResetStaging}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer edufit-surface-subtle disabled:opacity-40 shrink-0 edufit-tactile"
                    >
                      <RefreshCw size={12.5} /> Ganti Berkas
                    </button>
                  </div>

                  {/* Daftar Penyesuaian yang Telah Dilakukan Otomatis */}
                  {reformatSummary &&
                    reformatSummary.fixesApplied.length > 0 && (
                      <div className="p-4 rounded-[20px] badge-tint-role space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <Wand2 size={14} />
                          <span>
                            Ringkasan Penyesuaian Otomatis (Siap Word &amp;
                            EduFit)
                          </span>
                        </div>
                        <ul className="space-y-1 text-xs opacity-90">
                          {reformatSummary.fixesApplied.map((fix, fIdx) => (
                            <li
                              key={fIdx}
                              className="flex items-start gap-2 leading-snug"
                            >
                              <Check
                                size={13}
                                className="shrink-0 mt-0.5"
                              />
                              <span>{fix}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {/* Verifikasi Judul Unit & Jenjang Kelas */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-8">
                      <label className="text-xs font-medium opacity-70 block mb-1.5">
                        Judul Unit Materi
                      </label>
                      <input
                        type="text"
                        value={editableUnitName}
                        onChange={(e) => setEditableUnitName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-[16px] text-xs sm:text-sm font-semibold outline-none edufit-surface-subtle"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="text-xs font-medium opacity-70 block mb-1.5">
                        Untuk Jenjang Kelas
                      </label>
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle">
                        {([10, 11, 12] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setEditableGrade(g)}
                            className={`py-2 rounded-full text-xs font-semibold cursor-pointer ${
                              editableGrade === g
                                ? "seg-btn-active"
                                : "seg-btn-idle"
                            }`}
                          >
                            Kls {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Ringkasan 6 Metrik Hasil Pemetaan */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {[
                      {
                        label: "Bab Utama",
                        value: parsedResult.stats.totalChapters,
                        icon: Layers,
                      },
                      {
                        label: "Total Bagian",
                        value: parsedResult.stats.totalBlocks,
                        icon: BookOpen,
                      },
                      {
                        label: "Gambar",
                        value: parsedResult.stats.totalImages,
                        icon: ImageIcon,
                      },
                      {
                        label: "Tabel",
                        value: parsedResult.stats.totalTables,
                        icon: TableIcon,
                      },
                      {
                        label: "Gerak / Rumus",
                        value:
                          parsedResult.stats.totalProcedures +
                          parsedResult.stats.totalFormulas,
                        icon: ClipboardCheck,
                      },
                      {
                        label: "Soal / Istilah",
                        value: `${parsedResult.stats.totalQuizzes} / ${parsedResult.stats.totalGlossaryTerms}`,
                        icon: BookMarked,
                      },
                    ].map((stat) => {
                      const IconS = stat.icon;
                      return (
                        <div
                          key={stat.label}
                          className="p-3 rounded-[18px] edufit-surface-subtle space-y-1"
                        >
                          <div className="flex items-center justify-between opacity-65">
                            <span className="text-[10.5px] font-medium truncate">
                              {stat.label}
                            </span>
                            <IconS size={12} className="shrink-0" />
                          </div>
                          <div className="text-lg font-mono font-semibold text-role-accent">
                            {stat.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Daftar Catatan Pemeriksaan (Jika Ada) */}
                  {parsedResult.warnings.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-medium opacity-70 block">
                        Catatan Pemeriksaan ({parsedResult.warnings.length})
                      </span>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto no-scrollbar">
                        {parsedResult.warnings.map((w, idx) => {
                          const tintClass =
                            w.severity === "error"
                              ? "badge-tint-rose"
                              : w.severity === "warning"
                              ? "badge-tint-amber"
                              : "badge-tint-sky";
                          return (
                            <div
                              key={idx}
                              className={`p-3 rounded-[14px] flex items-start gap-2.5 text-xs ${tintClass}`}
                            >
                              {w.severity === "info" ? (
                                <Info size={14} className="shrink-0 mt-0.5" />
                              ) : (
                                <AlertTriangle
                                  size={14}
                                  className="shrink-0 mt-0.5"
                                />
                              )}
                              <div className="min-w-0 leading-snug">
                                <strong className="mr-1.5">{w.section}:</strong>
                                <span>{w.message}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Galeri Gambar & Pemilih Sampul Unit */}
                  {parsedResult.mediaFiles.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium opacity-70">
                          Gambar Ditemukan ({parsedResult.mediaFiles.length}) —
                          Ketuk untuk memilih Sampul Unit
                        </span>
                        {selectedCoverKey && (
                          <button
                            type="button"
                            onClick={() => setSelectedCoverKey(null)}
                            className="text-xs font-medium opacity-65 hover:opacity-100 cursor-pointer"
                          >
                            Kosongkan Sampul
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-48 overflow-y-auto no-scrollbar p-0.5">
                        {parsedResult.mediaFiles.map((m, idx) => {
                          const isCover = selectedCoverKey === m.key;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() =>
                                setSelectedCoverKey(isCover ? null : m.key)
                              }
                              className={`p-2 rounded-[18px] text-left transition-all cursor-pointer flex flex-col gap-1.5 border ${
                                isCover
                                  ? "border-[var(--role-accent)] bg-[var(--role-accent)]/10 ring-1 ring-[var(--role-accent)]"
                                  : "border-hairline edufit-surface-subtle hover:opacity-90"
                              }`}
                            >
                              <div className="relative w-full h-20 rounded-xl overflow-hidden bg-black/15">
                                <img
                                  src={m.previewUrl}
                                  alt={m.suggestedCaption || m.filename}
                                  className="w-full h-full object-cover"
                                />
                                {isCover && (
                                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9.5px] font-semibold telemetry-bar-primary flex items-center gap-1">
                                    <Check size={9} /> Sampul
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold truncate">
                                  {m.suggestedCaption || `Gambar #${idx + 1}`}
                                </p>
                                <span className="text-[10px] font-mono opacity-60 block truncate">
                                  {formatFileSize(m.sizeBytes)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Garis Besar Bab Hasil Penyesuaian */}
                  <div className="space-y-2">
                    <span className="text-xs font-medium opacity-70 block">
                      Susunan Bab Hasil Penyesuaian ({parsedResult.blocks.length}{" "}
                      Bab)
                    </span>
                    <div className="p-3 rounded-[20px] edufit-surface-subtle space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
                      {parsedResult.blocks.map((blk, bIdx) => (
                        <div
                          key={blk.id}
                          className="p-2.5 rounded-[14px] edufit-card-primary !rounded-[14px] flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg telemetry-bar-primary font-mono text-[11px] font-semibold flex items-center justify-center shrink-0">
                              {blk.headingCode || bIdx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold truncate">
                                {blk.title ||
                                  blk.tableTitle ||
                                  blk.question ||
                                  getBlockTypeBadgeLabel(blk.type)}
                              </p>
                              {Array.isArray(blk.children) &&
                                blk.children.length > 0 && (
                                  <span className="text-[10.5px] opacity-60 block truncate">
                                    {blk.children.length} bagian isi di dalamnya
                                  </span>
                                )}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg text-[10.5px] font-medium badge-tint-role shrink-0">
                            {getBlockTypeBadgeLabel(blk.type)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            ) : activeTab === "guide" ? (
              /* TAB 2: PANDUAN RINGKAS & TEMPLATE */
              <div className="space-y-4">
                <div className="p-4 sm:p-5 rounded-[22px] edufit-card-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-sm sm:text-base font-semibold">
                      Contoh Kerangka Microsoft Word (.docx)
                    </h4>
                    <p className="text-xs opacity-70 leading-relaxed max-w-xl">
                      Anda tetap bebas menulis dengan gaya sendiri lalu memakai
                      fitur <strong>Unggah &amp; Rapikan</strong>, atau gunakan
                      template ini bila ingin memulai naskah dari nol.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDownloadingTemplate}
                    onClick={handleDownloadTemplateDocx}
                    className="h-11 px-5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary shrink-0 shadow-sm edufit-tactile"
                  >
                    <Download size={14} />
                    <span>
                      {isDownloadingTemplate
                        ? "Menyiapkan..."
                        : "Unduh Template Word"}
                    </span>
                  </button>
                </div>

                <div className="rounded-[20px] border border-hairline overflow-hidden">
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="edufit-surface-subtle border-b border-hairline text-[11px] font-semibold opacity-75">
                          <th className="py-3 px-4">Bagian di Word</th>
                          <th className="py-3 px-4">Format Standar</th>
                          <th className="py-3 px-4">Hasil di Aplikasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {[
                          [
                            "Judul & Jenjang",
                            "Gaya Title + Subtitle (EduFit Kelas X/XI/XII)",
                            "Judul Unit & otomatis pilih kelas",
                          ],
                          [
                            "Bab Utama (A–L)",
                            "Heading 1 (A. Identitas, B. Pengantar, I. Refleksi, dst.)",
                            "Susunan bab & refleksi otomatis",
                          ],
                          [
                            "Sub-Bab & Langkah",
                            "Heading 2 (1. Sub-Bab) & Heading 3 (Tahap 1)",
                            "Sub-bab atau panduan gerakan",
                          ],
                          [
                            "Gambar & Tabel",
                            "Gambar In Line + keterangan Gambar 1 / Tabel 1",
                            "Otomatis tersimpan & tampil rapi",
                          ],
                          [
                            "Kotak Sorotan",
                            "Gaya Quote atau awali Pemantik:, Tips:, Perhatian:",
                            "Kotak catatan berwarna otomatis",
                          ],
                          [
                            "Soal Latihan",
                            "Pilihan A–D diikuti baris Kunci: B dan Pembahasan:",
                            "Latihan soal interaktif siswa",
                          ],
                        ].map((row) => (
                          <tr key={row[0]}>
                            <td className="py-2.5 px-4 font-semibold">
                              {row[0]}
                            </td>
                            <td className="py-2.5 px-4 opacity-85">{row[1]}</td>
                            <td className="py-2.5 px-4 opacity-70">{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-role-accent">
                    <Calculator size={14} />
                    <span>
                      Penanda Fitur Interaktif (Ketik 1 Baris di Word)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      {
                        code: "[KALKULATOR: IMT]",
                        desc: "Munculkan Kalkulator IMT interaktif",
                      },
                      {
                        code: "[KALKULATOR: TKJI]",
                        desc: "Munculkan Simulasi Skor 5 Pos TKJI",
                      },
                      {
                        code: "[SIMULASI: FITT]",
                        desc: "Munculkan Simulasi Latihan FITT",
                      },
                      {
                        code: "[GRAFIK: PROGRESI]",
                        desc: "Munculkan Grafik Peningkatan Mingguan",
                      },
                      {
                        code: "[VIDEO: https://youtu.be/... | Judul]",
                        desc: "Sematkan video YouTube di materi",
                      },
                    ].map((sc) => (
                      <div
                        key={sc.code}
                        className="p-2.5 rounded-[14px] edufit-card-primary !rounded-[14px] flex flex-col gap-0.5"
                      >
                        <code className="font-mono font-semibold text-role-accent text-[11px]">
                          {sc.code}
                        </code>
                        <span className="text-[11px] opacity-70">
                          {sc.desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* TAB 3: TEMPEL TEKS MANUAL */
              <div className="space-y-3">
                <div className="p-3.5 rounded-[18px] edufit-surface-subtle text-xs opacity-80 leading-relaxed flex items-start gap-2.5">
                  <HelpCircle
                    size={15}
                    className="text-role-accent shrink-0 mt-0.5"
                  />
                  <span>
                    Gunakan cara ini bila hanya ingin menempelkan teks cepat
                    tanpa gambar. Untuk dokumen lengkap beserta gambar dan
                    tabel, gunakan tab <strong>Unggah &amp; Rapikan</strong>.
                  </span>
                </div>
                <textarea
                  rows={11}
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  placeholder="Tempel seluruh teks naskah materi dari Word atau PDF di sini..."
                  className="w-full p-4 rounded-[20px] text-xs font-mono leading-relaxed outline-none edufit-surface-subtle"
                />
              </div>
            )}
          </div>

          {/* FOOTER AKSI MODAL: DUA TOMBOL UTAMA (UNDUH WORD RAPI & LANGSUNG MASUKKAN) */}
          <div className="p-4 sm:p-5 border-t border-hairline edufit-card-secondary shrink-0">
            {activeTab === "upload" && parsedResult ? (
              <div className="space-y-3">
                {isUploadingMedia && uploadProgress.total > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono font-semibold">
                      <span className="text-role-accent">
                        Mengunggah gambar materi...
                      </span>
                      <span>
                        {uploadProgress.done}/{uploadProgress.total}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden chart-track-pill">
                      <div
                        className="h-full chart-fill-emerald transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            (uploadProgress.done /
                              Math.max(1, uploadProgress.total)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={isUploadingMedia || isGeneratingPolishedDocx}
                    onClick={handleDownloadPolishedDocx}
                    className="h-11 px-5 rounded-full text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-forest-contrast shadow-sm disabled:opacity-50 edufit-tactile"
                  >
                    {isGeneratingPolishedDocx ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Menyusun Word Rapi...</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Unduh Word Rapi (.docx)</span>
                      </>
                    )}
                  </button>

                  <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingMedia || isGeneratingPolishedDocx}
                      onClick={handleCloseSafe}
                      className="h-11 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle disabled:opacity-40 edufit-tactile"
                    >
                      Tutup
                    </button>

                    <button
                      type="button"
                      disabled={isUploadingMedia || isGeneratingPolishedDocx}
                      onClick={handleCommitImportToEditor}
                      className="h-11 px-6 rounded-full text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-role-primary shadow-md disabled:opacity-50 edufit-tactile"
                    >
                      {isUploadingMedia ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>
                            Mengunggah ({uploadProgress.done}/
                            {uploadProgress.total})...
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} />
                          <span>
                            {parsedResult.mediaFiles.length > 0
                              ? `Masukkan ke Materi (${parsedResult.mediaFiles.length} Gambar)`
                              : "Langsung Masukkan ke Materi"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : activeTab === "paste" ? (
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseSafe}
                  className="h-11 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!rawPasteText.trim() || !onApplyLegacyRawText}
                  onClick={() => {
                    if (onApplyLegacyRawText && rawPasteText.trim()) {
                      onApplyLegacyRawText(rawPasteText);
                      setRawPasteText("");
                      onClose();
                    }
                  }}
                  className="h-11 px-6 rounded-full text-xs font-semibold cursor-pointer btn-role-primary disabled:opacity-40 edufit-tactile"
                >
                  Terapkan ke Materi
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleCloseSafe}
                  className="h-11 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}