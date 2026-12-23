"use client";

import {
    ArrowDown,
    ArrowUp,
    Check,
    ChevronDown,
    ChevronUp,
    ClipboardPaste,
    Copy,
    Image as ImageIcon,
    Plus,
    Trash2,
    UploadCloud,
    X,
} from "lucide-react";
import React, { useState } from "react";
import {
    type ContentBlock,
    POINT_STYLE_OPTIONS,
    type SubPointItem,
    type SubPointStyle,
    type TableVariant,
    type TempoStep,
    UNIVERSAL_INSERT_CATALOG,
    type UniversalCatalogItem,
    ensureUnifiedCalloutBlock,
    ensureUnifiedListBlock,
    formatPointBadge,
    generateId,
    getBlockSummaryPreview,
    getBlockTypeMeta,
    getFriendlyImageName,
    parseBulkGlossaryFromText,
    parseBulkTableFromText,
    parseTextToStringPoints,
    parseTextToSubPointItems,
} from "./materiTypes";

// ============================================================================
// 1. KOMPONEN REUSABLE: UPLOADER GAMBAR HTTPS (DIPAKAI HERO & SEMUA BLOK)
// ============================================================================
export interface MateriImageUploaderProps {
  currentUrl?: string | null;
  onUrlChange: (newUrl: string) => void;
  onFileSelected: (file?: File) => void;
  onZoomImage: (url: string) => void;
  isUploading: boolean;
  placeholderLabel?: string;
}

