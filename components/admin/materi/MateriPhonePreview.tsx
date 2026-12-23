"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    AlignJustify,
    AlignLeft,
    BatteryCharging,
    BookOpen,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsDown,
    ChevronsUp,
    ChevronUp,
    Dumbbell,
    ExternalLink,
    Home,
    Indent,
    Maximize2,
    Moon,
    Play,
    Search,
    Send,
    Signal,
    Sliders,
    Sun,
    User,
    Video,
    Wifi,
    X,
} from "lucide-react";
import React, { useCallback, useMemo, useState } from "react";
import {
    type ContentBlock,
    type GranularPreviewFilter,
    type MaterialRecord,
    type PracticeVideoSummaryRow,
    type PreviewViewportSize,
    countTotalBlocksRecursive,
    ensureUnifiedCalloutBlock,
    ensureUnifiedListBlock,
    extractGranularPreviewNodes,
    extractYouTubeId,
    formatPointBadge,
    getHighlightTypeMeta,
    isValidMobileImageUrl,
} from "./materiTypes";

export interface MateriPhonePreviewProps {
  activeGrade: number;
  unitName: string;
  imageUrl: string;
  mediaUrl: string;
  triggerQuestion: string;
  contentBlocks: ContentBlock[];
  materials: MaterialRecord[];
  practiceVideos: PracticeVideoSummaryRow[];
  parsedMaterialsCache: Record<
    string,
    { blocks: ContentBlock[]; totalParts: number; chapters: number }
  >;
  completedProgressByMaterialMap: Record<string, number>;
  activePreviewMaterialId: string | null;
  previewStage: "detail" | "overview";
  setPreviewStage: (stage: "detail" | "overview") => void;
  previewSectionFilter: GranularPreviewFilter;
  setPreviewSectionFilter: (filter: GranularPreviewFilter) => void;
  previewCollapsedNodes: Record<string, boolean>;
  setPreviewCollapsedNodes: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >;
  previewSelectedVariant: Record<string, number>;
  setPreviewSelectedVariant: React.Dispatch<
    React.SetStateAction<Record<string, number>>
  >;
  activeFocusedBlockId: string | null;
  autoSyncPreviewScroll: boolean;
  setAutoSyncPreviewScroll: (val: boolean) => void;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  zoomedImageUrl: string | null;
  setZoomedImageUrl: (url: string | null) => void;
  onSelectMaterial: (mat: MaterialRecord, openDetail?: boolean) => void;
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

const GRANULAR_FILTER_TABS: Array<{
  key: GranularPreviewFilter;
  label: string;
}> = [
  { key: "all", label: "Semua" },
  { key: "text", label: "Teks" },
  { key: "table", label: "Tabel" },
  { key: "image", label: "Gambar" },
  { key: "formula", label: "Rumus" },
  { key: "procedure", label: "Prosedur" },
  { key: "case_fitt", label: "Kasus" },
  { key: "evaluation", label: "Refleksi & Soal" },
  { key: "glossary", label: "Glosarium" },
];

const PJOK_CATEGORIES = ["Semua", "Kebugaran", "TKJI", "Teknik", "FITT"];

export default function MateriPhonePreview({
  activeGrade,
  unitName,
  imageUrl,
  mediaUrl,
  triggerQuestion,
  contentBlocks,
  materials,
  practiceVideos,
  parsedMaterialsCache,
  completedProgressByMaterialMap,
  activePreviewMaterialId,
  previewStage,
  setPreviewStage,
  previewSectionFilter,
  setPreviewSectionFilter,
  previewCollapsedNodes,
  setPreviewCollapsedNodes,
  previewSelectedVariant,
  setPreviewSelectedVariant,
  activeFocusedBlockId,
  autoSyncPreviewScroll,
  setAutoSyncPreviewScroll,
  scrollContainerRef,
  zoomedImageUrl,
  setZoomedImageUrl,
  onSelectMaterial,
  onScrollToBlock,
  onNotify,
}: MateriPhonePreviewProps) {
  const prefersReduced = useReducedMotion();

  // State internal khusus simulasi HP (terisolasi dari re-render editor)
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewportSize>(440);
  const [previewPhoneDark, setPreviewPhoneDark] = useState<boolean>(false);
  const [previewTextAlign, setPreviewTextAlign] = useState<"left" | "justify">(
    "left"
  );
  const [previewParagraphIndent, setPreviewParagraphIndent] =
    useState<boolean>(false);

  const [phoneCatalogTab, setPhoneCatalogTab] = useState<"units" | "videos">(
    "units"
  );
  const [phoneVideoCategory, setPhoneVideoCategory] = useState<string>("Semua");
  const [phoneBrowseCategory, setPhoneBrowseCategory] =
    useState<string>("Semua");
  const [phoneBrowseSearch, setPhoneBrowseSearch] = useState<string>("");
  const [phoneIslandExpanded, setPhoneIslandExpanded] =
    useState<boolean>(false);
  const [phoneScrollPct, setPhoneScrollPct] = useState<number>(0);

  const [simulatedReflectionInput, setSimulatedReflectionInput] =
    useState<string>("");
  const [simulatedReflectionSent, setSimulatedReflectionSent] =
    useState<boolean>(false);

  // Kalkulator interaktif IMT & TKJI
  const [simImtWeight, setSimImtWeight] = useState<string>("60");
  const [simImtHeight, setSimImtHeight] = useState<string>("165");
  const [simTkjiScores, setSimTkjiScores] = useState<number[]>([3, 3, 3, 3, 3]);

  // Interaksi blok individual
  const [previewFittSelection, setPreviewFittSelection] = useState<
    Record<
      string,
      { freq: number; intensity: string; duration: number; type: string }
    >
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

  const togglePreviewCollapse = useCallback(
    (nodeId: string) => {
      setPreviewCollapsedNodes((prev) => ({
        ...prev,
        [nodeId]: !prev[nodeId],
      }));
    },
    [setPreviewCollapsedNodes]
  );

  const handleManualPhoneScroll = useCallback(
    (action: "top" | "up" | "down" | "bottom") => {
      const container = scrollContainerRef.current;
      if (!container) return;
      const behavior: ScrollBehavior = prefersReduced ? "auto" : "smooth";
      if (action === "top") {
        container.scrollTo({ top: 0, behavior });
      } else if (action === "bottom") {
        container.scrollTo({ top: container.scrollHeight, behavior });
      } else if (action === "up") {
        container.scrollBy({ top: -260, behavior });
      } else if (action === "down") {
        container.scrollBy({ top: 260, behavior });
      }
    },
    [scrollContainerRef, prefersReduced]
  );

  const totalAllCount = useMemo(
    () => countTotalBlocksRecursive(contentBlocks),
    [contentBlocks]
  );

  const estimatedReadMinutes = useMemo(
    () => Math.max(3, totalAllCount * 2),
    [totalAllCount]
  );

  const chapterCount = useMemo(
    () =>
      Math.max(
        1,
        contentBlocks.filter((b) => b.type === "section_container").length
      ),
    [contentBlocks]
  );

  const filteredPreviewBlocks = useMemo(
    () => extractGranularPreviewNodes(contentBlocks, previewSectionFilter),
    [contentBlocks, previewSectionFilter]
  );

  const videoCategories = useMemo(
    () =>
      Array.from(
        new Set([
          "Semua",
          ...practiceVideos
            .map((v) => String(v.category || "").trim())
            .filter(Boolean),
        ])
      ),
    [practiceVideos]
  );

  const phoneFilteredVideos = useMemo(() => {
    return practiceVideos.filter((v) => {
      if (phoneVideoCategory === "Semua") return true;
      return String(v.category || "").trim() === phoneVideoCategory;
    });
  }, [practiceVideos, phoneVideoCategory]);

  const phoneFilteredMaterials = useMemo(() => {
    return materials.filter((mat) => {
      const titleLow = String(mat.unit_name || "").toLowerCase();
      if (phoneBrowseSearch.trim()) {
        if (!titleLow.includes(phoneBrowseSearch.toLowerCase())) return false;
      }
      if (phoneBrowseCategory === "Semua") return true;
      if (phoneBrowseCategory === "Kebugaran") {
        return (
          titleLow.includes("kebugaran") ||
          titleLow.includes("daya tahan") ||
          titleLow.includes("konsep")
        );
      }
      if (phoneBrowseCategory === "TKJI") {
        return (
          titleLow.includes("tkji") ||
          titleLow.includes("imt") ||
          titleLow.includes("ukur") ||
          titleLow.includes("analisis")
        );
      }
      if (phoneBrowseCategory === "Teknik") {
        return (
          titleLow.includes("kekuatan") ||
          titleLow.includes("kelenturan") ||
          titleLow.includes("gerak") ||
          titleLow.includes("keterampilan")
        );
      }
      if (phoneBrowseCategory === "FITT") {
        return (
          titleLow.includes("fitt") ||
          titleLow.includes("strategi") ||
          titleLow.includes("program")
        );
      }
      return true;
    });
  }, [materials, phoneBrowseSearch, phoneBrowseCategory]);

  const isCompact320 = previewViewport === 320;
  const paragraphAlignClass =
    previewTextAlign === "justify" ? "text-justify" : "text-left";
  const paragraphIndentClass = previewParagraphIndent
    ? "sandow-paragraph-indent"
    : "";

  const viewportClass =
    previewViewport === 440
      ? "materi-viewport-promax"
      : previewViewport === 393
      ? "materi-viewport-425"
      : previewViewport === 320
      ? "materi-viewport-320"
      : "materi-viewport-768";

  const hasAnyClosedChapters = Object.keys(previewCollapsedNodes).length > 0;

  const handlePhoneScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const pct = Math.min(
      100,
      Math.max(0, Math.round((el.scrollTop / maxScroll) * 100))
    );
    setPhoneScrollPct(pct);
  };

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
    const isPlaying = blockKey ? Boolean(previewVideoLoaded[blockKey]) : false;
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
                setPreviewVideoLoaded((prev) => ({ ...prev, [blockKey]: true }))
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

