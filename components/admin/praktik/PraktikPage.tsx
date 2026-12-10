"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { downloadCsvFile, isFittWorkoutLog } from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  Download,
  Dumbbell,
  Edit3,
  Layers,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Video,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const staggerReveal = (index: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.42,
    delay: Math.min(index, 8) * 0.045,
    ease: MOBILE_FLUID_EASE,
  },
});

const PRESET_CATEGORIES = [
  "Daya Tahan",
  "Kekuatan",
  "Kelincahan",
  "Kelenturan",
  "Kecepatan",
  "Koordinasi",
];

// Pemetaan ke 7 komponen resmi Program Latihan 8 Minggu (Guided Workout)
const FITT_COMPONENT_OPTIONS = [
  { key: "umum", label: "Umum (Semua Latihan)" },
  { key: "lari_60m", label: "Lari 60m (Kecepatan)" },
  { key: "pull_up", label: "Pull-Up (Putra)" },
  { key: "gantung_siku", label: "Gantung Siku (Putri)" },
  { key: "sit_up", label: "Sit-Up (Otot Perut)" },
  { key: "loncat", label: "Loncat Tegak (Tungkai)" },
  { key: "lari_1200m", label: "Lari 1.200m (Putra)" },
  { key: "lari_1000m", label: "Lari 1.000m (Putri)" },
];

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

interface PracticeLogRow {
  id: string;
  student_id?: string | null;
  unit_name?: string | null;
  slot_code?: string | null;
  algorithm_id?: string | null;
  teacher_note?: string | null;
  created_at?: string | null;
}