export function MateriImageUploader({
  currentUrl,
  onUrlChange,
  onFileSelected,
  onZoomImage,
  isUploading,
  placeholderLabel = "Unggah Gambar / Infografis",
}: MateriImageUploaderProps) {
  const cleanUrl = String(currentUrl || "").trim();
  const hasImage = cleanUrl !== "";
  const isRelativeWebOnly = cleanUrl.startsWith("/");

  if (hasImage) {
    return (
      <div className="p-2.5 rounded-[18px] border border-hairline edufit-surface-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onZoomImage(cleanUrl)}
            className="w-14 h-14 rounded-xl overflow-hidden bg-[var(--role-panel-bg)] border border-hairline cursor-zoom-in shrink-0 flex items-center justify-center relative"
            title="Perbesar Gambar"
          >
            <img
              src={cleanUrl}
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
          </button>
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                isRelativeWebOnly ? "badge-tint-rose" : "badge-tint-role"
              }`}
            >
              <Check size={10} />{" "}
              {isRelativeWebOnly
                ? "Path Lokal Web (Perlu Unggah Ulang)"
                : "Terpasang HTTPS"}
            </span>
            <p className="text-xs font-medium truncate mt-0.5">
              {getFriendlyImageName(cleanUrl)}
            </p>
            <span className="text-[10.5px] opacity-60 block truncate">
              {isRelativeWebOnly
                ? "Unggah berkas gambar agar tampil di HP siswa"
                : "Tersinkron ke HP siswa · Klik gambar untuk perbesar"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <label className="h-9 px-3.5 rounded-full text-xs font-medium cursor-pointer btn-role-primary inline-flex items-center gap-1.5 edufit-tactile">
            <UploadCloud size={13} />
            <span>{isUploading ? "Mengunggah..." : "Ganti"}</span>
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
            className="w-9 h-9 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer edufit-tactile"
            title="Hapus Gambar"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-[18px] border border-dashed border-hairline edufit-surface-subtle flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-accent)] flex items-center justify-center shrink-0">
          <ImageIcon size={15} />
        </div>
        <div className="min-w-0">
          <span className="text-xs font-semibold block truncate">
            {placeholderLabel}
          </span>
          <span className="text-[10.5px] opacity-60 block truncate">
            JPG/PNG/WebP otomatis terunggah ke HTTPS untuk HP siswa
          </span>
        </div>
      </div>

      <label className="h-9 px-4 rounded-full text-xs font-medium cursor-pointer btn-role-primary inline-flex items-center gap-1.5 shrink-0 edufit-tactile">
        <UploadCloud size={13} />
        <span>{isUploading ? "Mengunggah..." : "Pilih Gambar"}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onFileSelected(e.target.files?.[0])}
        />
      </label>
    </div>
  );
}

// ============================================================================
// 2. EDITOR REKURSIF UNIVERSAL BLOCK TREE (19 TIPE BLOK)
// ============================================================================
export interface MateriBlockEditorProps {
  block: ContentBlock;
  triggerQuestion: string;
  onTriggerQuestionChange: (val: string) => void;
  activeFocusedBlockId: string | null;
  collapsedBlocks: Record<string, boolean>;
  onToggleCollapse: (nodeId: string) => void;
  previewSelectedVariant: Record<string, number>;
  setPreviewSelectedVariant: React.Dispatch<
    React.SetStateAction<Record<string, number>>
  >;
  uploadingBlockId: string | null;
  onUpdateBlock: (
    id: string,
    patch: Partial<ContentBlock>,
    customLabel?: string,
    targetSubNodeId?: string
  ) => void;
  onInsertToContainer: (
    containerId: string,
    catalogItem: UniversalCatalogItem
  ) => void;
  onInsertToPointItem: (
    listBlock: ContentBlock,
    subPointId: string,
    catalogItem: UniversalCatalogItem
  ) => void;
  onMoveChildInContainer: (
    containerId: string,
    childIdx: number,
    direction: "up" | "down"
  ) => void;
  onDuplicateChildInContainer: (containerId: string, childIdx: number) => void;
  onRemoveChildFromContainer: (containerId: string, childId: string) => void;
  onBlockFigureUpload: (blockId: string, file?: File) => void;
  onSubPointImageUpload: (
    listBlock: ContentBlock,
    spId: string,
    file?: File
  ) => void;
  onZoomImage: (url: string) => void;
  onScrollToBlock: (
    targetNodeId: string,
    fallbackBlockId?: string,
    scrollToTopEdge?: boolean,
    customIslandLabel?: string
  ) => void;
  onNotify: (
    title: string,
    message: string,
    type?: "success" | "error" | "info"
  ) => void;
}

export default function MateriBlockEditor(props: MateriBlockEditorProps) {
  const {
    block,
    triggerQuestion,
    onTriggerQuestionChange,
    activeFocusedBlockId,
    collapsedBlocks,
    onToggleCollapse,
    previewSelectedVariant,
    setPreviewSelectedVariant,
    uploadingBlockId,
    onUpdateBlock,
    onInsertToContainer,
    onInsertToPointItem,
    onMoveChildInContainer,
    onDuplicateChildInContainer,
    onRemoveChildFromContainer,
    onBlockFigureUpload,
    onSubPointImageUpload,
    onZoomImage,
    onScrollToBlock,
    onNotify,
  } = props;

  // State UI lokal per blok (picker sisipan & kotak tempel massal)
  const [openPickerKey, setOpenPickerKey] = useState<string | null>(null);
  const [openBulkKey, setOpenBulkKey] = useState<string | null>(null);
  const [bulkBuffer, setBulkBuffer] = useState<Record<string, string>>({});

  const renderPointStyleSelector = (
    currentStyle: SubPointStyle | undefined,
    onSelectStyle: (style: SubPointStyle) => void
  ) => {
    const activeStyle = currentStyle || "alpha_lower";
    return (
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-full edufit-surface-subtle">
        <span className="text-[10px] font-medium opacity-65 px-2">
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
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold edufit-tabular cursor-pointer ${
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
    const isOpen = openBulkKey === helperKey;
    const bufferVal = bulkBuffer[helperKey] || "";

    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenBulkKey(isOpen ? null : helperKey);
          }}
          className={`px-3 py-1.5 rounded-full text-[10.5px] font-medium flex items-center gap-1.5 cursor-pointer edufit-tactile ${
            isOpen ? "btn-role-primary" : "badge-tint-role"
          }`}
        >
          <ClipboardPaste size={12} />
          <span>{isOpen ? `Tutup ${buttonText}` : buttonText}</span>
        </button>

        {isOpen && (
          <div className="p-3.5 rounded-[18px] border border-hairline edufit-card-secondary space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-role-accent">
                {helperTitle}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!bufferVal.trim()) {
                    onNotify(
                      "Kotak Teks Kosong",
                      "Tempelkan teks terlebih dahulu sebelum menerapkan.",
                      "error"
                    );
                    return;
                  }
                  onApplyBulkText(bufferVal);
                  setBulkBuffer((prev) => ({ ...prev, [helperKey]: "" }));
                  setOpenBulkKey(null);
                }}
                className="px-3.5 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
              >
                Terapkan Sekarang
              </button>
            </div>
            <textarea
              rows={3}
              value={bufferVal}
              onChange={(e) =>
                setBulkBuffer((prev) => ({
                  ...prev,
                  [helperKey]: e.target.value,
                }))
              }
              placeholder={placeholderText}
              className="w-full p-3 rounded-[14px] text-xs leading-relaxed outline-none edufit-card-primary !rounded-[14px]"
            />
          </div>
        )}
      </div>
    );
  };

  const renderUniversalInsertPicker = (
    pickerId: string,
    buttonLabel: string,
    onSelect: (item: UniversalCatalogItem) => void
  ) => {
    const isOpen = openPickerKey === pickerId;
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
                  setOpenPickerKey(null);
                  onSelect(item);
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium flex items-center gap-1.5 cursor-pointer edufit-tactile ${item.badgeClass}`}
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
              setOpenPickerKey(isOpen ? null : pickerId);
            }}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
              isOpen ? "btn-role-primary" : "edufit-card-primary !rounded-full"
            }`}
          >
            <Plus size={12} />
            <span>{isOpen ? "Tutup Pilihan" : buttonLabel}</span>
          </button>
        </div>

        {isOpen && (
          <div className="p-3 rounded-[18px] border border-hairline edufit-card-secondary grid grid-cols-2 sm:grid-cols-4 gap-2">
            {UNIVERSAL_INSERT_CATALOG.map((item) => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenPickerKey(null);
                    onSelect(item);
                  }}
                  className="p-2.5 rounded-[14px] text-left flex items-center gap-2 text-[11px] font-medium cursor-pointer edufit-card-primary !rounded-[14px] hover:opacity-85"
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
          <label className="text-[11px] font-medium opacity-65 block mb-1">
            {codeLabel}
          </label>
          <input
            type="text"
            value={currentCode}
            onFocus={() =>
              onScrollToBlock(
                block.id,
                block.id,
                false,
                getBlockSummaryPreview(block)
              )
            }
            onChange={(e) => {
              const val = e.target.value;
              if (block.type === "procedure") {
                onUpdateBlock(
                  block.id,
                  { headingCode: val, procCode: val },
                  val || "Prosedur"
                );
              } else {
                onUpdateBlock(
                  block.id,
                  { headingCode: val },
                  val || getBlockTypeMeta(block.type).zoneLabel
                );
              }
            }}
            placeholder={codePlaceholder}
            className="w-full px-3 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular text-center outline-none edufit-surface-subtle"
          />
        </div>
        <div className="sm:col-span-9">
          <label className="text-[11px] font-medium opacity-65 block mb-1">
            {titleLabel}
          </label>
          <input
            type="text"
            value={currentTitle}
            onFocus={() =>
              onScrollToBlock(
                block.id,
                block.id,
                false,
                getBlockSummaryPreview(block)
              )
            }
            onChange={(e) => {
              const val = e.target.value;
              if (useTableTitleField) {
                onUpdateBlock(
                  block.id,
                  { tableTitle: val, title: val },
                  val || "Tabel Data"
                );
              } else if (block.type === "tempo_simulator") {
                onUpdateBlock(
                  block.id,
                  { simulatorTitle: val, title: val },
                  val || "Grafik"
                );
              } else {
                onUpdateBlock(
                  block.id,
                  { title: val },
                  val || getBlockTypeMeta(block.type).zoneLabel
                );
              }
            }}
            placeholder={titlePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm font-medium outline-none edufit-surface-subtle"
          />
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onScrollToBlock(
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
            "Kode Huruf",
            "A",
            "Judul Identitas",
            "Identitas dan Tujuan Pembelajaran"
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-[18px] space-y-1.5 edufit-surface-subtle">
              <input
                type="text"
                value={block.cpMainLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-cpmain`,
                    block.id,
                    false,
                    "CP Utama"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { cpMainLabel: e.target.value },
                    "CP Utama",
                    `${block.id}-subnode-cpmain`
                  )
                }
                placeholder="Judul Label 1..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
              />
              <input
                type="text"
                value={block.cpMain ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-cpmain`,
                    block.id,
                    false,
                    "CP Utama"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { cpMain: e.target.value },
                    "CP Utama",
                    `${block.id}-subnode-cpmain`
                  )
                }
                placeholder="Isi Elemen CP Utama..."
                className="w-full px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-card-primary !rounded-[12px]"
              />
            </div>

            <div className="p-3 rounded-[18px] space-y-1.5 edufit-surface-subtle">
              <input
                type="text"
                value={block.cpSupportLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-cpsupport`,
                    block.id,
                    false,
                    "CP Pendukung"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { cpSupportLabel: e.target.value },
                    "CP Pendukung",
                    `${block.id}-subnode-cpsupport`
                  )
                }
                placeholder="Judul Label 2..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-[#c76d45] dark:text-[#df865e] outline-none"
              />
              <input
                type="text"
                value={block.cpSupport ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-cpsupport`,
                    block.id,
                    false,
                    "CP Pendukung"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { cpSupport: e.target.value },
                    "CP Pendukung",
                    `${block.id}-subnode-cpsupport`
                  )
                }
                placeholder="Isi Elemen Pendukung..."
                className="w-full px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-card-primary !rounded-[12px]"
              />
            </div>
          </div>

          <div className="p-3 rounded-[18px] space-y-1.5 edufit-surface-subtle">
            <input
              type="text"
              value={block.learningFocusLabel ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-focus`,
                  block.id,
                  false,
                  "Fokus Pembelajaran"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { learningFocusLabel: e.target.value },
                  "Fokus Pembelajaran",
                  `${block.id}-subnode-focus`
                )
              }
              placeholder="Judul Fokus Pembelajaran..."
              className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
            />
            <textarea
              rows={2}
              value={block.learningFocus ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-focus`,
                  block.id,
                  false,
                  "Fokus Pembelajaran"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { learningFocus: e.target.value },
                  "Fokus Pembelajaran",
                  `${block.id}-subnode-focus`
                )
              }
              placeholder="Isi fokus pembelajaran unit ini..."
              className="w-full p-2.5 rounded-[12px] text-xs outline-none edufit-card-primary !rounded-[12px]"
            />
          </div>

          <div className="p-3.5 rounded-[18px] space-y-2.5 edufit-surface-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={block.objectivesHeader ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-objheader`,
                    block.id,
                    false,
                    "Tujuan Pembelajaran"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { objectivesHeader: e.target.value },
                    "Tujuan Pembelajaran",
                    `${block.id}-subnode-objheader`
                  )
                }
                placeholder="Kalimat Pengantar Tujuan Pembelajaran..."
                className="flex-1 bg-transparent text-[11px] font-semibold text-role-accent outline-none min-w-[180px]"
              />
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.objectivesList || []).length;
                  onUpdateBlock(
                    block.id,
                    {
                      objectivesList: [...(block.objectivesList || []), ""],
                    },
                    `Tujuan #${nextIdx + 1}`,
                    `${block.id}-subnode-obj-${nextIdx}`
                  );
                }}
                className="px-3 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary shrink-0"
              >
                + Tambah Tujuan
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {renderPointStyleSelector(block.objectivesStyle, (st) =>
                onUpdateBlock(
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
                    onUpdateBlock(
                      block.id,
                      { objectivesList: pts },
                      "Tujuan Pembelajaran",
                      `${block.id}-subnode-obj-0`
                    );
                    onNotify(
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
                    <span className="w-7 h-7 rounded-full text-xs font-semibold edufit-tabular flex items-center justify-center shrink-0 telemetry-bar-primary">
                      {badgeTxt}
                    </span>
                  )}
                  <input
                    type="text"
                    value={obj}
                    onFocus={() =>
                      onScrollToBlock(
                        `${block.id}-subnode-obj-${oIdx}`,
                        block.id,
                        false,
                        `Tujuan ${badgeTxt || oIdx + 1}`
                      )
                    }
                    onChange={(e) => {
                      const next = [...(block.objectivesList || [])];
                      next[oIdx] = e.target.value;
                      onUpdateBlock(
                        block.id,
                        { objectivesList: next },
                        `Tujuan ${badgeTxt || oIdx + 1}`,
                        `${block.id}-subnode-obj-${oIdx}`
                      );
                    }}
                    placeholder={`Butir Tujuan Pembelajaran #${oIdx + 1}...`}
                    className="flex-1 min-w-0 px-3 py-2 rounded-[12px] text-xs outline-none edufit-card-primary !rounded-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBlock(block.id, {
                        objectivesList: (block.objectivesList || []).filter(
                          (_, i) => i !== oIdx
                        ),
                      })
                    }
                    className="w-8 h-8 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                  >
                    <Trash2 size={12.5} />
                  </button>
                </div>
              );
            })}

            <input
              type="text"
              value={block.operationalNote ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-note`,
                  block.id,
                  false,
                  "Catatan Kurikulum"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { operationalNote: e.target.value },
                  "Catatan Kurikulum",
                  `${block.id}-subnode-note`
                )
              }
              placeholder="Catatan kaki tambahan (Opsional)..."
              className="w-full px-3 py-2 rounded-[12px] text-[11px] italic outline-none edufit-card-primary !rounded-[12px]"
            />
          </div>
        </div>
      )}

      {/* 2. BAB UTAMA (`section_container`) & SUB-BAB (`topic_section`) */}
      {(block.type === "section_container" ||
        block.type === "topic_section") && (
        <div className="space-y-4">
          {renderUnifiedBlockHeaderInputs(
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
                onScrollToBlock(
                  `${block.id}-subnode-summary`,
                  block.id,
                  false,
                  "Ringkasan Bab"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { sectionSummary: e.target.value },
                  "Ringkasan Bab",
                  `${block.id}-subnode-summary`
                )
              }
              placeholder="Ringkasan singkat bab (Opsional)..."
              className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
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
                    onScrollToBlock(
                      child.id,
                      block.id,
                      false,
                      getBlockSummaryPreview(child)
                    );
                  }}
                  className={`p-3.5 sm:p-4 rounded-[20px] edufit-card-secondary space-y-3 ${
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
                        onToggleCollapse(child.id);
                        onScrollToBlock(
                          child.id,
                          block.id,
                          false,
                          getBlockSummaryPreview(child)
                        );
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] edufit-tabular font-semibold telemetry-bar-primary shrink-0">
                        {child.headingCode && child.headingCode.trim() !== ""
                          ? child.headingCode
                          : `${cIdx + 1}`}
                      </span>
                      <span className="text-xs font-medium truncate">
                        {getBlockSummaryPreview(child)} ·{" "}
                        <span className="opacity-60">{childMeta.badge}</span>
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveChildInContainer(block.id, cIdx, "up");
                        }}
                        disabled={cIdx === 0}
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center edufit-card-primary !rounded-full disabled:opacity-30 cursor-pointer"
                        title="Geser Naik"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveChildInContainer(block.id, cIdx, "down");
                        }}
                        disabled={cIdx === (block.children || []).length - 1}
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center edufit-card-primary !rounded-full disabled:opacity-30 cursor-pointer"
                        title="Geser Turun"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateChildInContainer(block.id, cIdx);
                        }}
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center edufit-card-primary !rounded-full cursor-pointer"
                        title="Duplikat Bagian"
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveChildFromContainer(block.id, child.id);
                        }}
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer"
                        title="Hapus Bagian"
                      >
                        <Trash2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCollapse(child.id);
                        }}
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center edufit-card-primary !rounded-full cursor-pointer"
                      >
                        {isChildCollapsed ? (
                          <ChevronDown size={13} />
                        ) : (
                          <ChevronUp size={13} />
                        )}
                      </button>
                    </div>
                  </div>

                  {!isChildCollapsed && (
                    <MateriBlockEditor {...props} block={child} />
                  )}
                </div>
              );
            })}

            <div className="p-3.5 rounded-[18px] border border-dashed border-hairline edufit-card-primary !rounded-[18px]">
              <span className="text-[11px] font-semibold text-role-accent block mb-1.5">
                + Tambahkan Isi ke Dalam{" "}
                {block.type === "section_container" ? "Bab" : "Sub-Bab"}{" "}
                {block.headingCode || ""}:
              </span>
              {renderUniversalInsertPicker(
                `cont_${block.id}`,
                "Semua Komponen",
                (item) => onInsertToContainer(block.id, item)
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
              onScrollToBlock(
                `${block.id}-subnode-title`,
                block.id,
                false,
                block.title || "Subjudul Paragraf"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { title: e.target.value },
                e.target.value || "Subjudul Paragraf",
                `${block.id}-subnode-title`
              )
            }
            placeholder="Subjudul Paragraf (Opsional)..."
            className="w-full px-3.5 py-2.5 rounded-[14px] text-xs font-medium outline-none edufit-surface-subtle"
          />
          <textarea
            rows={4}
            value={block.value ?? ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-body`,
                block.id,
                false,
                "Isi Paragraf"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { value: e.target.value },
                "Isi Paragraf",
                `${block.id}-subnode-body`
              )
            }
            placeholder="Ketik isi paragraf bacaan di sini (pisahkan antar-paragraf dengan Enter)..."
            className="w-full p-3.5 rounded-[14px] text-xs sm:text-sm leading-relaxed outline-none edufit-surface-subtle"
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
                "Kode Bagian",
                "K / 1",
                "Judul Daftar Poin / Rangkuman",
                "Contoh: Rangkuman / Tujuan Analisis"
              )}

              <input
                type="text"
                value={normList.introText ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-intro`,
                    block.id,
                    false,
                    "Pengantar Poin"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { introText: e.target.value },
                    "Pengantar Poin",
                    `${block.id}-subnode-intro`
                  )
                }
                placeholder="Kalimat pengantar di atas daftar poin (Opsional)..."
                className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                {renderPointStyleSelector(normList.subPointStyle, (newStyle) => {
                  const updatedSps = sps.map((spItem, spI) => ({
                    ...spItem,
                    code: formatPointBadge(newStyle, spI),
                  }));
                  onUpdateBlock(block.id, {
                    listStyle: newStyle,
                    subPointStyle: newStyle,
                    subPoints: updatedSps,
                  });
                })}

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
                        onUpdateBlock(
                          block.id,
                          { subPoints: parsedItems },
                          "Daftar Poin",
                          parsedItems[0].id
                        );
                        onNotify(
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
                      onUpdateBlock(
                        block.id,
                        { subPoints: [...sps, nextSp] },
                        `Poin ${nextSp.code}`,
                        nextSp.id
                      );
                    }}
                    className="px-3.5 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                        onScrollToBlock(
                          sp.id,
                          block.id,
                          false,
                          `Poin ${sp.code || spIdx + 1}`
                        );
                      }}
                      className="p-3 rounded-[18px] edufit-surface-subtle space-y-2"
                    >
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <input
                          type="text"
                          value={sp.code ?? ""}
                          onFocus={() =>
                            onScrollToBlock(
                              sp.id,
                              block.id,
                              false,
                              `Poin ${sp.code || spIdx + 1}`
                            )
                          }
                          onChange={(e) => {
                            const nextSps = [...sps];
                            nextSps[spIdx] = { ...sp, code: e.target.value };
                            onUpdateBlock(
                              block.id,
                              { subPoints: nextSps },
                              `Poin ${e.target.value}`,
                              sp.id
                            );
                          }}
                          placeholder="No"
                          className="w-11 p-1.5 rounded-[10px] text-xs edufit-tabular font-semibold text-center outline-none edufit-card-primary !rounded-[10px]"
                        />
                        <input
                          type="text"
                          value={sp.title ?? ""}
                          onFocus={() =>
                            onScrollToBlock(
                              sp.id,
                              block.id,
                              false,
                              sp.title || `Poin ${sp.code || spIdx + 1}`
                            )
                          }
                          onChange={(e) => {
                            const nextSps = [...sps];
                            nextSps[spIdx] = { ...sp, title: e.target.value };
                            onUpdateBlock(
                              block.id,
                              { subPoints: nextSps },
                              e.target.value || `Poin ${sp.code}`,
                              sp.id
                            );
                          }}
                          placeholder="Subjudul (Opsional)..."
                          className="w-32 sm:w-36 px-2.5 py-1.5 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                        />
                        <input
                          type="text"
                          value={sp.text ?? ""}
                          onFocus={() =>
                            onScrollToBlock(
                              sp.id,
                              block.id,
                              false,
                              `Poin ${sp.code || spIdx + 1}`
                            )
                          }
                          onChange={(e) => {
                            const nextSps = [...sps];
                            nextSps[spIdx] = { ...sp, text: e.target.value };
                            onUpdateBlock(
                              block.id,
                              { subPoints: nextSps },
                              `Poin ${sp.code || spIdx + 1}`,
                              sp.id
                            );
                          }}
                          placeholder={`Isi butir poin #${spIdx + 1}...`}
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCollapse(sp.id);
                            onScrollToBlock(
                              sp.id,
                              block.id,
                              false,
                              `Rincian Poin ${sp.code || spIdx + 1}`
                            );
                          }}
                          className={`px-3 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer shrink-0 ${
                            isSpDetailOpen
                              ? "btn-role-primary"
                              : "edufit-card-primary !rounded-full"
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
                            onUpdateBlock(block.id, { subPoints: nextSps });
                          }}
                          className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                        >
                          <Trash2 size={12.5} />
                        </button>
                      </div>

                      {isSpDetailOpen && (
                        <div className="p-3 rounded-[16px] edufit-card-primary !rounded-[16px] space-y-2.5 border border-hairline">
                          <input
                            type="text"
                            value={sp.extraParagraph ?? ""}
                            onFocus={() =>
                              onScrollToBlock(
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
                              onUpdateBlock(
                                block.id,
                                { subPoints: nextSps },
                                `Keterangan Poin ${sp.code || ""}`,
                                `${sp.id}-subnode-extra`
                              );
                            }}
                            placeholder="Kalimat keterangan tambahan di bawah poin ini (opsional)..."
                            className="w-full px-3 py-2 rounded-[10px] text-xs outline-none edufit-surface-subtle"
                          />

                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[10.5px] font-medium opacity-70">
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
                                    onUpdateBlock(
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
                                    const currentNested = sp.nestedPoints || [];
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
                                    onUpdateBlock(
                                      block.id,
                                      { subPoints: nextSps },
                                      "Sub-Poin Baru",
                                      newNpId
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-full text-[10px] font-medium btn-role-primary cursor-pointer"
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
                                    onScrollToBlock(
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
                                    onUpdateBlock(
                                      block.id,
                                      { subPoints: nextSps },
                                      `Sub-Poin ${e.target.value}`,
                                      np.id
                                    );
                                  }}
                                  className="w-10 p-1.5 rounded-[10px] text-[11px] edufit-tabular font-semibold text-center outline-none edufit-surface-subtle"
                                />
                                <input
                                  type="text"
                                  value={np.title ?? ""}
                                  onFocus={() =>
                                    onScrollToBlock(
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
                                    onUpdateBlock(
                                      block.id,
                                      { subPoints: nextSps },
                                      e.target.value || "Sub-Poin",
                                      np.id
                                    );
                                  }}
                                  placeholder="Subjudul..."
                                  className="w-28 px-2 py-1.5 rounded-[10px] text-[11px] font-medium outline-none edufit-surface-subtle"
                                />
                                <input
                                  type="text"
                                  value={np.text ?? ""}
                                  onFocus={() =>
                                    onScrollToBlock(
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
                                    onUpdateBlock(
                                      block.id,
                                      { subPoints: nextSps },
                                      `Sub-Poin ${np.code || npIdx + 1}`,
                                      np.id
                                    );
                                  }}
                                  placeholder="Isi sub-poin..."
                                  className="flex-1 min-w-0 px-2 py-1.5 rounded-[10px] text-[11px] outline-none edufit-surface-subtle"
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
                                    onUpdateBlock(
                                      block.id,
                                      { subPoints: nextSps },
                                      "Sub-Poin",
                                      sp.id
                                    );
                                  }}
                                  className="w-7 h-7 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                                >
                                  <Trash2 size={11.5} />
                                </button>
                              </div>
                            ))}
                          </div>

                          <MateriImageUploader
                            currentUrl={sp.imageUrl}
                            onUrlChange={(newUrl) => {
                              const nextSps = [...sps];
                              nextSps[spIdx] = { ...sp, imageUrl: newUrl };
                              onUpdateBlock(
                                block.id,
                                { subPoints: nextSps },
                                "Gambar Poin",
                                `${sp.id}-subnode-img`
                              );
                            }}
                            onFileSelected={(file) =>
                              onSubPointImageUpload(block, sp.id, file)
                            }
                            onZoomImage={onZoomImage}
                            isUploading={
                              uploadingBlockId === `${block.id}_${sp.id}`
                            }
                            placeholderLabel={`Gambar Khusus Poin ${
                              sp.code || ""
                            }`}
                          />

                          {Array.isArray(sp.attachedBlocks) &&
                            sp.attachedBlocks.length > 0 && (
                              <div className="space-y-2 pt-2 border-t border-hairline">
                                {sp.attachedBlocks.map((attBlk, attIdx) => (
                                  <div
                                    key={attBlk.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onScrollToBlock(
                                        attBlk.id,
                                        sp.id,
                                        false,
                                        getBlockSummaryPreview(attBlk)
                                      );
                                    }}
                                    className="p-3 rounded-[14px] edufit-surface-subtle space-y-2"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10.5px] font-semibold text-role-accent">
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
                                          onUpdateBlock(block.id, {
                                            subPoints: nextSps,
                                          });
                                        }}
                                        className="w-7 h-7 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer"
                                      >
                                        <Trash2 size={11.5} />
                                      </button>
                                    </div>
                                    <MateriBlockEditor
                                      {...props}
                                      block={attBlk}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}

                          <div className="pt-1">
                            <span className="text-[10px] font-medium opacity-65 block mb-1">
                              + Sisipkan Tabel / Rumus / Catatan di Bawah Poin{" "}
                              {sp.code || ""}:
                            </span>
                            {renderUniversalInsertPicker(
                              `sp_att_${sp.id}`,
                              "Semua Komponen",
                              (item) => onInsertToPointItem(block, sp.id, item)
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
                  onScrollToBlock(
                    `${block.id}-subnode-footer`,
                    block.id,
                    false,
                    "Inti Pembelajaran"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { listFooterNote: e.target.value },
                    "Inti Pembelajaran",
                    `${block.id}-subnode-footer`
                  )
                }
                placeholder="Kalimat penutup / Inti Pembelajaran di bawah daftar poin (Opsional)..."
                className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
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
                      onUpdateBlock(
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
                    className={`py-2 px-3 rounded-full text-[11px] font-medium cursor-pointer ${
                      (normCall.highlightType || "pemantik") === ht.k
                        ? "seg-btn-active font-semibold"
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
                  onScrollToBlock(
                    `${block.id}-subnode-label`,
                    block.id,
                    false,
                    normCall.highlightCustomLabel || "Judul Kotak"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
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
                className="w-full px-3.5 py-2.5 rounded-[14px] text-xs font-medium outline-none edufit-surface-subtle"
              />

              <textarea
                rows={2}
                value={normCall.value ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-body`,
                    block.id,
                    false,
                    "Isi Kotak Catatan"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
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
                className="w-full p-3 rounded-[14px] text-xs leading-relaxed outline-none edufit-surface-subtle"
              />

              <div className="p-3 rounded-[18px] edufit-surface-subtle space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium opacity-70">
                    Daftar Poin di Dalam Kotak ({pts.length}):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {renderPointStyleSelector(
                      normCall.highlightPointStyle || "bullet",
                      (st) =>
                        onUpdateBlock(block.id, { highlightPointStyle: st })
                    )}
                    {renderBulkConverterBox(
                      `call_bulk_${block.id}`,
                      "Tempel Poin",
                      "Tempel Poin Pemantik / Catatan dari Word/PDF:",
                      "• Mengapa hasil tes kebugaran perlu dianalisis?\n• Apakah dua siswa dengan skor sama harus latihan sama?",
                      (raw) => {
                        const parsed = parseTextToStringPoints(raw);
                        if (parsed.length > 0) {
                          onUpdateBlock(
                            block.id,
                            { highlightPoints: parsed },
                            "Poin Kotak",
                            `${block.id}-subnode-pt-0`
                          );
                          onNotify(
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
                        onUpdateBlock(
                          block.id,
                          { highlightPoints: [...pts, ""] },
                          `Poin Kotak #${pts.length + 1}`,
                          `${block.id}-subnode-pt-${pts.length}`
                        )
                      }
                      className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
                    >
                      + Poin
                    </button>
                  </div>
                </div>

                {pts.map((ptItem, pIdx) => (
                  <div key={pIdx} className="flex items-center gap-2">
                    <span className="w-6 text-center edufit-tabular text-xs font-semibold opacity-65">
                      {formatPointBadge(
                        normCall.highlightPointStyle || "bullet",
                        pIdx
                      )}
                    </span>
                    <input
                      type="text"
                      value={ptItem}
                      onFocus={() =>
                        onScrollToBlock(
                          `${block.id}-subnode-pt-${pIdx}`,
                          block.id,
                          false,
                          `Poin Kotak #${pIdx + 1}`
                        )
                      }
                      onChange={(e) => {
                        const next = [...pts];
                        next[pIdx] = e.target.value;
                        onUpdateBlock(
                          block.id,
                          { highlightPoints: next },
                          `Poin Kotak #${pIdx + 1}`,
                          `${block.id}-subnode-pt-${pIdx}`
                        );
                      }}
                      placeholder={`Isi poin #${pIdx + 1}...`}
                      className="flex-1 min-w-0 px-3 py-2 rounded-[12px] text-xs outline-none edufit-card-primary !rounded-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBlock(block.id, {
                          highlightPoints: pts.filter((_, i) => i !== pIdx),
                        })
                      }
                      className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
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
                  onScrollToBlock(
                    `${block.id}-subnode-footer`,
                    block.id,
                    false,
                    "Kalimat Lanjutan"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { highlightFooterText: e.target.value },
                    "Kalimat Lanjutan",
                    `${block.id}-subnode-footer`
                  )
                }
                placeholder="Kalimat pengantar lanjutan di bawah kotak (Opsional)..."
                className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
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
              onScrollToBlock(
                `${block.id}-subnode-title`,
                block.id,
                false,
                block.title || "Judul Gambar"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { title: e.target.value },
                e.target.value || "Judul Gambar",
                `${block.id}-subnode-title`
              )
            }
            placeholder="Judul Gambar (Opsional)..."
            className="w-full px-3.5 py-2.5 rounded-[14px] text-xs font-medium outline-none edufit-surface-subtle"
          />

          <MateriImageUploader
            currentUrl={block.imageUrl}
            onUrlChange={(newUrl) =>
              onUpdateBlock(block.id, { imageUrl: newUrl })
            }
            onFileSelected={(file) => onBlockFigureUpload(block.id, file)}
            onZoomImage={onZoomImage}
            isUploading={uploadingBlockId === block.id}
            placeholderLabel="Unggah Gambar / Poster Infografis"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={block.caption ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-caption`,
                  block.id,
                  false,
                  "Keterangan Gambar"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { caption: e.target.value },
                  "Keterangan Gambar",
                  `${block.id}-subnode-caption`
                )
              }
              placeholder="Keterangan gambar (opsional)..."
              className="px-3 py-2 rounded-[12px] text-xs outline-none edufit-surface-subtle"
            />
            <input
              type="text"
              value={block.imageSource ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-caption`,
                  block.id,
                  false,
                  "Sumber Gambar"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { imageSource: e.target.value },
                  "Sumber Gambar",
                  `${block.id}-subnode-caption`
                )
              }
              placeholder="Sumber gambar (opsional)..."
              className="px-3 py-2 rounded-[12px] text-xs outline-none edufit-surface-subtle"
            />
          </div>
          <textarea
            rows={2}
            value={block.conclusionText ?? ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-conclusion`,
                block.id,
                false,
                "Penjelasan Gambar"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { conclusionText: e.target.value },
                "Penjelasan Gambar",
                `${block.id}-subnode-conclusion`
              )
            }
            placeholder="Paragraf penjelasan setelah gambar (opsional)..."
            className="w-full p-3 rounded-[14px] text-xs outline-none edufit-surface-subtle"
          />
        </div>
      )}

      {/* 7. VIDEO PEMBELAJARAN YOUTUBE (`video`) */}
      {block.type === "video" && (
        <div className="space-y-2.5">
          {renderUnifiedBlockHeaderInputs(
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
                onScrollToBlock(block.id, block.id, false, "Video")
              }
              onChange={(e) =>
                onUpdateBlock(block.id, { videoUrl: e.target.value }, "Video")
              }
              placeholder="https://www.youtube.com/watch?v=..."
              className="px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
            />
            <input
              type="text"
              value={block.value ?? ""}
              onFocus={() =>
                onScrollToBlock(block.id, block.id, false, "Video")
              }
              onChange={(e) =>
                onUpdateBlock(block.id, { value: e.target.value }, "Video")
              }
              placeholder="Keterangan singkat video (opsional)..."
              className="px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
            />
          </div>
        </div>
      )}

      {/* 8. TABEL DATA & NORMA (`table`) */}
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
                "Kode / Nomor",
                "2 / E",
                "Judul Tabel",
                "Contoh: Norma Penilaian TKJI Usia 16–19 Tahun",
                true
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {variants.map((v, vIdx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setPreviewSelectedVariant((prev) => ({
                          ...prev,
                          [block.id]: vIdx,
                        }))
                      }
                      className={`px-3 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer ${
                        activeVarIdx === vIdx
                          ? "seg-btn-active font-semibold"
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
                        rows: [Array(currentVar?.headers.length || 2).fill("")],
                        summaryText: "",
                        summaryBadge: "",
                      };
                      const nextVars = [...variants, newVar];
                      onUpdateBlock(block.id, {
                        hasCategoryFilter: true,
                        tableVariants: nextVars,
                      });
                      setPreviewSelectedVariant((prev) => ({
                        ...prev,
                        [block.id]: nextVars.length - 1,
                      }));
                    }}
                    className="px-3 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer badge-tint-role"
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
                      onNotify(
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
                    onUpdateBlock(
                      block.id,
                      { tableVariants: nextVars },
                      "Tabel Data",
                      `${block.id}-subnode-row-0`
                    );
                    onNotify(
                      "Tabel Berhasil Dibuat",
                      `${parsed.rows.length} baris dan ${parsed.headers.length} kolom siap digunakan.`,
                      "success"
                    );
                  }
                )}
              </div>

              {currentVar && (
                <div className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-2.5 overflow-x-auto no-scrollbar">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10.5px] font-medium opacity-65">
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
                          onUpdateBlock(block.id, { tableVariants: nextVars });
                        }}
                        className="w-28 px-2.5 py-1 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                        placeholder="Putra / Tabel 1"
                      />
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextVars = variants.filter(
                              (_, i) => i !== activeVarIdx
                            );
                            onUpdateBlock(block.id, {
                              hasCategoryFilter: nextVars.length > 1,
                              tableVariants: nextVars,
                            });
                            setPreviewSelectedVariant((prev) => ({
                              ...prev,
                              [block.id]: 0,
                            }));
                          }}
                          className="w-7 h-7 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer"
                          title="Hapus Tab Varian Ini"
                        >
                          <Trash2 size={11.5} />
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
                          onUpdateBlock(
                            block.id,
                            { tableVariants: nextVars },
                            `Baris Tabel #${nextRowIdx + 1}`,
                            `${block.id}-subnode-row-${nextRowIdx}`
                          );
                        }}
                        className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                          onUpdateBlock(
                            block.id,
                            { tableVariants: nextVars },
                            "Kolom Tabel",
                            `${block.id}-subnode-headers`
                          );
                        }}
                        className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer edufit-card-primary !rounded-full"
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
                                  onScrollToBlock(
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
                                  onUpdateBlock(
                                    block.id,
                                    { tableVariants: nextVars },
                                    `Kolom ${e.target.value}`,
                                    `${block.id}-subnode-headers`
                                  );
                                }}
                                className="w-full px-2 py-1.5 rounded-[10px] font-medium bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] outline-none"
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
                                    onUpdateBlock(block.id, {
                                      tableVariants: nextVars,
                                    });
                                  }}
                                  className="p-1 text-rose-accent cursor-pointer"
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
                                  onScrollToBlock(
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
                                  onUpdateBlock(
                                    block.id,
                                    { tableVariants: nextVars },
                                    `Baris Tabel #${rIdx + 1}`,
                                    `${block.id}-subnode-row-${rIdx}`
                                  );
                                }}
                                className="w-full px-2 py-1.5 rounded-[10px] outline-none edufit-card-primary !rounded-[10px]"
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
                                onUpdateBlock(block.id, {
                                  tableVariants: nextVars,
                                });
                              }}
                              className="p-1 text-rose-accent cursor-pointer"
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
                        onScrollToBlock(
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
                        onUpdateBlock(
                          block.id,
                          { tableVariants: nextVars },
                          "Catatan Tabel",
                          `${block.id}-subnode-summary`
                        );
                      }}
                      placeholder="Catatan bawah tabel..."
                      className="px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                    />
                    <input
                      type="text"
                      value={currentVar.summaryBadge ?? ""}
                      onFocus={() =>
                        onScrollToBlock(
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
                        onUpdateBlock(
                          block.id,
                          { tableVariants: nextVars },
                          "Label Tabel",
                          `${block.id}-subnode-summary`
                        );
                      }}
                      placeholder="Label kanan bawah..."
                      className="px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                    />
                    <input
                      type="text"
                      value={block.tableSource ?? ""}
                      onFocus={() =>
                        onScrollToBlock(
                          `${block.id}-subnode-source`,
                          block.id,
                          false,
                          "Sumber Tabel"
                        )
                      }
                      onChange={(e) =>
                        onUpdateBlock(
                          block.id,
                          { tableSource: e.target.value },
                          "Sumber Tabel",
                          `${block.id}-subnode-source`
                        )
                      }
                      placeholder="Sumber tabel..."
                      className="px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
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
            "Kode / Nomor",
            "4 / F",
            "Judul Rumus / Kalkulator",
            "Contoh: Menghitung Skor Total TKJI / Rumus IMT"
          )}

          <div className="flex flex-wrap gap-1 p-1 rounded-full edufit-surface-subtle">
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
                  onUpdateBlock(
                    block.id,
                    { formulaMode: fm.k },
                    fm.l,
                    `${block.id}-subnode-expr`
                  )
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  (block.formulaMode || "fraction") === fm.k
                    ? "seg-btn-active font-semibold"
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
                onScrollToBlock(
                  `${block.id}-subnode-expr`,
                  block.id,
                  false,
                  "Rumus 1 Baris"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { formulaLinearExpr: e.target.value },
                  "Rumus 1 Baris",
                  `${block.id}-subnode-expr`
                )
              }
              placeholder="Contoh: Skor Total TKJI = N1 + N2 + N3 + N4 + N5"
              className="w-full px-3.5 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
            />
          )}

          {(block.formulaMode || "fraction") === "fraction" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={block.formulaLeft ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-expr`,
                    block.id,
                    false,
                    "Rumus Pecahan"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { formulaLeft: e.target.value },
                    "Rumus Pecahan",
                    `${block.id}-subnode-expr`
                  )
                }
                placeholder="Sisi Kiri (IMT)"
                className="px-3 py-2.5 rounded-[14px] text-xs font-semibold outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.formulaNumerator ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-expr`,
                    block.id,
                    false,
                    "Pembilang"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { formulaNumerator: e.target.value },
                    "Pembilang",
                    `${block.id}-subnode-expr`
                  )
                }
                placeholder="Pembilang"
                className="px-3 py-2.5 rounded-[14px] text-xs font-semibold outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={block.formulaDenominator ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-expr`,
                    block.id,
                    false,
                    "Penyebut"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { formulaDenominator: e.target.value },
                    "Penyebut",
                    `${block.id}-subnode-expr`
                  )
                }
                placeholder="Penyebut"
                className="px-3 py-2.5 rounded-[14px] text-xs font-semibold outline-none edufit-surface-subtle"
              />
            </div>
          )}

          <div className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-2">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={block.formulaCaseTitle ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-casetitle`,
                    block.id,
                    false,
                    "Langkah Hitungan"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { formulaCaseTitle: e.target.value },
                    "Langkah Hitungan",
                    `${block.id}-subnode-casetitle`
                  )
                }
                placeholder="Judul Langkah Hitungan (Opsional)..."
                className="flex-1 bg-transparent text-xs font-semibold outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.formulaSteps || []).length;
                  onUpdateBlock(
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
                className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                    onScrollToBlock(
                      `${block.id}-subnode-step-${stIdx}`,
                      block.id,
                      false,
                      st.label || `Langkah ${stIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.formulaSteps || [])];
                    next[stIdx] = { ...st, label: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { formulaSteps: next },
                      e.target.value || `Langkah ${stIdx + 1}`,
                      `${block.id}-subnode-step-${stIdx}`
                    );
                  }}
                  placeholder="Nama Langkah..."
                  className="w-32 sm:w-36 px-2.5 py-2 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                />
                <input
                  type="text"
                  value={st.expression}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-step-${stIdx}`,
                      block.id,
                      false,
                      st.label || `Langkah ${stIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.formulaSteps || [])];
                    next[stIdx] = { ...st, expression: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { formulaSteps: next },
                      st.label || `Langkah ${stIdx + 1}`,
                      `${block.id}-subnode-step-${stIdx}`
                    );
                  }}
                  placeholder="Isi Hitungan..."
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-[10px] text-xs edufit-tabular outline-none edufit-card-primary !rounded-[10px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlock(block.id, {
                      formulaSteps: (block.formulaSteps || []).filter(
                        (_, i) => i !== stIdx
                      ),
                    })
                  }
                  className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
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
                onScrollToBlock(
                  `${block.id}-subnode-result`,
                  block.id,
                  false,
                  "Hasil Akhir"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { formulaResultLabel: e.target.value },
                  "Hasil Akhir",
                  `${block.id}-subnode-result`
                )
              }
              placeholder="Label Hasil..."
              className="px-3 py-2.5 rounded-[14px] text-xs font-medium outline-none edufit-surface-subtle"
            />
            <input
              type="text"
              value={block.formulaResult ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-result`,
                  block.id,
                  false,
                  "Hasil Akhir"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { formulaResult: e.target.value },
                  "Hasil Akhir",
                  `${block.id}-subnode-result`
                )
              }
              placeholder="Nilai Hasil..."
              className="px-3 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
            />
            <input
              type="text"
              value={block.formulaCategoryBadge ?? ""}
              onFocus={() =>
                onScrollToBlock(block.id, block.id, false, "Status Kategori")
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { formulaCategoryBadge: e.target.value },
                  "Status Kategori",
                  block.id
                )
              }
              placeholder="Lencana Kanan Atas..."
              className="px-3 py-2.5 rounded-[14px] text-xs font-semibold outline-none edufit-surface-subtle"
            />
          </div>
        </div>
      )}

      {/* 10. PANDUAN GERAKAN / PROSEDUR TES TKJI (`procedure`) */}
      {block.type === "procedure" && (
        <div className="space-y-3">
          {renderUnifiedBlockHeaderInputs(
            "Nomor / Kode",
            "1 / a",
            "Nama Gerakan / Prosedur Tes",
            "Contoh: Tes Gantung Angkat Tubuh (Pull-Up)"
          )}

          <MateriImageUploader
            currentUrl={block.imageUrl}
            onUrlChange={(newUrl) =>
              onUpdateBlock(
                block.id,
                { imageUrl: newUrl },
                "Gambar Prosedur",
                `${block.id}-subnode-img`
              )
            }
            onFileSelected={(file) => onBlockFigureUpload(block.id, file)}
            onZoomImage={onZoomImage}
            isUploading={uploadingBlockId === block.id}
            placeholderLabel="Unggah Gambar Ilustrasi Prosedur / Gerakan"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.procPurposeLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-purpose`,
                    block.id,
                    false,
                    "Tujuan Prosedur"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procPurposeLabel: e.target.value },
                    "Tujuan Prosedur",
                    `${block.id}-subnode-purpose`
                  )
                }
                placeholder="Judul Tujuan..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.procPurpose ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-purpose`,
                    block.id,
                    false,
                    "Tujuan Prosedur"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procPurpose: e.target.value },
                    "Tujuan Prosedur",
                    `${block.id}-subnode-purpose`
                  )
                }
                placeholder="Isi tujuan gerakan / otot yang bekerja..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.procToolsLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-tools`,
                    block.id,
                    false,
                    "Alat & Fasilitas"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procToolsLabel: e.target.value },
                    "Alat & Fasilitas",
                    `${block.id}-subnode-tools`
                  )
                }
                placeholder="Judul Alat..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-[#c76d45] dark:text-[#df865e] outline-none"
              />
              <textarea
                rows={2}
                value={block.procTools ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-tools`,
                    block.id,
                    false,
                    "Alat & Fasilitas"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procTools: e.target.value },
                    "Alat & Fasilitas",
                    `${block.id}-subnode-tools`
                  )
                }
                placeholder="Alat & fasilitas yang digunakan..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-2">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={block.procStepsHeader ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-stepsheader`,
                    block.id,
                    false,
                    "Langkah Pelaksanaan"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procStepsHeader: e.target.value },
                    "Langkah Pelaksanaan",
                    `${block.id}-subnode-stepsheader`
                  )
                }
                placeholder="Judul Langkah Pelaksanaan..."
                className="flex-1 bg-transparent text-xs font-semibold outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.procSteps || []).length;
                  onUpdateBlock(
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
                className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                    onScrollToBlock(
                      `${block.id}-subnode-step-${sIdx}`,
                      block.id,
                      false,
                      st.label || `Tahap ${sIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.procSteps || [])];
                    next[sIdx] = { ...st, label: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { procSteps: next },
                      e.target.value || `Tahap ${sIdx + 1}`,
                      `${block.id}-subnode-step-${sIdx}`
                    );
                  }}
                  placeholder="Tahap..."
                  className="w-32 sm:w-36 px-2.5 py-2 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                />
                <input
                  type="text"
                  value={st.text}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-step-${sIdx}`,
                      block.id,
                      false,
                      st.label || `Tahap ${sIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.procSteps || [])];
                    next[sIdx] = { ...st, text: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { procSteps: next },
                      st.label || `Tahap ${sIdx + 1}`,
                      `${block.id}-subnode-step-${sIdx}`
                    );
                  }}
                  placeholder="Penjelasan pelaksanaan..."
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlock(block.id, {
                      procSteps: (block.procSteps || []).filter(
                        (_, i) => i !== sIdx
                      ),
                    })
                  }
                  className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.procMistakesLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-mistakes`,
                    block.id,
                    false,
                    "Kesalahan Umum"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procMistakesLabel: e.target.value },
                    "Kesalahan Umum",
                    `${block.id}-subnode-mistakes`
                  )
                }
                placeholder="Judul Kesalahan..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-rose-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.procMistakes ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-mistakes`,
                    block.id,
                    false,
                    "Kesalahan Umum"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procMistakes: e.target.value },
                    "Kesalahan Umum",
                    `${block.id}-subnode-mistakes`
                  )
                }
                placeholder="Kesalahan yang perlu dihindari..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.procVariationsLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-variations`,
                    block.id,
                    false,
                    "Variasi Pemula"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procVariationsLabel: e.target.value },
                    "Variasi Pemula",
                    `${block.id}-subnode-variations`
                  )
                }
                placeholder="Judul Variasi Pemula..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.procBeginnerVariations ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-variations`,
                    block.id,
                    false,
                    "Variasi Pemula"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { procBeginnerVariations: e.target.value },
                    "Variasi Pemula",
                    `${block.id}-subnode-variations`
                  )
                }
                placeholder="Variasi untuk siswa pemula..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 11. STUDI KASUS PERBANDINGAN (`case_study`) */}
      {block.type === "case_study" && (
        <div className="space-y-3">
          {renderUnifiedBlockHeaderInputs(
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
                onScrollToBlock(
                  `${block.id}-subnode-headers`,
                  block.id,
                  false,
                  "Subjek Kasus 1"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { caseSubjectALabel: e.target.value },
                  "Subjek Kasus 1",
                  `${block.id}-subnode-headers`
                )
              }
              placeholder="Nama Kolom 1 (Siswa A)"
              className="px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
            />
            <input
              type="text"
              value={block.caseSubjectBLabel ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-headers`,
                  block.id,
                  false,
                  "Subjek Kasus 2"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { caseSubjectBLabel: e.target.value },
                  "Subjek Kasus 2",
                  `${block.id}-subnode-headers`
                )
              }
              placeholder="Nama Kolom 2 (Siswa B)"
              className="px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
            />
          </div>

          <div className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium opacity-70">
                Baris Perbandingan Kasus:
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = (block.caseRows || []).length;
                  onUpdateBlock(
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
                className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                    onScrollToBlock(
                      `${block.id}-subnode-row-${crIdx}`,
                      block.id,
                      false,
                      cr.aspect || `Baris Kasus #${crIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[crIdx] = { ...cr, aspect: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { caseRows: next },
                      e.target.value || `Baris Kasus #${crIdx + 1}`,
                      `${block.id}-subnode-row-${crIdx}`
                    );
                  }}
                  placeholder="Aspek..."
                  className="col-span-4 px-2.5 py-2 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                />
                <input
                  type="text"
                  value={cr.subjectA}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-row-${crIdx}`,
                      block.id,
                      false,
                      `Baris Kasus #${crIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[crIdx] = { ...cr, subjectA: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { caseRows: next },
                      `Baris Kasus #${crIdx + 1}`,
                      `${block.id}-subnode-row-${crIdx}`
                    );
                  }}
                  placeholder="Kondisi 1..."
                  className="col-span-4 px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                />
                <input
                  type="text"
                  value={cr.subjectB}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-row-${crIdx}`,
                      block.id,
                      false,
                      `Baris Kasus #${crIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.caseRows || [])];
                    next[crIdx] = { ...cr, subjectB: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { caseRows: next },
                      `Baris Kasus #${crIdx + 1}`,
                      `${block.id}-subnode-row-${crIdx}`
                    );
                  }}
                  placeholder="Kondisi 2..."
                  className="col-span-3 px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlock(block.id, {
                      caseRows: (block.caseRows || []).filter(
                        (_, i) => i !== crIdx
                      ),
                    })
                  }
                  className="col-span-1 p-1 text-rose-accent flex justify-center cursor-pointer"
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
                onScrollToBlock(
                  `${block.id}-subnode-takeaway`,
                  block.id,
                  false,
                  "Kesimpulan Kasus"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { caseKeyTakeawayLabel: e.target.value },
                  "Kesimpulan Kasus",
                  `${block.id}-subnode-takeaway`
                )
              }
              placeholder="Judul Kesimpulan Studi Kasus..."
              className="w-full px-3.5 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
            />
            <textarea
              rows={2}
              value={block.caseKeyTakeaway ?? ""}
              onFocus={() =>
                onScrollToBlock(
                  `${block.id}-subnode-takeaway`,
                  block.id,
                  false,
                  "Kesimpulan Kasus"
                )
              }
              onChange={(e) =>
                onUpdateBlock(
                  block.id,
                  { caseKeyTakeaway: e.target.value },
                  "Kesimpulan Kasus",
                  `${block.id}-subnode-takeaway`
                )
              }
              placeholder="Isi kesimpulan studi kasus..."
              className="w-full p-3 rounded-[14px] text-xs outline-none edufit-surface-subtle"
            />
          </div>
        </div>
      )}

      {/* 12. AKTIVITAS PEMBELAJARAN A/B (`learning_activity`) */}
      {block.type === "learning_activity" && (
        <div className="space-y-2.5">
          {renderUnifiedBlockHeaderInputs(
            "Kode Bagian",
            "H / I",
            "Judul Aktivitas Pembelajaran",
            "Contoh: Aktivitas Pembelajaran EduFit"
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.activityOptionATitle ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-optA`,
                    block.id,
                    false,
                    "Pilihan A"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { activityOptionATitle: e.target.value },
                    "Pilihan A",
                    `${block.id}-subnode-optA`
                  )
                }
                placeholder="Judul Pilihan A..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.activityOptionAText ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-optA`,
                    block.id,
                    false,
                    "Pilihan A"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { activityOptionAText: e.target.value },
                    "Pilihan A",
                    `${block.id}-subnode-optA`
                  )
                }
                placeholder="Instruksi kegiatan Pilihan A..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.activityOptionBTitle ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-optB`,
                    block.id,
                    false,
                    "Pilihan B"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { activityOptionBTitle: e.target.value },
                    "Pilihan B",
                    `${block.id}-subnode-optB`
                  )
                }
                placeholder="Judul Pilihan B..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-[#c76d45] dark:text-[#df865e] outline-none"
              />
              <textarea
                rows={2}
                value={block.activityOptionBText ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-optB`,
                    block.id,
                    false,
                    "Pilihan B"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { activityOptionBText: e.target.value },
                    "Pilihan B",
                    `${block.id}-subnode-optB`
                  )
                }
                placeholder="Instruksi kegiatan Pilihan B..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>
          </div>

          <input
            type="text"
            value={block.activityNote ?? ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-note`,
                block.id,
                false,
                "Catatan Aktivitas"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { activityNote: e.target.value },
                "Catatan Aktivitas",
                `${block.id}-subnode-note`
              )
            }
            placeholder="Catatan tambahan aktivitas (Opsional)..."
            className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
          />
        </div>
      )}

      {/* 13A. SIMULASI FITT INTERAKTIF (`fitt_simulator`) — FULL PARAMETER CRUD */}
      {block.type === "fitt_simulator" && (
        <div className="space-y-3">
          {renderUnifiedBlockHeaderInputs(
            "Kode Bagian",
            "I",
            "Judul Simulasi FITT",
            "Contoh: Simulasi Menyusun Strategi FITT"
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1">
              <label className="text-[10.5px] font-medium opacity-70 block">
                Pilihan Frekuensi / Minggu (pisah koma)
              </label>
              <input
                type="text"
                value={(block.fittFrequencies || [2, 3, 4]).join(", ")}
                onChange={(e) => {
                  const nums = e.target.value
                    .split(",")
                    .map((s) => parseInt(s.trim(), 10))
                    .filter((n) => Number.isFinite(n) && n > 0 && n <= 7);
                  if (nums.length > 0) {
                    onUpdateBlock(block.id, { fittFrequencies: nums });
                  }
                }}
                placeholder="2, 3, 4"
                className="w-full px-2.5 py-2 rounded-[10px] text-xs edufit-tabular outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1">
              <label className="text-[10.5px] font-medium opacity-70 block">
                Pilihan Durasi Menit (pisah koma)
              </label>
              <input
                type="text"
                value={(block.fittDurations || [10, 15, 20]).join(", ")}
                onChange={(e) => {
                  const nums = e.target.value
                    .split(",")
                    .map((s) => parseInt(s.trim(), 10))
                    .filter((n) => Number.isFinite(n) && n > 0 && n <= 120);
                  if (nums.length > 0) {
                    onUpdateBlock(block.id, { fittDurations: nums });
                  }
                }}
                placeholder="10, 15, 20"
                className="w-full px-2.5 py-2 rounded-[10px] text-xs edufit-tabular outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1">
              <label className="text-[10.5px] font-medium opacity-70 block">
                Pilihan Intensitas (pisah koma)
              </label>
              <input
                type="text"
                value={(
                  block.fittIntensities || ["Ringan", "Sedang", "Berat"]
                ).join(", ")}
                onChange={(e) => {
                  const arr = e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (arr.length > 0) {
                    onUpdateBlock(block.id, { fittIntensities: arr });
                  }
                }}
                placeholder="Ringan, Sedang, Berat"
                className="w-full px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1">
              <label className="text-[10.5px] font-medium opacity-70 block">
                Pilihan Jenis Latihan (pisah koma)
              </label>
              <input
                type="text"
                value={(
                  block.fittTypes || [
                    "Jalan cepat",
                    "Jogging ringan",
                    "Bersepeda",
                  ]
                ).join(", ")}
                onChange={(e) => {
                  const arr = e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (arr.length > 0) {
                    onUpdateBlock(block.id, { fittTypes: arr });
                  }
                }}
                placeholder="Jalan cepat, Jogging ringan, Bersepeda"
                className="w-full px-2.5 py-2 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 13B. GRAFIK PROGRESI (`tempo_simulator`) — FULL BAR STEPS CRUD */}
      {block.type === "tempo_simulator" &&
        (() => {
          const methods = block.tempoMethods || [
            {
              id: generateId(),
              name: "Progresi Durasi",
              steps: [
                { label: "Minggu 1 (10m)", level: 1 as const },
                { label: "Minggu 2 (12m)", level: 2 as const },
                { label: "Minggu 3 (15m)", level: 2 as const },
                { label: "Minggu 4 (18m)", level: 3 as const },
              ],
            },
          ];
          const primaryMethod = methods[0];
          const steps = primaryMethod?.steps || [];

          const updateSteps = (nextSteps: TempoStep[]) => {
            const nextMethods = [...methods];
            nextMethods[0] = { ...primaryMethod, steps: nextSteps };
            onUpdateBlock(block.id, { tempoMethods: nextMethods });
          };

          return (
            <div className="space-y-3">
              {renderUnifiedBlockHeaderInputs(
                "Kode Bagian",
                "F",
                "Judul Grafik Peningkatan",
                "Contoh: Grafik Progresi Durasi Aktivitas (Minggu 1–4)"
              )}

              <div className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium opacity-70">
                    Batang Grafik Mingguan ({steps.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSteps([
                        ...steps,
                        { label: `Minggu ${steps.length + 1}`, level: 2 },
                      ])
                    }
                    className="px-3 py-1 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
                  >
                    + Batang
                  </button>
                </div>

                {steps.map((st, sIdx) => (
                  <div
                    key={sIdx}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...steps];
                        next[sIdx] = { ...st, label: e.target.value };
                        updateSteps(next);
                      }}
                      placeholder={`Minggu ${sIdx + 1}`}
                      className="flex-1 min-w-[120px] px-3 py-2 rounded-[10px] text-xs font-medium outline-none edufit-card-primary !rounded-[10px]"
                    />
                    <div className="inline-flex p-0.5 rounded-full edufit-card-primary !rounded-full shrink-0">
                      {([1, 2, 3] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            const next = [...steps];
                            next[sIdx] = { ...st, level: lvl };
                            updateSteps(next);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-medium cursor-pointer ${
                            st.level === lvl
                              ? "seg-btn-active font-semibold"
                              : "seg-btn-idle"
                          }`}
                        >
                          {lvl === 1 ? "Rendah" : lvl === 2 ? "Sedang" : "Tinggi"}
                        </button>
                      ))}
                    </div>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSteps(steps.filter((_, i) => i !== sIdx))
                        }
                        className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={block.simulatorFootnote ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-footnote`,
                    block.id,
                    false,
                    "Catatan Grafik"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { simulatorFootnote: e.target.value },
                    "Catatan Grafik",
                    `${block.id}-subnode-footnote`
                  )
                }
                placeholder="Catatan bawah grafik (Opsional)..."
                className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
              />
            </div>
          );
        })()}

      {/* 14. KOTAK LIPAT (`collapsible`) */}
      {block.type === "collapsible" && (
        <div className="space-y-2.5">
          {renderUnifiedBlockHeaderInputs(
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
                onUpdateBlock(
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
              className="px-3.5 py-1.5 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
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
                  onScrollToBlock(
                    `${block.id}-subnode-item-${cIdx}`,
                    block.id,
                    false,
                    ci.label || `Tahap ${cIdx + 1}`
                  )
                }
                onChange={(e) => {
                  const next = [...(block.collapsibleItems || [])];
                  next[cIdx] = { ...ci, label: e.target.value };
                  onUpdateBlock(
                    block.id,
                    { collapsibleItems: next },
                    e.target.value || `Tahap ${cIdx + 1}`,
                    `${block.id}-subnode-item-${cIdx}`
                  );
                }}
                placeholder="Subjudul..."
                className="w-28 sm:w-32 px-2.5 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
              />
              <input
                type="text"
                value={ci.text}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-item-${cIdx}`,
                    block.id,
                    false,
                    ci.label || `Tahap ${cIdx + 1}`
                  )
                }
                onChange={(e) => {
                  const next = [...(block.collapsibleItems || [])];
                  next[cIdx] = { ...ci, text: e.target.value };
                  onUpdateBlock(
                    block.id,
                    { collapsibleItems: next },
                    ci.label || `Tahap ${cIdx + 1}`,
                    `${block.id}-subnode-item-${cIdx}`
                  );
                }}
                placeholder="Isi penjelasan..."
                className="flex-1 min-w-0 px-3 py-2 rounded-[12px] text-xs outline-none edufit-surface-subtle"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateBlock(block.id, {
                    collapsibleItems: (block.collapsibleItems || []).filter(
                      (_, i) => i !== cIdx
                    ),
                  })
                }
                className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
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
            "Kode Bagian",
            "I / J",
            "Judul Bagian Refleksi",
            "Refleksi Pemahaman"
          )}

          <textarea
            rows={2}
            value={block.reflectionPrompt || triggerQuestion || ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-prompt`,
                block.id,
                false,
                "Pertanyaan Refleksi"
              )
            }
            onChange={(e) => {
              onTriggerQuestionChange(e.target.value);
              onUpdateBlock(
                block.id,
                { reflectionPrompt: e.target.value },
                "Pertanyaan Refleksi",
                `${block.id}-subnode-prompt`
              );
            }}
            placeholder="Pertanyaan refleksi pemahaman untuk siswa..."
            className="w-full p-3.5 rounded-[14px] text-xs sm:text-sm font-medium outline-none edufit-surface-subtle"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <input
                type="text"
                value={block.reflectionGuideLabel ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-guide`,
                    block.id,
                    false,
                    "Panduan Refleksi"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { reflectionGuideLabel: e.target.value },
                    "Panduan Refleksi",
                    `${block.id}-subnode-guide`
                  )
                }
                placeholder="Judul Panduan..."
                className="w-full bg-transparent text-[10.5px] font-semibold text-role-accent outline-none"
              />
              <textarea
                rows={2}
                value={block.reflectionGuide ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    `${block.id}-subnode-guide`,
                    block.id,
                    false,
                    "Panduan Refleksi"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { reflectionGuide: e.target.value },
                    "Panduan Refleksi",
                    `${block.id}-subnode-guide`
                  )
                }
                placeholder="Panduan menjawab bagi siswa (Opsional)..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>

            <div className="p-3 rounded-[16px] edufit-surface-subtle space-y-1.5">
              <span className="text-[10.5px] font-semibold text-[#c76d45] dark:text-[#df865e] block">
                Acuan Kunci Jawaban untuk Guru:
              </span>
              <textarea
                rows={2}
                value={block.reflectionSampleAnswer ?? ""}
                onFocus={() =>
                  onScrollToBlock(
                    block.id,
                    block.id,
                    false,
                    "Acuan Jawaban Guru"
                  )
                }
                onChange={(e) =>
                  onUpdateBlock(
                    block.id,
                    { reflectionSampleAnswer: e.target.value },
                    "Acuan Jawaban Guru",
                    block.id
                  )
                }
                placeholder="Contoh jawaban yang diharapkan..."
                className="w-full p-2.5 rounded-[10px] text-xs outline-none edufit-card-primary !rounded-[10px]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 16. ASESMEN FORMATIF (`quiz`) */}
      {block.type === "quiz" && (
        <div className="space-y-2.5">
          {renderUnifiedBlockHeaderInputs(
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
                onUpdateBlock(
                  block.id,
                  { options: [...currOpts, { key: nextKey, text: "" }] },
                  `Opsi ${nextKey}`,
                  `${block.id}-subnode-opt-${nextKey}`
                );
              }}
              className="py-1.5 px-3.5 rounded-full text-[10.5px] font-medium cursor-pointer btn-role-primary"
            >
              + Tambah Opsi (
              {String.fromCharCode(65 + (block.options || []).length)})
            </button>
          </div>

          <textarea
            rows={2}
            value={block.question ?? ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-question`,
                block.id,
                false,
                "Pertanyaan Formatif"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { question: e.target.value },
                "Pertanyaan Formatif",
                `${block.id}-subnode-question`
              )
            }
            placeholder="Pertanyaan soal pilihan ganda..."
            className="w-full p-3 rounded-[14px] text-xs font-medium outline-none edufit-surface-subtle"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(block.options || []).map((opt, oIdx) => (
              <div key={opt.key} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlock(
                      block.id,
                      { correctOption: opt.key },
                      `Kunci: ${opt.key}`,
                      `${block.id}-subnode-opt-${opt.key}`
                    )
                  }
                  className={`w-8 h-8 rounded-full edufit-tabular text-xs font-semibold cursor-pointer shrink-0 ${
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
                    onScrollToBlock(
                      `${block.id}-subnode-opt-${opt.key}`,
                      block.id,
                      false,
                      `Opsi ${opt.key}`
                    )
                  }
                  onChange={(e) => {
                    const nextOpts = [...(block.options || [])];
                    nextOpts[oIdx] = { ...opt, text: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { options: nextOpts },
                      `Opsi ${opt.key}`,
                      `${block.id}-subnode-opt-${opt.key}`
                    );
                  }}
                  placeholder={`Pilihan ${opt.key}...`}
                  className="flex-1 min-w-0 px-3 py-2 rounded-[12px] text-xs outline-none edufit-surface-subtle"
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
                      onUpdateBlock(block.id, { options: filtered });
                    }}
                    className="w-7 h-7 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer shrink-0"
                  >
                    <Trash2 size={11.5} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <input
            type="text"
            value={block.explanation ?? ""}
            onFocus={() =>
              onScrollToBlock(
                `${block.id}-subnode-explanation`,
                block.id,
                false,
                "Pembahasan Soal"
              )
            }
            onChange={(e) =>
              onUpdateBlock(
                block.id,
                { explanation: e.target.value },
                "Pembahasan Soal",
                `${block.id}-subnode-explanation`
              )
            }
            placeholder="Penjelasan kunci jawaban (muncul saat siswa menekan Periksa Jawaban)..."
            className="w-full px-3.5 py-2.5 rounded-[14px] text-xs outline-none edufit-surface-subtle"
          />
        </div>
      )}

      {/* 17. GLOSARIUM (`glossary`) */}
      {block.type === "glossary" && (
        <div className="space-y-2.5">
          {renderUnifiedBlockHeaderInputs(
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
                  onUpdateBlock(
                    block.id,
                    { glossaryItems: parsed },
                    "Glosarium",
                    `${block.id}-subnode-term-0`
                  );
                  onNotify(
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
                onUpdateBlock(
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
              className="py-1.5 px-3.5 rounded-full text-xs font-medium cursor-pointer btn-role-primary"
            >
              + Tambah Istilah
            </button>
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto no-scrollbar">
            {(block.glossaryItems || []).map((gi, gIdx) => (
              <div key={gIdx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={gi.term}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-term-${gIdx}`,
                      block.id,
                      false,
                      gi.term || `Istilah #${gIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.glossaryItems || [])];
                    next[gIdx] = { ...gi, term: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { glossaryItems: next },
                      e.target.value || `Istilah #${gIdx + 1}`,
                      `${block.id}-subnode-term-${gIdx}`
                    );
                  }}
                  placeholder="Istilah..."
                  className="col-span-4 px-3 py-2 rounded-[12px] text-xs font-medium outline-none edufit-surface-subtle"
                />
                <input
                  type="text"
                  value={gi.definition}
                  onFocus={() =>
                    onScrollToBlock(
                      `${block.id}-subnode-term-${gIdx}`,
                      block.id,
                      false,
                      gi.term || `Istilah #${gIdx + 1}`
                    )
                  }
                  onChange={(e) => {
                    const next = [...(block.glossaryItems || [])];
                    next[gIdx] = { ...gi, definition: e.target.value };
                    onUpdateBlock(
                      block.id,
                      { glossaryItems: next },
                      gi.term || `Istilah #${gIdx + 1}`,
                      `${block.id}-subnode-term-${gIdx}`
                    );
                  }}
                  placeholder="Pengertian..."
                  className="col-span-7 px-3 py-2 rounded-[12px] text-xs outline-none edufit-surface-subtle"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlock(block.id, {
                      glossaryItems: (block.glossaryItems || []).filter(
                        (_, i) => i !== gIdx
                      ),
                    })
                  }
                  className="col-span-1 p-1.5 text-rose-accent flex justify-center cursor-pointer"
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