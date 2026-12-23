"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { downloadCsvFile } from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckSquare,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Download,
  Dumbbell,
  Edit3,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  Video,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const SWOOSH_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='520' height='420' viewBox='0 0 520 420' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-24 236C52 130 144 48 214 96C278 140 166 268 232 304C308 346 404 182 478 240C510 265 538 308 552 340' stroke='white' stroke-opacity='0.14' stroke-width='34' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const PRESET_CATEGORIES = [
  "Daya Tahan",
  "Kekuatan",
  "Kelincahan",
  "Kelenturan",
  "Kecepatan",
  "Koordinasi",
];

const FITT_COMPONENT_OPTIONS = [
  { key: "umum", label: "Umum (Semua Latihan)", short: "Umum" },
  { key: "lari_60m", label: "Lari 60m (Kecepatan)", short: "Lari 60m" },
  { key: "pull_up", label: "Pull-Up (Putra)", short: "Pull-Up" },
  { key: "gantung_siku", label: "Gantung Siku (Putri)", short: "Gantung Siku" },
  { key: "sit_up", label: "Sit-Up (Otot Perut)", short: "Sit-Up" },
  { key: "loncat", label: "Loncat Tegak (Tungkai)", short: "Loncat Tegak" },
  { key: "lari_1200m", label: "Lari 1.200m (Putra)", short: "Lari 1.200m" },
  { key: "lari_1000m", label: "Lari 1.000m (Putri)", short: "Lari 1.000m" },
] as const;

interface PracticeVideoRow {
  id: string;
  category?: string | null;
  title: string;
  video_url?: string | null;
  duration_label?: string | null;
  technique_steps?: string | null;
  common_mistakes?: string | null;
  created_at?: string | null;
}

interface ParsedBulkVideo {
  category: string;
  target_component: string;
  title: string;
  video_url: string;
  duration_label: string;
  technique_steps: string;
  common_mistakes: string;
}

type DeleteTarget =
  | { kind: "single"; item: PracticeVideoRow }
  | { kind: "bulk"; ids: string[] }
  | null;

function getFittComponentLabel(key: string): string {
  const found = FITT_COMPONENT_OPTIONS.find((o) => o.key === key);
  return found ? found.label : "Umum (Semua Latihan)";
}

function getFittComponentShort(key: string): string {
  const found = FITT_COMPONENT_OPTIONS.find((o) => o.key === key);
  return found ? found.short : "Umum";
}

function normalizeFittComponentKey(raw: string): string {
  const clean = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  const exact = FITT_COMPONENT_OPTIONS.find(
    (o) =>
      o.key === clean ||
      o.short.toLowerCase().replace(/\s+/g, "_") === clean ||
      o.label.toLowerCase().includes(raw.trim().toLowerCase())
  );
  if (exact) return exact.key;
  if (clean.includes("60")) return "lari_60m";
  if (clean.includes("gantung") || clean.includes("siku")) return "gantung_siku";
  if (clean.includes("pull")) return "pull_up";
  if (clean.includes("sit")) return "sit_up";
  if (clean.includes("loncat") || clean.includes("jump")) return "loncat";
  if (clean.includes("1000")) return "lari_1000m";
  if (clean.includes("1200")) return "lari_1200m";
  return "umum";
}

function inferComponentFromVideo(v: PracticeVideoRow | null): string {
  const haystack = `${v?.category || ""} ${v?.title || ""}`.toLowerCase();
  if (
    haystack.includes("60m") ||
    haystack.includes("sprint") ||
    haystack.includes("kecepatan")
  ) {
    return "lari_60m";
  }
  if (haystack.includes("gantung") || haystack.includes("siku")) {
    return "gantung_siku";
  }
  if (haystack.includes("pull") || haystack.includes("palang")) {
    return "pull_up";
  }
  if (
    haystack.includes("sit") ||
    haystack.includes("perut") ||
    haystack.includes("core")
  ) {
    return "sit_up";
  }
  if (
    haystack.includes("loncat") ||
    haystack.includes("jump") ||
    haystack.includes("tungkai")
  ) {
    return "loncat";
  }
  if (haystack.includes("1000")) {
    return "lari_1000m";
  }
  if (
    haystack.includes("1200") ||
    haystack.includes("daya tahan") ||
    haystack.includes("aerobik")
  ) {
    return "lari_1200m";
  }
  return "umum";
}

function extractYouTubeId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const match = url
    .trim()
    .match(
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
    );
  return match && match[1] ? match[1] : null;
}

function isVideoComplete(v: PracticeVideoRow): boolean {
  return (
    String(v.video_url || "").trim().startsWith("http") &&
    String(v.technique_steps || "").trim() !== "" &&
    String(v.common_mistakes || "").trim() !== ""
  );
}

function parseBulkVideosText(rawText: string): ParsedBulkVideo[] {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ParsedBulkVideo[] = [];

  lines.forEach((line) => {
    const low = line.toLowerCase();
    if (
      low.startsWith("kategori\t") ||
      low.startsWith("kategori |") ||
      low.startsWith("judul\t")
    ) {
      return;
    }

    const delimiter = line.includes("\t")
      ? "\t"
      : line.includes("|")
      ? "|"
      : null;
    if (!delimiter) return;

    const cols = line
      .split(delimiter)
      .map((c) => c.trim())
      .filter((_, idx, arr) => {
        if (delimiter === "|" && (idx === 0 || idx === arr.length - 1)) {
          return arr[idx] !== "";
        }
        return true;
      });

    // Format 7 kolom: Kategori | Pos FITT | Judul | URL | Durasi | Langkah | Kesalahan
    if (cols.length >= 7) {
      parsed.push({
        category: cols[0] || "Daya Tahan",
        target_component: normalizeFittComponentKey(cols[1]),
        title: cols[2],
        video_url: cols[3],
        duration_label: cols[4] || "3-5 Menit",
        technique_steps: cols[5] || "Ikuti panduan gerakan pada video.",
        common_mistakes: cols[6] || "Hindari postur tubuh kaku dan terburu-buru.",
      });
    } else if (cols.length >= 4) {
      // Format ringkas 4-6 kolom: Kategori | Judul | URL | Durasi | [Langkah] | [Kesalahan]
      const title = cols[1];
      parsed.push({
        category: cols[0] || "Daya Tahan",
        target_component: inferComponentFromVideo({
          id: "",
          category: cols[0],
          title,
        }),
        title,
        video_url: cols[2],
        duration_label: cols[3] || "3-5 Menit",
        technique_steps: cols[4] || "Ikuti urutan gerakan sesuai demonstrasi video.",
        common_mistakes:
          cols[5] || "Hindari gerakan tergesa-gesa tanpa pemanasan.",
      });
    }
  });

  return parsed.filter((v) => v.title && v.video_url);
}