  // RENDER BLOK PREVIEW HP 1:1 MOBILE (19 TIPE BLOK)
  const renderPreviewBlockNode = (
    b: ContentBlock,
    idx: number,
    isInsideContainer = false
  ): React.ReactNode => {
    const isActivelyFocused = activeFocusedBlockId === b.id;
    const isNodeCollapsed = Boolean(previewCollapsedNodes[b.id]);
    const focusRingClass = isActivelyFocused ? "mp-focus-ring" : "";

    return (
      <div key={b.id} id={`preview-node-${b.id}`} className={focusRingClass}>
        {/* 1. BAB UTAMA */}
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

        {/* 2. SUB-BAB PEMBAHASAN */}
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

        {/* 3. IDENTITAS & TUJUAN PEMBELAJARAN */}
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

        {/* 4. PARAGRAF BACAAN */}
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

        {/* 5. DAFTAR POIN & RANGKUMAN */}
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

        {/* 6. KOTAK SOROTAN EDITORIAL */}
        {b.type === "callout" &&
          (() => {
            const normCall = ensureUnifiedCalloutBlock(b);
            const hlMeta = getHighlightTypeMeta(
              normCall.highlightType,
              normCall.highlightCustomLabel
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

        {/* 7. GAMBAR & INFOGRAFIS */}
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

        {/* 8. TABEL DATA & NORMA */}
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
                              setPreviewSelectedVariant((prev) => ({
                                ...prev,
                                [b.id]: vIdx,
                              }))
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
                            setPreviewSelectedVariant((prev) => ({
                              ...prev,
                              [b.id]: vIdx,
                            }))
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

        {/* 9. RUMUS & KALKULATOR OTOMATIS */}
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

        {/* 10. PANDUAN GERAKAN & PROSEDUR TES TKJI */}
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

        {/* 11. STUDI KASUS PERBANDINGAN */}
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

        {/* 12. SIMULASI FITT INTERAKTIF */}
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
                        setPreviewFittSelection((prev) => ({
                          ...prev,
                          [b.id]: { ...currentSel, freq: fVal },
                        }))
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
                        setPreviewFittSelection((prev) => ({
                          ...prev,
                          [b.id]: { ...currentSel, intensity: iVal },
                        }))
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
                        setPreviewFittSelection((prev) => ({
                          ...prev,
                          [b.id]: { ...currentSel, duration: dVal },
                        }))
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

        {/* 13. GRAFIK PROGRESI */}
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
                              setPreviewTempoStep((prev) => ({
                                ...prev,
                                [b.id]: stepI,
                              }))
                            }
                            className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer pb-1.5"
                          >
                            <div className="w-5 flex-1 rounded-[10px] flex items-end mp-track-bg overflow-hidden">
                              <div
                                className={`w-full rounded-[10px] ${
                                  isCurrent
                                    ? "mp-pill-orange"
                                    : "bg-[#FF6B00]/30"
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

        {/* 14. AKTIVITAS PEMBELAJARAN A/B */}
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

        {/* 15. REFLEKSI PEMAHAMAN */}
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
                      onNotify(
                        "Jawaban Refleksi Kosong",
                        "Ketik contoh jawaban refleksi terlebih dahulu.",
                        "info"
                      );
                      return;
                    }
                    setSimulatedReflectionSent(true);
                    onNotify(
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

        {/* 16. ASESMEN FORMATIF */}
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
                          setPreviewQuizSelected((prev) => ({
                            ...prev,
                            [b.id]: opt.key,
                          }));
                          setPreviewQuizChecked((prev) => ({
                            ...prev,
                            [b.id]: false,
                          }));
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
                      setPreviewQuizChecked((prev) => ({
                        ...prev,
                        [b.id]: true,
                      }))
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

        {/* 17. GLOSARIUM */}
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

        {/* 18. KOTAK LIPAT */}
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

        {/* 19. VIDEO PEMBELAJARAN */}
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

  return (
    <div className="w-full h-full flex flex-col rounded-[26px] overflow-hidden edufit-card-primary shadow-xl border border-hairline">
      {/* TOP BAR KENDALI SIMULATOR (SELARAS RALLYO CLUB ADMIN) */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 border-b border-hairline edufit-card-secondary shrink-0">
        <div className="flex items-center gap-1 p-0.5 rounded-full edufit-surface-subtle">
          <button
            type="button"
            onClick={() => setPreviewStage("overview")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-medium cursor-pointer ${
              previewStage === "overview"
                ? "seg-btn-active font-semibold"
                : "seg-btn-idle"
            }`}
          >
            Pustaka ({materials.length})
          </button>
          <button
            type="button"
            onClick={() => setPreviewStage("detail")}
            className={`px-2.5 py-1 rounded-full text-[10px] font-medium cursor-pointer ${
              previewStage === "detail"
                ? "seg-btn-active font-semibold"
                : "seg-btn-idle"
            }`}
          >
            Isi Materi
          </button>
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-full edufit-surface-subtle">
          <button
            type="button"
            onClick={() => setPreviewPhoneDark(!previewPhoneDark)}
            className={`px-2 py-1 rounded-full text-[9.5px] font-medium flex items-center gap-1 cursor-pointer ${
              !previewPhoneDark
                ? "seg-btn-active font-semibold"
                : "seg-btn-idle"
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
            className={`px-2 py-1 rounded-full text-[9.5px] font-medium flex items-center gap-1 cursor-pointer ${
              previewTextAlign === "justify"
                ? "seg-btn-active font-semibold"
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
            className={`px-2 py-1 rounded-full text-[9.5px] font-medium flex items-center gap-1 cursor-pointer ${
              previewParagraphIndent
                ? "seg-btn-active font-semibold"
                : "seg-btn-idle"
            }`}
          >
            <Indent size={10} />
            <span>Indent</span>
          </button>
        </div>

        <div className="flex items-center gap-0.5 p-0.5 rounded-full edufit-surface-subtle">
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
              className={`py-1 px-2 rounded-full text-[9px] font-medium edufit-tabular cursor-pointer ${
                previewViewport === bp.w
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              {bp.label}
            </button>
          ))}
        </div>
      </div>

      {/* PANGGUNG LAYAR HP (1:1 FLUTTER MOBILE) */}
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
          {/* STATUS BAR */}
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

          {/* LAYAR 1: PUSTAKA MATERI */}
          {previewStage === "overview" ? (
            <>
              <div
                ref={scrollContainerRef}
                onScroll={handlePhoneScroll}
                className="materi-phone-screen flex-1 min-h-0 overflow-y-auto pb-6 px-4.5 pt-2 space-y-5"
              >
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
                              active ? "mp-pill-azure" : "mp-card mp-text-sub"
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
                    <div className="space-y-2.5">
                      <div className="px-4 py-2.5 rounded-full flex items-center gap-2.5 mp-input-box">
                        <Search
                          size={14}
                          className="mp-text-muted shrink-0"
                        />
                        <input
                          type="text"
                          value={phoneBrowseSearch}
                          onChange={(e) => setPhoneBrowseSearch(e.target.value)}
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
                        {PJOK_CATEGORIES.map((cat) => {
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
                              activePreviewMaterialId === mat.id;
                            const cached = parsedMaterialsCache[mat.id] || {
                              totalParts: 4,
                              chapters: 2,
                            };
                            const readCnt =
                              completedProgressByMaterialMap[mat.id] || 0;

                            return (
                              <div
                                key={mat.id}
                                onClick={() => onSelectMaterial(mat, true)}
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
                                      src={mat.image_url || ""}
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
                                    {cached.chapters} Bab · {cached.totalParts}{" "}
                                    Bagian · {readCnt} Siswa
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

              {/* BOTTOM DOCK 1:1 MOBILE */}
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
                          nav.active ? "mp-bottom-nav-pill" : "mp-text-muted"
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
            /* LAYAR 2: RUANG BACA DETAIL UNIT */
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
                    {previewSectionFilter !== "all" ? " · Filter aktif" : ""}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setPhoneIslandExpanded(!phoneIslandExpanded)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0 ${
                    phoneIslandExpanded ? "mp-pill-orange" : "mp-circle-btn"
                  }`}
                  title="Pengaturan Baca & Lompat Bab"
                >
                  {phoneIslandExpanded ? <X size={15} /> : <Sliders size={15} />}
                </button>
              </div>

              <div className="shrink-0 w-full h-[2.5px] mp-track-bg">
                <div
                  className="h-full bg-[#FF6B00] transition-all duration-150"
                  style={{ width: `${Math.max(4, phoneScrollPct)}%` }}
                />
              </div>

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
                            onScrollToBlock(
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
                      {GRANULAR_FILTER_TABS.map((tab) => (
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
                          {tab.key === "all"
                            ? `Semua (${contentBlocks.length})`
                            : tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div
                ref={scrollContainerRef}
                onScroll={handlePhoneScroll}
                className="materi-phone-screen flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-10"
              >
                <div
                  className={`${
                    isCompact320 ? "px-3" : "px-4"
                  } pt-3.5 space-y-3.5`}
                >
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
                        {chapterCount} Bab Utama · {totalAllCount} Bagian Materi
                      </p>
                    </div>
                  </div>

                  {previewSectionFilter !== "all" && (
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-full mp-tag-orange text-[11px] font-semibold">
                      <span>
                        Filter:{" "}
                        {GRANULAR_FILTER_TABS.find(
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
        <div className="absolute right-3 bottom-5 z-40 flex flex-col items-center gap-1.5 p-1.5 rounded-full bg-[#111111]/90 text-white shadow-xl backdrop-blur-md border border-white/15">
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
                ? "bg-[#c76d45] text-white"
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
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.1 : 0.18 }}
            onClick={() => setZoomedImageUrl(null)}
            className="fixed inset-0 z-[140] bg-black/88 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
          >
            <div className="relative max-w-3xl w-full">
              <button
                type="button"
                onClick={() => setZoomedImageUrl(null)}
                className="absolute -top-11 right-0 px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer bg-[#c76d45] text-white shadow-lg"
              >
                <X size={14} /> Tutup Gambar
              </button>
              <img
                src={zoomedImageUrl}
                alt="Perbesar Gambar"
                className="w-full max-h-[82vh] object-contain rounded-2xl bg-[#161619] p-2"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}