function getFittComponentLabel(key: string): string {
  const found = FITT_COMPONENT_OPTIONS.find((o) => o.key === key);
  return found ? found.label : "Umum (Semua Latihan)";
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

export default function PraktikPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland();

  const [isLoading, setIsLoading] = useState(true);
  const [videos, setVideos] = useState<PracticeVideoRow[]>([]);
  const [practiceLogs, setPracticeLogs] = useState<PracticeLogRow[]>([]);
  const [componentMap, setComponentMap] = useState<Record<string, string>>({});
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [selectedComponentFilter, setSelectedComponentFilter] =
    useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);

  // Modal Pratinjau Detail Video
  const [previewVideo, setPreviewVideo] = useState<PracticeVideoRow | null>(
    null
  );
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  // Modal Tambah / Edit Video Praktik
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

  // Modal Konfirmasi Hapus Video
  const [deleteTarget, setDeleteTarget] = useState<PracticeVideoRow | null>(
    null
  );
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
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchAllPraktikCatalog = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const [videosRes, practicesRes, mapSettingsRes] = await Promise.all([
          supabase
            .from("master_practice_videos")
            .select("*")
            .order("created_at", { ascending: true }),
          supabase
            .from("optional_practices")
            .select(
              "id, student_id, unit_name, slot_code, algorithm_id, teacher_note, created_at"
            ),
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

        const cleanLogs = (
          (practicesRes.data as PracticeLogRow[]) || []
        ).filter((op) => {
          const uName = String(op.unit_name || "").trim();
          return uName !== "" && !isFittWorkoutLog(op);
        });
        setPracticeLogs(cleanLogs);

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

  const logsCountByVideoTitle = useMemo(() => {
    const map: Record<string, number> = {};
    practiceLogs.forEach((log) => {
      const uName = String(log.unit_name || "")
        .trim()
        .toLowerCase();
      if (!uName) return;
      map[uName] = (map[uName] || 0) + 1;
    });
    return map;
  }, [practiceLogs]);

  const getVideoEngagementCount = useCallback(
    (title: string) => {
      const clean = String(title || "")
        .trim()
        .toLowerCase();
      if (!clean) return 0;
      if (logsCountByVideoTitle[clean]) return logsCountByVideoTitle[clean];
      let sum = 0;
      Object.entries(logsCountByVideoTitle).forEach(([k, cnt]) => {
        if (k.includes(clean) || clean.includes(k)) sum += cnt;
      });
      return sum;
    },
    [logsCountByVideoTitle]
  );

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { videos: number; logs: number }> = {};
    videos.forEach((v) => {
      const cat = String(v.category || "Umum").trim();
      if (!map[cat]) map[cat] = { videos: 0, logs: 0 };
      map[cat].videos += 1;
      map[cat].logs += getVideoEngagementCount(v.title);
    });
    return Object.entries(map).map(([name, stat]) => ({
      name,
      videos: stat.videos,
      logs: stat.logs,
    }));
  }, [videos, getVideoEngagementCount]);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const matchCat =
        selectedCategory === "Semua" ||
        String(v.category || "").trim() === selectedCategory;
      if (!matchCat) return false;

      if (selectedComponentFilter !== "all") {
        if (getResolvedComponent(v) !== selectedComponentFilter) return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        String(v.title || "")
          .toLowerCase()
          .includes(q) ||
        String(v.category || "")
          .toLowerCase()
          .includes(q) ||
        getFittComponentLabel(getResolvedComponent(v))
          .toLowerCase()
          .includes(q) ||
        String(v.technique_steps || "")
          .toLowerCase()
          .includes(q) ||
        String(v.common_mistakes || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [
    videos,
    selectedCategory,
    selectedComponentFilter,
    searchQuery,
    getResolvedComponent,
  ]);

  const catalogCompletenessPct = useMemo(() => {
    if (filteredVideos.length === 0) return 0;
    const completeCount = filteredVideos.filter(
      (v) =>
        String(v.video_url || "").trim() !== "" &&
        String(v.technique_steps || "").trim() !== "" &&
        String(v.common_mistakes || "").trim() !== ""
    ).length;
    return Math.round((completeCount / filteredVideos.length) * 100);
  }, [filteredVideos]);

  const linkedFittComponentsCount = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      const comp = getResolvedComponent(v);
      if (comp && comp !== "umum") set.add(comp);
    });
    return set.size;
  }, [videos, getResolvedComponent]);

  const fittCoveragePct = Math.round((linkedFittComponentsCount / 7) * 100);

  const scopedLogsCount = useMemo(() => {
    if (
      selectedCategory === "Semua" &&
      selectedComponentFilter === "all" &&
      !searchQuery.trim()
    ) {
      return practiceLogs.length;
    }
    return filteredVideos.reduce(
      (acc, v) => acc + getVideoEngagementCount(v.title),
      0
    );
  }, [
    filteredVideos,
    practiceLogs.length,
    selectedCategory,
    selectedComponentFilter,
    searchQuery,
    getVideoEngagementCount,
  ]);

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

  const handleConfirmDeleteVideo = async () => {
    if (!deleteTarget?.id || isDeleting) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("master_practice_videos")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;

      if (componentMap[deleteTarget.id]) {
        const nextMap = { ...componentMap };
        delete nextMap[deleteTarget.id];
        await saveVideoComponentMapping(nextMap);
      }

      const deletedTitle = deleteTarget.title;
      if (previewVideo?.id === deleteTarget.id) {
        setPreviewVideo(null);
        setIsPreviewPlaying(false);
      }
      setDeleteTarget(null);
      triggerDynamicIsland(
        "Video Panduan Dihapus",
        `"${deletedTitle}" telah dihapus dari katalog siswa.`,
        "info"
      );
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
          "Catatan Latihan Siswa",
        ],
        ...filteredVideos.map((v, idx) => [
          idx + 1,
          v.category || "",
          getFittComponentLabel(getResolvedComponent(v)),
          v.title || "",
          v.duration_label || "",
          v.video_url || "",
          getVideoEngagementCount(v.title),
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

  const maxCatVideos = Math.max(1, ...categoryBreakdown.map((b) => b.videos));
  const previewYtId = previewVideo
    ? extractYouTubeId(previewVideo.video_url)
    : null;

  return (
    <div className="edufit-admin-theme w-full pt-1 pb-8 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="admin"
      />

      {/* ZONA 1: COMMAND HEADER & 3 ANGKA UTAMA */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium mb-2 opacity-75">
            <span className="font-semibold text-role-accent">
              Panduan Gerakan Praktik
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5">
              <Video size={13.5} className="text-role-accent shrink-0" />
              <span>Pendamping Latihan Siswa (Bobot Rapor 0%)</span>
            </span>
            <span className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => fetchAllPraktikCatalog(true)}
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw
                size={12}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl font-light tracking-tight leading-[1.1] break-words">
            Katalog Video &amp;{" "}
            <span className="font-semibold">Teknik Gerakan</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : filteredVideos.length}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Video Aktif
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : `${linkedFittComponentsCount}/7`}
            </div>
            <div className="text-xs font-medium opacity-65 mt-2">
              Pos FITT Terhubung
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : scopedLogsCount}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Catatan Siswa
            </div>
          </div>
        </div>
      </motion.div>

      {/* ZONA 2: FILTER TERPADU + ANALITIK KATALOG (SPLIT ASIMETRIS 8:4) */}
      <div
        className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-7 relative z-20 items-stretch"
        ref={categoryDropdownRef}
      >
        <motion.section
          {...staggerReveal(1)}
          className="xl:col-span-8 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-5 overflow-visible"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75 shrink-0">
                <SlidersHorizontal size={14} className="text-role-accent" />
                <span>Saring:</span>
              </div>

              <div className="relative sm:w-52 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setIsCategoryDropdownOpen(!isCategoryDropdownOpen)
                  }
                  className="w-full h-9 px-3.5 rounded-full text-xs font-semibold flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                >
                  <span className="truncate">
                    {selectedCategory === "Semua"
                      ? `Semua Kategori (${videos.length})`
                      : selectedCategory}
                  </span>
                  <ChevronDown
                    size={15}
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
                          <div
                            key={cat}
                            onClick={() => {
                              setSelectedCategory(cat);
                              setIsCategoryDropdownOpen(false);
                            }}
                            className={`px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                              selectedCategory === cat
                                ? "text-role-accent font-semibold"
                                : ""
                            }`}
                          >
                            <span className="truncate">{cat}</span>
                            <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                              {cnt} Video
                            </span>
                          </div>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul gerakan, teknik, atau komponen..."
                  className="w-full h-9 pl-9 pr-8 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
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
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openAddVideoModal}
                className="h-9 px-4 rounded-full text-xs font-semibold btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Plus size={14} strokeWidth={2.5} /> Tambah Video
              </button>
              <button
                type="button"
                onClick={handleExportCatalogCSV}
                className="h-9 px-3.5 rounded-full text-xs font-semibold edufit-surface-subtle inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Download size={13.5} /> CSV
              </button>
            </div>
          </div>

          {/* Distribusi Kategori */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Layers size={14} className="text-role-accent" />
                <span>Sebaran Video per Kategori Kebugaran</span>
              </div>
              {selectedCategory !== "Semua" ? (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("Semua")}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold badge-tint-rose cursor-pointer"
                >
                  Reset Kategori
                </button>
              ) : (
                <span className="text-xs opacity-65 edufit-tabular">
                  {Math.max(0, categories.length - 1)} Kategori Aktif
                </span>
              )}
            </div>

            <div className="h-40 px-3.5 py-3 rounded-2xl bg-[var(--ref-card-subtle)] overflow-x-auto no-scrollbar">
              <div
                className="grid gap-3 items-end h-full"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(
                    1,
                    categoryBreakdown.length
                  )}, minmax(52px, 1fr))`,
                }}
              >
                {categoryBreakdown.length === 0 ? (
                  <div className="col-span-full h-full flex items-center justify-center text-xs opacity-55">
                    Belum ada sebaran kategori
                  </div>
                ) : (
                  categoryBreakdown.map((bar) => {
                    const heightPct =
                      bar.videos <= 0
                        ? 8
                        : Math.max(
                            16,
                            Math.round((bar.videos / maxCatVideos) * 100)
                          );
                    const hasFilter = selectedCategory !== "Semua";
                    const isSelected = selectedCategory === bar.name;
                    return (
                      <button
                        key={bar.name}
                        type="button"
                        onClick={() =>
                          setSelectedCategory(isSelected ? "Semua" : bar.name)
                        }
                        className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer focus:outline-none min-w-0"
                        title={`${bar.name}: ${bar.videos} Video · ${bar.logs} Catatan`}
                      >
                        <span
                          className={`text-[10.5px] font-semibold edufit-tabular ${
                            isSelected ? "text-role-accent" : "opacity-75"
                          }`}
                        >
                          {bar.videos}
                        </span>
                        <div className="w-7 flex-1 rounded-xl flex items-end overflow-hidden p-0.5 bg-black/5 dark:bg-white/8">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${heightPct}%` }}
                            transition={{
                              duration: 0.45,
                              ease: MOBILE_FLUID_EASE,
                            }}
                            className={`w-full rounded-lg transition-colors ${
                              isSelected
                                ? "chart-fill-role"
                                : hasFilter
                                ? "bg-black/15 dark:bg-white/15"
                                : "bg-[var(--role-accent-solid)]/45"
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[10.5px] font-medium truncate max-w-full ${
                            isSelected
                              ? "text-role-accent font-semibold"
                              : "opacity-70"
                          }`}
                        >
                          {bar.name.split(" ")[0]}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Kanan (4 Kolom): Kesiapan Tautan Guided Workout & Kelengkapan */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-role-accent mb-1">
              <Activity size={14} />
              <span>Kesiapan Panduan Mobile</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              Cakupan Komponen FITT
            </h2>
            <p className="text-xs opacity-65 mt-0.5 leading-relaxed">
              Video yang ditautkan ke komponen FITT tampil otomatis di layar
              timer latihan HP siswa.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Tautan Komponen FITT</span>
                <span className="edufit-tabular text-role-accent">
                  {linkedFittComponentsCount}/7 Pos ({fittCoveragePct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full chart-fill-role rounded-full transition-all duration-500"
                  style={{ width: `${fittCoveragePct}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Kelengkapan Langkah &amp; Koreksi</span>
                <span className="edufit-tabular text-emerald-accent">
                  {catalogCompletenessPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full chart-fill-emerald rounded-full transition-all duration-500"
                  style={{ width: `${catalogCompletenessPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs opacity-75">
            <span>Bobot Nilai Rapor</span>
            <span className="px-2.5 py-0.5 rounded-lg font-semibold badge-tint-sky edufit-tabular">
              0% (Pendamping)
            </span>
          </div>
        </motion.section>
      </div>

      {/* ZONA 3: FILTER KOMPONEN FITT + GRID 16:9 MEDIA STAGE CARDS */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-4 gap-3.5 relative z-10">
        <div className="min-w-0 w-full lg:w-auto">
          <div className="text-xs font-semibold text-role-accent mb-0.5">
            Galeri Panduan Gerakan
          </div>
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight mb-2.5">
            Video Praktik ({filteredVideos.length})
          </h3>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedComponentFilter("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedComponentFilter === "all"
                  ? "seg-btn-active font-semibold shadow-2xs"
                  : "edufit-surface-subtle"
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
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "edufit-surface-subtle"
                    }`}
                  >
                    {opt.label.split(" (")[0]}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {(selectedCategory !== "Semua" ||
          selectedComponentFilter !== "all" ||
          searchQuery.trim() !== "") && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("Semua");
              setSelectedComponentFilter("all");
              setSearchQuery("");
            }}
            className="h-9 px-4 rounded-full text-xs font-semibold edufit-surface-subtle cursor-pointer shrink-0 edufit-tactile"
          >
            Reset Semua Filter
          </button>
        )}
      </div>

      {/* ANATOMI KARTU #4: 16:9 MEDIA STAGE CARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 relative z-10">
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[310px] rounded-[22px] animate-pulse edufit-surface-subtle"
            />
          ))
        ) : filteredVideos.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 p-10 text-center rounded-[22px] border border-dashed border-hairline opacity-65">
            <Video className="w-9 h-9 mx-auto mb-2.5 opacity-50" />
            <p className="text-sm sm:text-base">
              Belum ada video panduan pada pilihan kategori atau latihan ini.
            </p>
          </div>
        ) : (
          filteredVideos.map((v, index) => {
            const logCount = getVideoEngagementCount(v.title);
            const hasValidUrl =
              v.video_url && String(v.video_url).trim().startsWith("http");
            const ytId = extractYouTubeId(v.video_url);
            const compKey = getResolvedComponent(v);
            const compLabel = getFittComponentLabel(compKey).split(" (")[0];

            return (
              <motion.article
                key={v.id}
                {...staggerReveal(index % 6)}
                onClick={() => {
                  setPreviewVideo(v);
                  setIsPreviewPlaying(false);
                }}
                className="edufit-media-card group cursor-pointer"
              >
                {/* PANGGUNG THUMBNAIL 16:9 */}
                <div className="relative aspect-video w-full bg-[#091e4c] overflow-hidden">
                  {ytId ? (
                    <img
                      src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                      alt={v.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#030917] via-[#091e4c] to-[#1545a3] flex items-center justify-center">
                      <Video size={32} className="text-white/35" />
                    </div>
                  )}

                  {/* Scrim Gradasi Gelap */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

                  {/* Bar Atas: Kategori & Aksi */}
                  <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 z-10">
                    <span className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-black/65 text-white backdrop-blur-sm">
                      {v.category || "Umum"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => openEditVideoModal(v, e)}
                        className="w-7.5 h-7.5 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                        title="Ubah Video"
                      >
                        <Edit3 size={12.5} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(v);
                        }}
                        className="w-7.5 h-7.5 rounded-full bg-rose-600/85 hover:bg-rose-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                        title="Hapus Video"
                      >
                        <Trash2 size={12.5} />
                      </button>
                    </div>
                  </div>

                  {/* Ikon Play Tengah */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="w-12 h-12 rounded-full bg-white/95 text-[#091e4c] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                      <Play size={18} fill="currentColor" className="ml-0.5" />
                    </span>
                  </div>

                  {/* Bar Bawah Thumbnail: Komponen FITT & Durasi */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#2386ea]/90 text-white inline-flex items-center gap-1 backdrop-blur-sm">
                      <Link2 size={10} /> {compLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold edufit-tabular bg-black/75 text-white backdrop-blur-sm">
                      {v.duration_label || "3-5 Mnt"}
                    </span>
                  </div>
                </div>

                {/* BADAN KARTU */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="min-w-0">
                    <h4 className="text-base font-semibold tracking-tight leading-snug mb-1.5 line-clamp-2">
                      {v.title}
                    </h4>
                    <p className="text-xs opacity-70 line-clamp-2 leading-relaxed">
                      {v.technique_steps ||
                        "Ketuk kartu untuk melihat panduan teknik gerakan."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline text-xs">
                    <span className="opacity-65 edufit-tabular">
                      <strong className="opacity-100">{logCount}</strong>{" "}
                      catatan siswa
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-role-accent inline-flex items-center gap-1">
                        Putar <ArrowUpRight size={13} />
                      </span>
                      {hasValidUrl && (
                        <a
                          href={v.video_url || "#"}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] opacity-60 hover:opacity-100 underline decoration-dotted underline-offset-2"
                        >
                          Sumber
                        </a>
                      )}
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => {
                  setPreviewVideo(null);
                  setIsPreviewPlaying(false);
                }}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-1.5 pr-10">
                <span className="text-xs font-semibold text-role-accent">
                  {previewVideo.category} · {previewVideo.duration_label}
                </span>
                <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-medium badge-tint-sky inline-flex items-center gap-1">
                  <Dumbbell size={11} />{" "}
                  {getFittComponentLabel(getResolvedComponent(previewVideo))}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-4 pr-8 break-words">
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
                          <span className="w-14 h-14 rounded-full btn-role-primary flex items-center justify-center shadow-xl">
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
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewVideo;
                      setPreviewVideo(null);
                      setIsPreviewPlaying(false);
                      openEditVideoModal(target);
                    }}
                    className="h-11 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle text-center edufit-tactile"
                  >
                    Ubah Panduan Ini
                  </button>

                  {previewVideo.video_url && (
                    <a
                      href={previewVideo.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="h-11 px-5 text-xs font-semibold flex items-center justify-center gap-2 shadow-sm btn-role-primary edufit-tactile"
                    >
                      <ArrowUpRight size={15} /> Buka Tautan Asli
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: TAMBAH / UBAH VIDEO PANDUAN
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsVideoModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Panduan Gerakan (Tidak Masuk Penilaian)
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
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
                      className="px-3.5 py-2.5 rounded-[16px] text-xs sm:text-sm font-semibold focus:outline-none edufit-surface-subtle"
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
                      className="px-3.5 py-2.5 rounded-[16px] text-xs sm:text-sm font-semibold edufit-tabular focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Hubungkan ke Latihan 8 Minggu (Guided Workout)
                  </label>
                  <select
                    value={videoForm.target_component}
                    onChange={(e) =>
                      setVideoForm({
                        ...videoForm,
                        target_component: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-3 rounded-[16px] text-xs sm:text-sm font-medium outline-none edufit-surface-subtle cursor-pointer"
                  >
                    {FITT_COMPONENT_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] opacity-60 mt-1">
                    Video ini tampil otomatis saat siswa menjalankan sesi
                    latihan komponen yang dipilih di aplikasi HP.
                  </p>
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
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-semibold focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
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
                    placeholder="Tuliskan urutan gerakan yang benar agar mudah diikuti siswa..."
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
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  {isSavingVideo ? "Menyimpan..." : "Simpan Video Panduan"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: KONFIRMASI HAPUS VIDEO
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
              initial={{ y: 30, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-md p-5 sm:p-7 relative z-10 space-y-4 edufit-sheet-modal"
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
                  className="w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-rose-500 block">
                  {deleteTarget.category || "Video Panduan"}
                </span>
                <h3 className="text-xl font-semibold tracking-tight">
                  Hapus Video Panduan?
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed break-words">
                  Video &quot;{deleteTarget.title}&quot; akan dihapus dari
                  katalog panduan siswa.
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
                  onClick={handleConfirmDeleteVideo}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50 edufit-tactile"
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