export default function PraktikPage() {
  const [mounted, setMounted] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setMounted(true);
  }, []);

  const staggerReveal = useCallback(
    (index: number) =>
      prefersReduced
        ? {
            initial: { opacity: 1, y: 0 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0 },
          }
        : {
            initial: { opacity: 0, y: 12 },
            animate: { opacity: 1, y: 0 },
            transition: {
              duration: 0.36,
              delay: Math.min(index, 7) * 0.04,
              ease: MOBILE_FLUID_EASE,
            },
          },
    [prefersReduced]
  );

  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland();

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [videos, setVideos] = useState<PracticeVideoRow[]>([]);
  const [componentMap, setComponentMap] = useState<Record<string, string>>({});
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Filter State
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [selectedComponentFilter, setSelectedComponentFilter] =
    useState<string>("all");
  const [completenessFilter, setCompletenessFilter] = useState<
    "all" | "complete" | "incomplete"
  >("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [gaugeTab, setGaugeTab] = useState<"fitt" | "lengkap">("fitt");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);

  // Multi-Select Bulk Action State
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [bulkActionDropdown, setBulkActionDropdown] = useState<
    "fitt" | "category" | null
  >(null);

  // Modal 1: Pratinjau Detail Video
  const [previewVideo, setPreviewVideo] = useState<PracticeVideoRow | null>(
    null
  );
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  // Modal 2: Tambah / Edit Video Praktik
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoForm, setVideoForm] = useState({
    category: "Daya Tahan",
    target_component: "umum",
    title: "",
    video_url: "",
    duration_label: "3-5 Menit",
    technique_steps: "",
    common_mistakes: "",
  });
  const [isSavingVideo, setIsSavingVideo] = useState(false);

  // Modal 3: Impor Banyak Video (Bulk Paste)
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState("");
  const [isSavingBulkImport, setIsSavingBulkImport] = useState(false);

  // Modal 4: Konfirmasi Hapus (Satuan / Massal)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCategoryDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCategoryDropdownOpen(false);
        setBulkActionDropdown(null);
        setPreviewVideo(null);
        setIsPreviewPlaying(false);
        setIsVideoModalOpen(false);
        if (!isSavingBulkImport) setIsBulkImportOpen(false);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDeleting, isSavingBulkImport]);

  const fetchAllPraktikCatalog = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [videosRes, mapSettingsRes] = await Promise.all([
          supabase
            .from("master_practice_videos")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("app_settings")
            .select("value")
            .eq("key", "video_component_map")
            .maybeSingle(),
        ]);

        if (videosRes.error) throw videosRes.error;
        const loadedVideos = (videosRes.data as PracticeVideoRow[]) || [];
        setVideos(loadedVideos);

        const rawMap = mapSettingsRes.data?.value;
        if (rawMap && typeof rawMap === "object" && !Array.isArray(rawMap)) {
          setComponentMap(rawMap as Record<string, string>);
        } else {
          setComponentMap({});
        }

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Katalog Video Diperbarui",
            `Berhasil memuat ${loadedVideos.length} video panduan pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu tekan Muat Ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Katalog Video", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchAllPraktikCatalog(false);
  }, [fetchAllPraktikCatalog]);

  const getResolvedComponent = useCallback(
    (v: PracticeVideoRow | null) => {
      if (v?.id && componentMap[v.id]) return componentMap[v.id];
      return inferComponentFromVideo(v);
    },
    [componentMap]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    videos.forEach((v) => {
      const cat = String(v.category || "").trim();
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [videos]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    videos.forEach((v) => {
      const cat = String(v.category || "Umum").trim();
      map[cat] = (map[cat] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [videos]);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const matchCat =
        selectedCategory === "Semua" ||
        String(v.category || "").trim() === selectedCategory;
      if (!matchCat) return false;

      if (selectedComponentFilter !== "all") {
        if (getResolvedComponent(v) !== selectedComponentFilter) return false;
      }

      if (completenessFilter === "complete" && !isVideoComplete(v)) {
        return false;
      }
      if (completenessFilter === "incomplete" && isVideoComplete(v)) {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        String(v.title || "").toLowerCase().includes(q) ||
        String(v.category || "").toLowerCase().includes(q) ||
        getFittComponentLabel(getResolvedComponent(v))
          .toLowerCase()
          .includes(q) ||
        String(v.technique_steps || "").toLowerCase().includes(q) ||
        String(v.common_mistakes || "").toLowerCase().includes(q)
      );
    });
  }, [
    videos,
    selectedCategory,
    selectedComponentFilter,
    completenessFilter,
    searchQuery,
    getResolvedComponent,
  ]);

  const completeVideosCount = useMemo(
    () => filteredVideos.filter(isVideoComplete).length,
    [filteredVideos]
  );

  const catalogCompletenessPct = useMemo(() => {
    if (filteredVideos.length === 0) return 0;
    return Math.round((completeVideosCount / filteredVideos.length) * 100);
  }, [completeVideosCount, filteredVideos.length]);

  const linkedFittComponentsCount = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      const comp = getResolvedComponent(v);
      if (comp && comp !== "umum") set.add(comp);
    });
    return set.size;
  }, [videos, getResolvedComponent]);

  const fittCoveragePct = Math.round((linkedFittComponentsCount / 7) * 100);

  // ========================================================================
  // HANDLERS CRUD SATUAN, DUPLIKAT, & BULK
  // ========================================================================
  const saveVideoComponentMapping = async (
    nextMap: Record<string, string>
  ) => {
    const { error } = await supabase.from("app_settings").upsert(
      [
        {
          key: "video_component_map",
          value: nextMap,
          description:
            "Pemetaan video panduan praktik ke komponen latihan 8 minggu (non-penilaian).",
          updated_at: new Date().toISOString(),
        },
      ],
      { onConflict: "key" }
    );
    if (error) throw error;
    setComponentMap(nextMap);
  };

  const openAddVideoModal = () => {
    setEditingVideoId(null);
    setVideoForm({
      category: selectedCategory !== "Semua" ? selectedCategory : "Daya Tahan",
      target_component:
        selectedComponentFilter !== "all" ? selectedComponentFilter : "umum",
      title: "",
      video_url: "",
      duration_label: "3-5 Menit",
      technique_steps: "",
      common_mistakes: "",
    });
    setIsVideoModalOpen(true);
  };

  const openEditVideoModal = (v: PracticeVideoRow, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingVideoId(v.id);
    setVideoForm({
      category: v.category || "Daya Tahan",
      target_component: getResolvedComponent(v),
      title: v.title || "",
      video_url: v.video_url || "",
      duration_label: v.duration_label || "3-5 Menit",
      technique_steps: v.technique_steps || "",
      common_mistakes: v.common_mistakes || "",
    });
    setIsVideoModalOpen(true);
  };

  const openDuplicateVideoModal = (
    v: PracticeVideoRow,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    setEditingVideoId(null);
    setVideoForm({
      category: v.category || "Daya Tahan",
      target_component: getResolvedComponent(v),
      title: `${v.title} (Salinan)`,
      video_url: v.video_url || "",
      duration_label: v.duration_label || "3-5 Menit",
      technique_steps: v.technique_steps || "",
      common_mistakes: v.common_mistakes || "",
    });
    setIsVideoModalOpen(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingVideo) return;
    if (!videoForm.title.trim()) {
      triggerDynamicIsland(
        "Judul Video Masih Kosong",
        "Isi judul video gerakan terlebih dahulu.",
        "error"
      );
      return;
    }

    setIsSavingVideo(true);
    try {
      const payload = {
        category: videoForm.category.trim(),
        title: videoForm.title.trim(),
        video_url: videoForm.video_url.trim(),
        duration_label: videoForm.duration_label.trim(),
        technique_steps: videoForm.technique_steps.trim(),
        common_mistakes: videoForm.common_mistakes.trim(),
      };

      let savedId = editingVideoId;

      if (editingVideoId) {
        const { error } = await supabase
          .from("master_practice_videos")
          .update(payload)
          .eq("id", editingVideoId);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from("master_practice_videos")
          .insert([payload])
          .select("id")
          .single();
        if (error) throw error;
        savedId = inserted?.id ? String(inserted.id) : null;
      }

      if (savedId) {
        const nextMap = {
          ...componentMap,
          [savedId]: videoForm.target_component || "umum",
        };
        await saveVideoComponentMapping(nextMap);
      }

      triggerDynamicIsland(
        editingVideoId
          ? "Video Panduan Diperbarui"
          : "Video Panduan Ditambahkan",
        `${payload.title} terhubung ke ${getFittComponentLabel(
          videoForm.target_component
        )}.`,
        "success"
      );
      setIsVideoModalOpen(false);
      await fetchAllPraktikCatalog(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Video", msg, "error");
    } finally {
      setIsSavingVideo(false);
    }
  };

  // Bulk Import Video Massal
  const bulkPreviewVideos = useMemo(
    () => parseBulkVideosText(bulkRawText),
    [bulkRawText]
  );

  const handleSaveBulkImport = async () => {
    if (bulkPreviewVideos.length === 0 || isSavingBulkImport) return;
    setIsSavingBulkImport(true);
    try {
      const rows = bulkPreviewVideos.map((v) => ({
        category: v.category,
        title: v.title,
        video_url: v.video_url,
        duration_label: v.duration_label,
        technique_steps: v.technique_steps,
        common_mistakes: v.common_mistakes,
      }));

      const { data: insertedRows, error } = await supabase
        .from("master_practice_videos")
        .insert(rows)
        .select("id");

      if (error) throw error;

      const nextMap = { ...componentMap };
      ((insertedRows as Array<{ id: string }> | null) || []).forEach(
        (row, idx) => {
          const comp = bulkPreviewVideos[idx]?.target_component || "umum";
          if (row.id) nextMap[row.id] = comp;
        }
      );
      await saveVideoComponentMapping(nextMap);

      setBulkRawText("");
      setIsBulkImportOpen(false);
      triggerDynamicIsland(
        "Impor Video Massal Berhasil",
        `${rows.length} video panduan berhasil ditambahkan dan dipetakan.`,
        "success"
      );
      await fetchAllPraktikCatalog(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan impor massal.";
      triggerDynamicIsland("Gagal Mengimpor Video", msg, "error");
    } finally {
      setIsSavingBulkImport(false);
    }
  };

  // Multi-Select Helpers & Bulk Update
  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllVisible = () => {
    const visibleIds = filteredVideos.map((v) => v.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : visibleIds);
  };

  const handleBulkAssignComponent = async (targetComp: string) => {
    if (selectedIds.length === 0 || isBulkUpdating) return;
    setIsBulkUpdating(true);
    try {
      const nextMap = { ...componentMap };
      selectedIds.forEach((id) => {
        nextMap[id] = targetComp;
      });
      await saveVideoComponentMapping(nextMap);
      setBulkActionDropdown(null);
      triggerDynamicIsland(
        "Pemetaan FITT Massal Tersimpan",
        `${selectedIds.length} video dihubungkan ke ${getFittComponentLabel(
          targetComp
        )}.`,
        "success"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui pemetaan.";
      triggerDynamicIsland("Gagal Memperbarui Massal", msg, "error");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkAssignCategory = async (targetCat: string) => {
    if (selectedIds.length === 0 || isBulkUpdating) return;
    setIsBulkUpdating(true);
    try {
      const { error } = await supabase
        .from("master_practice_videos")
        .update({ category: targetCat })
        .in("id", selectedIds);
      if (error) throw error;

      setBulkActionDropdown(null);
      triggerDynamicIsland(
        "Kategori Massal Diperbarui",
        `${selectedIds.length} video dipindahkan ke kategori ${targetCat}.`,
        "success"
      );
      await fetchAllPraktikCatalog(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memindahkan kategori.";
      triggerDynamicIsland("Gagal Memperbarui Massal", msg, "error");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  // Konfirmasi Hapus (Satuan atau Massal)
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "single") {
        const target = deleteTarget.item;
        const { error } = await supabase
          .from("master_practice_videos")
          .delete()
          .eq("id", target.id);
        if (error) throw error;

        if (componentMap[target.id]) {
          const nextMap = { ...componentMap };
          delete nextMap[target.id];
          await saveVideoComponentMapping(nextMap);
        }

        if (previewVideo?.id === target.id) {
          setPreviewVideo(null);
          setIsPreviewPlaying(false);
        }
        setSelectedIds((prev) => prev.filter((id) => id !== target.id));
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Video Panduan Dihapus",
          `"${target.title}" telah dihapus dari katalog.`,
          "info"
        );
      } else {
        const idsToDelete = deleteTarget.ids;
        const { error } = await supabase
          .from("master_practice_videos")
          .delete()
          .in("id", idsToDelete);
        if (error) throw error;

        const nextMap = { ...componentMap };
        let mapChanged = false;
        idsToDelete.forEach((id) => {
          if (nextMap[id]) {
            delete nextMap[id];
            mapChanged = true;
          }
        });
        if (mapChanged) await saveVideoComponentMapping(nextMap);

        setSelectedIds([]);
        setIsSelectMode(false);
        setDeleteTarget(null);
        triggerDynamicIsland(
          `${idsToDelete.length} Video Dihapus`,
          "Video terpilih berhasil dihapus permanen dari katalog.",
          "info"
        );
      }

      await fetchAllPraktikCatalog(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menghapus Video", msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyVideoUrl = async (url: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      triggerDynamicIsland(
        "Tautan Video Disalin",
        "URL YouTube siap dibagikan.",
        "success"
      );
    } catch {
      triggerDynamicIsland("Salin Tautan", url, "info");
    }
  };

  const handleExportCatalogCSV = () => {
    if (filteredVideos.length === 0) {
      triggerDynamicIsland(
        "Katalog Masih Kosong",
        "Tidak ada video panduan pada pilihan filter saat ini.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Katalog_Video_Panduan_EduFit_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "No",
          "Kategori Kebugaran",
          "Terhubung ke Latihan FITT",
          "Judul Video Panduan",
          "Estimasi Durasi",
          "Tautan Video",
          "Status Kelengkapan",
        ],
        ...filteredVideos.map((v, idx) => [
          idx + 1,
          v.category || "",
          getFittComponentLabel(getResolvedComponent(v)),
          v.title || "",
          v.duration_label || "",
          v.video_url || "",
          isVideoComplete(v) ? "Lengkap" : "Perlu Dilengkapi",
        ]),
      ]
    );
    triggerDynamicIsland(
      "Katalog Video Diunduh",
      `${filteredVideos.length} video panduan siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const maxCatVideos = Math.max(1, ...categoryBreakdown.map((b) => b.count));
  const activeGaugePct =
    gaugeTab === "fitt" ? fittCoveragePct : catalogCompletenessPct;
  const gaugeRadius = 50;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * gaugeCircumference;

  const previewYtId = previewVideo
    ? extractYouTubeId(previewVideo.video_url)
    : null;
  const formYtId = extractYouTubeId(videoForm.video_url);

  return (
    <div className="edufit-admin-theme w-full pt-1 pb-8 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="admin"
      />

      {/* ====================================================================
          ZONA 1: COMMAND HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Panduan Gerakan Praktik
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)]">
              <Video size={12.5} className="text-role-accent shrink-0" />
              <span>Pendamping Aplikasi Mobile (Bobot Rapor 0%)</span>
            </span>
            <button
              type="button"
              onClick={() => fetchAllPraktikCatalog(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] hover:border-[var(--role-accent-solid)] px-3 py-1 text-[11px] font-medium text-role-accent edufit-tabular disabled:opacity-50 cursor-pointer transition-colors"
            >
              <RefreshCw
                size={11.5}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl font-medium tracking-[-0.035em] leading-[1.06] break-words">
            Katalog Video &amp;{" "}
            <span className="text-role-accent">Teknik Gerakan</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : filteredVideos.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Video Aktif
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : `${linkedFittComponentsCount}/7`}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Pos FITT
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : Math.max(0, categories.length - 1)}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Kategori
            </div>
          </div>
        </div>
      </motion.div>

      {/* ERROR STATE INLINE */}
      {fetchError && (
        <div
          role="alert"
          className="mb-6 p-4 sm:p-5 rounded-[22px] badge-tint-rose flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-20"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold">
                Katalog Video Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAllPraktikCatalog(true)}
            className="h-10 px-4 rounded-full text-xs font-semibold bg-[#be3a34] hover:bg-[#9b2822] text-white inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer edufit-tactile"
          >
            <RefreshCw size={13.5} /> Coba Lagi
          </button>
        </div>
      )}

      {/* ====================================================================
          ZONA 2: 4 BAR TELEMETRI ASIMETRIS (SIGNATURE RALLYO PALETTE)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 items-end mb-6 relative z-10"
      >
        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Kategori Aktif</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              {selectedCategory === "Semua" ? "Semua" : "Terfilter"}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium tracking-tight truncate">
              {selectedCategory}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0 edufit-tabular">
              {isLoading ? "—" : `${filteredVideos.length} Video`}
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Tautan Guided Workout</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              7 Pos FITT
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading ? "—" : `${linkedFittComponentsCount}/7 Pos`}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0 edufit-tabular">
              {isLoading ? "—" : `${fittCoveragePct}%`}
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Kelengkapan Langkah &amp; Koreksi</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Standar Mobile
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${catalogCompletenessPct}%`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0 edufit-tabular">
              {isLoading
                ? "—"
                : `${completeVideosCount}/${filteredVideos.length} Lengkap`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsBulkImportOpen(true)}
          className="lg:col-span-2 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Impor Excel</span>
            <span className="text-role-accent font-semibold shrink-0">
              Massal
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-sm sm:text-base font-medium tracking-tight truncate">
              Tempel
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <ClipboardPaste size={14} />
            </span>
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO 3 KOLOM SEJAJAR
         ==================================================================== */}
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 mb-8 relative z-20 items-stretch"
        ref={categoryDropdownRef}
      >
        {/* BENTO 1: KELOLA KATALOG & FILTER */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                <SlidersHorizontal size={12.5} className="text-role-accent" />
                <span>Saring Video</span>
              </span>
              <button
                type="button"
                onClick={handleExportCatalogCSV}
                disabled={isLoading || filteredVideos.length === 0}
                className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
              >
                <Download size={12} /> Unduh CSV
              </button>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                Kelola Panduan Gerak
              </h2>
              <p className="text-xs sm:text-[13px] opacity-65 mt-1 leading-relaxed">
                Video yang ditautkan ke komponen FITT tampil otomatis di layar
                timer latihan pada aplikasi mobile.
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul gerakan atau teknik..."
                className="w-full h-10 pl-9 pr-8 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={isCategoryDropdownOpen}
                onClick={() =>
                  setIsCategoryDropdownOpen(!isCategoryDropdownOpen)
                }
                className={`w-full py-2.5 text-sm sm:text-base font-medium cursor-pointer flex items-center justify-between gap-2 text-left edufit-underline-select ${
                  isCategoryDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {selectedCategory === "Semua"
                    ? `Semua Kategori (${videos.length})`
                    : selectedCategory}
                </span>
                <ChevronDown
                  size={17}
                  className={`transition-transform opacity-60 shrink-0 ${
                    isCategoryDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isCategoryDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {categories.map((cat) => {
                      const cnt =
                        cat === "Semua"
                          ? videos.length
                          : videos.filter(
                              (v) => String(v.category || "").trim() === cat
                            ).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat);
                            setIsCategoryDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                            selectedCategory === cat
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          <span className="truncate">{cat}</span>
                          <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                            {cnt} Video
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setIsBulkImportOpen(true)}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <ClipboardPaste size={13.5} className="shrink-0" />
                <span className="truncate">Impor Banyak</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>

            <button
              type="button"
              onClick={openAddVideoModal}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Plus size={14} strokeWidth={2.4} className="shrink-0" />
                <span className="truncate">Tambah Video</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>
          </div>
        </motion.section>

        {/* BENTO 2: SEBARAN VIDEO PER KATEGORI */}
        <motion.section
          {...staggerReveal(3)}
          className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
              <BarChart3 size={13} className="text-[#c76d45] shrink-0" />
              <span className="truncate">Sebaran per Kategori</span>
            </div>
            {selectedCategory !== "Semua" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("Semua")}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : filteredVideos.length}
            </span>
            <span className="text-xs sm:text-sm font-medium opacity-65">
              {selectedCategory === "Semua"
                ? "Total Video Katalog"
                : `Video Kategori ${selectedCategory}`}
            </span>
          </div>

          <div className="edufit-card-primary !rounded-[20px] p-4 h-44 overflow-x-auto no-scrollbar">
            {isLoading ? (
              <div className="grid grid-cols-4 gap-3 items-end h-full px-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-full bg-[var(--ref-card-subtle)] animate-pulse mx-auto w-7"
                  />
                ))}
              </div>
            ) : categoryBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs opacity-55">
                Belum ada video panduan
              </div>
            ) : (
              <div
                className="grid gap-3 items-end h-full"
                style={{
                  gridTemplateColumns: `repeat(${categoryBreakdown.length}, minmax(48px, 1fr))`,
                }}
              >
                {categoryBreakdown.map((bar) => {
                  const pct =
                    bar.count <= 0
                      ? 8
                      : Math.max(
                          20,
                          Math.round((bar.count / maxCatVideos) * 100)
                        );
                  const isSel = selectedCategory === bar.name;
                  const isDimmed = selectedCategory !== "Semua" && !isSel;

                  return (
                    <button
                      key={bar.name}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(isSel ? "Semua" : bar.name)
                      }
                      className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group focus:outline-none min-w-0"
                      title={`${bar.name}: ${bar.count} Video`}
                    >
                      <span
                        className={`text-xs font-semibold edufit-tabular transition-opacity ${
                          isDimmed
                            ? "opacity-40"
                            : isSel
                            ? "text-[#c76d45] dark:text-[#df865e]"
                            : "opacity-80"
                        }`}
                      >
                        {bar.count}
                      </span>
                      <div className="w-7 flex-1 rounded-full chart-track-pill flex items-end overflow-hidden p-0.5">
                        <motion.div
                          initial={false}
                          animate={{
                            height: `${pct}%`,
                            opacity: isDimmed ? 0.35 : 1,
                          }}
                          transition={{
                            duration: prefersReduced ? 0 : 0.45,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className={`w-full rounded-full transition-colors ${
                            isSel
                              ? "bg-[#c76d45]"
                              : "bg-[#2c705c] group-hover:bg-[#c76d45]"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-medium truncate max-w-full ${
                          isSel
                            ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                            : "opacity-70"
                        }`}
                      >
                        {bar.name.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* BENTO 3: KESIAPAN PANDUAN (WARM RADIAL DIAL) */}
        <motion.section
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium min-w-0">
              <Activity size={13} className="text-role-accent shrink-0" />
              <span className="truncate">Kesiapan Panduan</span>
            </div>

            <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "fitt", label: "FITT" },
                  { key: "lengkap", label: "Lengkap" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setGaugeTab(t.key)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    gaugeTab === t.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative flex items-center justify-center">
              <svg
                className="w-32 h-32 sm:w-36 sm:h-36 -rotate-90"
                viewBox="0 0 128 128"
              >
                <defs>
                  <linearGradient
                    id="praktikDialWarm"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#F17C42" />
                    <stop offset="65%" stopColor="#C76D45" />
                    <stop offset="100%" stopColor="#F6C8A8" />
                  </linearGradient>
                  <linearGradient
                    id="praktikDialTeal"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#2C705C" />
                    <stop offset="100%" stopColor="#597A32" />
                  </linearGradient>
                </defs>
                <circle
                  cx="64"
                  cy="64"
                  r={gaugeRadius}
                  fill="none"
                  strokeWidth="10"
                  className="gauge-circle-track"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={gaugeRadius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  stroke={
                    gaugeTab === "fitt"
                      ? "url(#praktikDialWarm)"
                      : "url(#praktikDialTeal)"
                  }
                  strokeDasharray={gaugeCircumference}
                  initial={false}
                  animate={{
                    strokeDashoffset: isLoading
                      ? gaugeCircumference
                      : gaugeDashOffset,
                  }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.65,
                    ease: MOBILE_FLUID_EASE,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight leading-none">
                  {isLoading ? "—" : `${activeGaugePct}%`}
                </span>
                <span className="text-[10px] opacity-60 mt-1">
                  {gaugeTab === "fitt" ? "Pos FITT" : "Lengkap"}
                </span>
              </div>
            </div>

            <p className="text-xs opacity-65 text-center mt-2">
              {gaugeTab === "fitt"
                ? `${linkedFittComponentsCount} dari 7 komponen latihan FITT sudah memiliki video`
                : `${completeVideosCount} dari ${filteredVideos.length} video dilengkapi langkah & koreksi`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline text-center text-xs edufit-tabular">
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : `${linkedFittComponentsCount}/7`}
              </span>
              <span className="text-[11px] opacity-60">Pos FITT</span>
            </div>
            <div>
              <span className="font-semibold block text-role-accent">
                {isLoading ? "—" : completeVideosCount}
              </span>
              <span className="text-[11px] opacity-60">Siap Tayang</span>
            </div>
            <div>
              <span className="font-semibold block">0%</span>
              <span className="text-[11px] opacity-60">Bobot Nilai</span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 4: FILTER KOMPONEN FITT + KELENGKAPAN + MODE PILIH MASSAL
         ==================================================================== */}
      <div className="flex flex-col gap-3.5 mb-4 relative z-20">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1.5">
              Galeri Panduan Gerakan
            </span>
            <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
              Video Praktik ({filteredVideos.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-between lg:justify-end">
            {/* Filter Kelengkapan */}
            <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-card-primary !rounded-full">
              {(
                [
                  { k: "all", l: "Semua" },
                  { k: "complete", l: "Lengkap" },
                  { k: "incomplete", l: "Belum Lengkap" },
                ] as const
              ).map((st) => (
                <button
                  key={st.k}
                  type="button"
                  onClick={() => setCompletenessFilter(st.k)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-medium cursor-pointer transition-all ${
                    completenessFilter === st.k
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {st.l}
                </button>
              ))}
            </div>

            {/* Sakelar Mode Pilih Massal */}
            <button
              type="button"
              onClick={() => {
                setIsSelectMode((prev) => {
                  const next = !prev;
                  if (!next) {
                    setSelectedIds([]);
                    setBulkActionDropdown(null);
                  }
                  return next;
                });
              }}
              className={`h-9 px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer edufit-tactile ${
                isSelectMode
                  ? "bg-[var(--role-panel-bg)] text-[var(--role-panel-text)]"
                  : "edufit-card-primary !rounded-full"
              }`}
            >
              <CheckSquare size={13.5} />
              <span>{isSelectMode ? "Selesai Pilih" : "Pilih Massal"}</span>
            </button>
          </div>
        </div>

        {/* Baris Chip Komponen FITT */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 flex-1">
            <button
              type="button"
              onClick={() => setSelectedComponentFilter("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedComponentFilter === "all"
                  ? "seg-btn-active font-semibold shadow-2xs"
                  : "edufit-card-primary !rounded-full opacity-80 hover:opacity-100"
              }`}
            >
              Semua Latihan
            </button>
            {FITT_COMPONENT_OPTIONS.filter((o) => o.key !== "umum").map(
              (opt) => {
                const active = selectedComponentFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      setSelectedComponentFilter(active ? "all" : opt.key)
                    }
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "edufit-card-primary !rounded-full opacity-80 hover:opacity-100"
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              }
            )}
          </div>

          {(selectedCategory !== "Semua" ||
            selectedComponentFilter !== "all" ||
            completenessFilter !== "all" ||
            searchQuery.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("Semua");
                setSelectedComponentFilter("all");
                setCompletenessFilter("all");
                setSearchQuery("");
              }}
              className="h-8 px-3.5 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer shrink-0 edufit-tactile"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* BULK ACTION BAR (MUNCUL SAAT MODE PILIH MASSAL AKTIF) */}
        <AnimatePresence>
          {isSelectMode && (
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="p-3.5 sm:p-4 rounded-[20px] telemetry-bar-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-30"
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleSelectAllVisible}
                  className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                >
                  {selectedIds.length === filteredVideos.length &&
                  filteredVideos.length > 0
                    ? "Batal Semua"
                    : `Pilih Semua (${filteredVideos.length})`}
                </button>
                <span className="text-xs font-medium text-[#f6c8a8] edufit-tabular">
                  {selectedIds.length} video dipilih
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Dropdown Ubah Pos FITT Massal */}
                <div className="relative">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0 || isBulkUpdating}
                    onClick={() =>
                      setBulkActionDropdown(
                        bulkActionDropdown === "fitt" ? null : "fitt"
                      )
                    }
                    className="h-9 px-3.5 rounded-full bg-white text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <Link2 size={13} />
                    <span>Pindah Pos FITT</span>
                    <ChevronDown size={13} />
                  </button>

                  {bulkActionDropdown === "fitt" && (
                    <div className="absolute right-0 top-full mt-2 w-52 rounded-[18px] p-1.5 shadow-2xl z-50 edufit-dropdown-menu">
                      {FITT_COMPONENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => handleBulkAssignComponent(opt.key)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dropdown Ubah Kategori Massal */}
                <div className="relative">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0 || isBulkUpdating}
                    onClick={() =>
                      setBulkActionDropdown(
                        bulkActionDropdown === "category" ? null : "category"
                      )
                    }
                    className="h-9 px-3.5 rounded-full bg-[#2c705c] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <span>Ubah Kategori</span>
                    <ChevronDown size={13} />
                  </button>

                  {bulkActionDropdown === "category" && (
                    <div className="absolute right-0 top-full mt-2 w-44 rounded-[18px] p-1.5 shadow-2xl z-50 edufit-dropdown-menu">
                      {PRESET_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => handleBulkAssignCategory(cat)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hapus Massal */}
                <button
                  type="button"
                  disabled={selectedIds.length === 0 || isBulkUpdating}
                  onClick={() =>
                    setDeleteTarget({ kind: "bulk", ids: [...selectedIds] })
                  }
                  className="h-9 px-3.5 rounded-full bg-[#be3a34] hover:bg-[#9b2822] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                >
                  <Trash2 size={13} />
                  <span>Hapus ({selectedIds.length})</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ====================================================================
          ZONA 5: GRID KARTU VIDEO 16:9 (BEBAS BIRU HARDCODE)
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 relative z-10">
        {isLoading ? (
          [0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[310px] rounded-[24px] animate-pulse edufit-surface-subtle"
            />
          ))
        ) : filteredVideos.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 p-10 text-center rounded-[24px] border border-dashed border-hairline space-y-3">
            <Video className="w-9 h-9 mx-auto opacity-45" />
            <p className="text-sm opacity-65">
              Belum ada video panduan pada pilihan kategori atau latihan ini.
            </p>
            <button
              type="button"
              onClick={openAddVideoModal}
              className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Plus size={14} /> Tambah Video Panduan
            </button>
          </div>
        ) : (
          filteredVideos.map((v, index) => {
            const hasValidUrl = Boolean(
              v.video_url && String(v.video_url).trim().startsWith("http")
            );
            const ytId = extractYouTubeId(v.video_url);
            const compKey = getResolvedComponent(v);
            const compLabel = getFittComponentShort(compKey);
            const complete = isVideoComplete(v);
            const isSelected = selectedIds.includes(v.id);

            return (
              <motion.article
                key={v.id}
                {...staggerReveal(index % 6)}
                onClick={() => {
                  if (isSelectMode) {
                    toggleSelectId(v.id);
                    return;
                  }
                  setPreviewVideo(v);
                  setIsPreviewPlaying(false);
                }}
                className={`edufit-card-primary overflow-hidden flex flex-col justify-between group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 ${
                  isSelected ? "bento-showcase-selected" : ""
                }`}
              >
                <div>
                  <div className="relative aspect-video w-full bg-[#181918] overflow-hidden">
                    {ytId ? (
                      <img
                        src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                        alt={v.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#111111] via-[#1f2924] to-[#2c705c] flex items-center justify-center">
                        <Video size={32} className="text-white/40" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 z-10">
                      <div className="flex items-center gap-1.5">
                        {isSelectMode && (
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-sm ${
                              isSelected
                                ? "bg-[#2c705c] text-white"
                                : "bg-black/65 text-white/80"
                            }`}
                          >
                            {isSelected ? (
                              <Check size={14} strokeWidth={2.5} />
                            ) : (
                              <Square size={13} />
                            )}
                          </span>
                        )}
                        <span className="px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-black/65 text-white border border-white/20 backdrop-blur-sm">
                          {v.category || "Umum"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => openDuplicateVideoModal(v, e)}
                          className="w-8 h-8 rounded-full bg-black/60 hover:bg-[#2c705c] text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                          title="Duplikat Video"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => openEditVideoModal(v, e)}
                          className="w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                          title="Ubah Video"
                        >
                          <Edit3 size={12.5} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ kind: "single", item: v });
                          }}
                          className="w-8 h-8 rounded-full bg-[#be3a34]/90 hover:bg-[#be3a34] text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                          title="Hapus Video"
                        >
                          <Trash2 size={12.5} />
                        </button>
                      </div>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="w-12 h-12 rounded-full bg-white/95 text-[#111111] flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-[#c76d45] group-hover:text-white transition-all duration-200">
                        <Play size={18} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#2c705c]/95 text-white inline-flex items-center gap-1 backdrop-blur-sm">
                        <Link2 size={10} /> {compLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium edufit-tabular bg-black/75 text-white backdrop-blur-sm">
                        {v.duration_label || "3-5 Mnt"}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5">
                    <h4 className="text-base font-medium tracking-[-0.015em] leading-snug mb-1.5 line-clamp-2">
                      {v.title}
                    </h4>
                    <p className="text-xs opacity-70 line-clamp-2 leading-relaxed">
                      {v.technique_steps ||
                        "Ketuk kartu untuk melihat panduan teknik gerakan."}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline text-xs">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium ${
                        complete ? "badge-tint-emerald" : "badge-tint-amber"
                      }`}
                    >
                      {complete ? "Panduan Lengkap" : "Perlu Dilengkapi"}
                    </span>

                    <div className="flex items-center gap-2">
                      {hasValidUrl && (
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyVideoUrl(v.video_url || "", e)
                          }
                          className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer"
                          title="Salin Tautan YouTube"
                        >
                          Salin URL
                        </button>
                      )}
                      <span className="font-medium text-role-accent inline-flex items-center gap-1">
                        Putar <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>

      {/* ====================================================================
          MODAL 1: PRATINJAU VIDEO & PANDUAN GERAKAN
         ==================================================================== */}
      <AnimatePresence>
        {previewVideo && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => {
                setPreviewVideo(null);
                setIsPreviewPlaying(false);
              }}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => {
                  setPreviewVideo(null);
                  setIsPreviewPlaying(false);
                }}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-1.5 pr-12">
                <span className="text-xs font-semibold text-role-accent">
                  {previewVideo.category} · {previewVideo.duration_label}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium badge-tint-amber inline-flex items-center gap-1">
                  <Dumbbell size={11} />{" "}
                  {getFittComponentLabel(getResolvedComponent(previewVideo))}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-4 pr-10 break-words">
                {previewVideo.title}
              </h2>

              <div className="space-y-4">
                {previewYtId && (
                  <div className="rounded-[20px] overflow-hidden bg-black aspect-video relative">
                    {isPreviewPlaying ? (
                      <iframe
                        src={`https://www.youtube.com/embed/${previewYtId}?autoplay=1`}
                        title={previewVideo.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsPreviewPlaying(true)}
                        className="w-full h-full relative cursor-pointer group block"
                      >
                        <img
                          src={`https://img.youtube.com/vi/${previewYtId}/hqdefault.jpg`}
                          alt={previewVideo.title}
                          className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <span className="w-14 h-14 rounded-full bg-[#c76d45] text-white flex items-center justify-center shadow-xl">
                            <Play size={22} fill="currentColor" />
                          </span>
                        </div>
                      </button>
                    )}
                  </div>
                )}

                <div className="p-4 rounded-[20px] edufit-surface-subtle">
                  <span className="text-xs font-semibold text-role-accent block mb-1.5">
                    Langkah Gerakan yang Benar
                  </span>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words">
                    {previewVideo.technique_steps}
                  </p>
                </div>

                <div className="p-4 rounded-[20px] badge-tint-rose">
                  <span className="text-xs font-semibold block mb-1.5">
                    Kesalahan Umum yang Harus Dihindari
                  </span>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words">
                    {previewVideo.common_mistakes}
                  </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const target = previewVideo;
                        setPreviewVideo(null);
                        setIsPreviewPlaying(false);
                        openEditVideoModal(target);
                      }}
                      className="flex-1 sm:flex-none h-11 px-5 rounded-full text-xs font-medium cursor-pointer edufit-surface-subtle text-center edufit-tactile"
                    >
                      Ubah Panduan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = previewVideo;
                        setPreviewVideo(null);
                        setIsPreviewPlaying(false);
                        openDuplicateVideoModal(target);
                      }}
                      className="h-11 px-4 rounded-full text-xs font-medium cursor-pointer edufit-surface-subtle inline-flex items-center justify-center gap-1.5 edufit-tactile"
                    >
                      <Copy size={13} /> Duplikat
                    </button>
                  </div>

                  {previewVideo.video_url && (
                    <a
                      href={previewVideo.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="h-11 px-5 text-xs font-medium flex items-center justify-center gap-2 shadow-sm btn-role-primary edufit-tactile"
                    >
                      <ArrowUpRight size={15} /> Buka YouTube
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: TAMBAH / UBAH VIDEO PANDUAN (+ LIVE YOUTUBE THUMBNAIL)
         ==================================================================== */}
      <AnimatePresence>
        {isVideoModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsVideoModalOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsVideoModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Panduan Gerakan (Tidak Masuk Penilaian)
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {editingVideoId
                  ? "Ubah Video Panduan"
                  : "Tambah Video Panduan"}
              </h2>

              <form onSubmit={handleSaveVideo} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Kategori Kebugaran
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {PRESET_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setVideoForm({ ...videoForm, category: cat })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                          videoForm.category === cat
                            ? "seg-btn-active font-semibold"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      required
                      type="text"
                      value={videoForm.category}
                      onChange={(e) =>
                        setVideoForm({ ...videoForm, category: e.target.value })
                      }
                      placeholder="Kategori (mis. Daya Tahan)"
                      className="px-3.5 py-2.5 rounded-[16px] text-xs sm:text-sm font-medium focus:outline-none edufit-surface-subtle"
                    />
                    <input
                      required
                      type="text"
                      value={videoForm.duration_label}
                      onChange={(e) =>
                        setVideoForm({
                          ...videoForm,
                          duration_label: e.target.value,
                        })
                      }
                      placeholder="Durasi (mis. 3-5 Menit)"
                      className="px-3.5 py-2.5 rounded-[16px] text-xs sm:text-sm font-medium edufit-tabular focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Hubungkan ke Latihan 8 Minggu (Guided Workout)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {FITT_COMPONENT_OPTIONS.map((opt) => {
                      const active = videoForm.target_component === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            setVideoForm({
                              ...videoForm,
                              target_component: opt.key,
                            })
                          }
                          className={`px-3 py-2 rounded-full text-[11px] font-medium text-center transition-all cursor-pointer truncate ${
                            active
                              ? "seg-btn-active font-semibold shadow-2xs"
                              : "edufit-surface-subtle opacity-80 hover:opacity-100"
                          }`}
                          title={opt.label}
                        >
                          {opt.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Judul Video Demonstrasi
                  </label>
                  <input
                    required
                    type="text"
                    value={videoForm.title}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, title: e.target.value })
                    }
                    placeholder="Contoh: Teknik Lari Interval & Pengaturan Napas"
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-medium opacity-70 block">
                    Tautan Video (YouTube)
                  </label>
                  <input
                    required
                    type="url"
                    value={videoForm.video_url}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, video_url: e.target.value })
                    }
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm focus:outline-none edufit-surface-subtle"
                  />

                  {/* Live Thumbnail Preview Verification */}
                  {videoForm.video_url.trim() !== "" && (
                    <div className="p-2.5 rounded-[16px] edufit-surface-subtle flex items-center gap-3">
                      {formYtId ? (
                        <>
                          <img
                            src={`https://img.youtube.com/vi/${formYtId}/mqdefault.jpg`}
                            alt="Pratinjau YouTube"
                            className="w-24 h-14 rounded-xl object-cover shrink-0 bg-black"
                          />
                          <div className="min-w-0">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium badge-tint-emerald inline-block">
                              YouTube ID Valid: {formYtId}
                            </span>
                            <p className="text-[11px] opacity-70 mt-1 truncate">
                              Thumbnail &amp; pemutar otomatis siap di aplikasi
                              mobile.
                            </p>
                          </div>
                        </>
                      ) : (
                        <div className="text-xs opacity-75 px-1">
                          Tautan non-YouTube terdeteksi (akan dibuka sebagai
                          tautan eksternal).
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Langkah-Langkah Gerakan yang Benar
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={videoForm.technique_steps}
                    onChange={(e) =>
                      setVideoForm({
                        ...videoForm,
                        technique_steps: e.target.value,
                      })
                    }
                    placeholder="Tuliskan urutan gerakan yang benar agar mudah diikuti..."
                    className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm focus:outline-none resize-y edufit-surface-subtle"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Kesalahan Umum yang Harus Dihindari
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={videoForm.common_mistakes}
                    onChange={(e) =>
                      setVideoForm({
                        ...videoForm,
                        common_mistakes: e.target.value,
                      })
                    }
                    placeholder="Tuliskan postur atau kesalahan yang sering terjadi..."
                    className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm focus:outline-none resize-y edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingVideo}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSavingVideo ? "Menyimpan..." : "Simpan Video Panduan"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: IMPOR BANYAK VIDEO (BULK PASTE EXCEL)
         ==================================================================== */}
      <AnimatePresence>
        {isBulkImportOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingBulkImport && setIsBulkImportOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal space-y-4"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <button
                type="button"
                disabled={isSavingBulkImport}
                onClick={() => setIsBulkImportOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Impor Cepat dari Excel / Spreadsheet
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  Tempel Banyak Video Sekaligus
                </h2>
                <p className="text-xs opacity-70 mt-1 leading-relaxed">
                  Pisahkan kolom dengan Tab atau tanda <strong>|</strong>. Urutan
                  7 kolom:
                  <br />
                  <span className="font-semibold text-role-accent">
                    Kategori | Pos FITT | Judul | URL YouTube | Durasi | Langkah
                    | Kesalahan
                  </span>
                </p>
              </div>

              <textarea
                rows={7}
                value={bulkRawText}
                onChange={(e) => setBulkRawText(e.target.value)}
                placeholder={`Kecepatan | lari_60m | Teknik Start Berdiri 60m | https://youtu.be/dQw4w9WgXcQ | 4 Menit | Condongkan badan ke depan saat aba-aba | Badan kaku saat tolakan`}
                className="w-full p-3.5 rounded-[18px] text-xs leading-relaxed outline-none edufit-surface-subtle"
              />

              <div className="p-3.5 rounded-[18px] edufit-surface-subtle flex items-center justify-between gap-2 text-xs">
                <span>Video valid terdeteksi siap disimpan:</span>
                <span className="px-3 py-1 rounded-full edufit-tabular font-semibold badge-tint-role">
                  {bulkPreviewVideos.length} Video
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSavingBulkImport}
                  onClick={() => setIsBulkImportOpen(false)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={
                    bulkPreviewVideos.length === 0 || isSavingBulkImport
                  }
                  onClick={handleSaveBulkImport}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-45 edufit-tactile"
                >
                  {isSavingBulkImport
                    ? "Menyimpan..."
                    : `Simpan ${bulkPreviewVideos.length} Video`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: KONFIRMASI HAPUS (SATUAN ATAU MASSAL)
         ==================================================================== */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="edufit-admin-theme fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isDeleting && setDeleteTarget(null)}
            />
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 28, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: 20, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 space-y-4 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center badge-tint-rose shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-rose-accent block">
                  {deleteTarget.kind === "single"
                    ? deleteTarget.item.category || "Video Panduan"
                    : "Penghapusan Massal"}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  {deleteTarget.kind === "single"
                    ? "Hapus Video Panduan?"
                    : `Hapus ${deleteTarget.ids.length} Video Terpilih?`}
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed break-words">
                  {deleteTarget.kind === "single"
                    ? `Video "${deleteTarget.item.title}" akan dihapus permanen dari katalog panduan.`
                    : `Sebanyak ${deleteTarget.ids.length} video terpilih beserta pemetaan Pos FITT-nya akan dihapus permanen.`}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-[#be3a34] hover:bg-[#9b2822] text-white shadow-md disabled:opacity-50 edufit-tactile"
                >
                  {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}