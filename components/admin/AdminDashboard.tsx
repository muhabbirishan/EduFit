"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import {
  DEFAULT_ACADEMIC_RULES,
  downloadCsvFile,
  normalizeAcademicRules,
  type AcademicRules,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Dumbbell,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  Save,
  School,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BENTO_SHOWCASE_CLASSES } from "./adminShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const SWOOSH_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='520' height='420' viewBox='0 0 520 420' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-24 236C52 130 144 48 214 96C278 140 166 268 232 304C308 346 404 182 478 240C510 265 538 308 552 340' stroke='white' stroke-opacity='0.14' stroke-width='34' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center",
};

interface FeatureTourStep {
  id: string | null;
  step_order: number;
  target_key: string;
  friendlyArea: string;
  friendlyTag: string;
  title: string;
  description: string;
  is_active: boolean;
}

const DEFAULT_FEATURE_TOURS: FeatureTourStep[] = [
  {
    id: null,
    step_order: 1,
    target_key: "hero_score",
    friendlyArea: "Ringkasan Indeks Utama",
    friendlyTag: "Indeks EduFit",
    title: "Ringkasan Capaian Kebugaran",
    description:
      "Pantau indeks kebugaranmu secara langsung, lalu lanjut belajar atau buka Radar 6 Sumbu dari tombol aksi cepat.",
    is_active: true,
  },
  {
    id: null,
    step_order: 2,
    target_key: "analytics_bento",
    friendlyArea: "Grafik & Spektrum IMT",
    friendlyTag: "Analitik",
    title: "Grafik Interaktif & IMT",
    description:
      "Geser jari pada kurva untuk melihat skor tiap komponen, atau ganti tab ke Bar 5 Pos dan Spektrum IMT.",
    is_active: true,
  },
  {
    id: null,
    step_order: 3,
    target_key: "learning_path",
    friendlyArea: "Pintasan Latihan & Alur",
    friendlyTag: "Akses Cepat",
    title: "Latihan Aktif & Alur Tahap",
    description:
      "Ketuk kartu kiri untuk langsung masuk ke sesi latihan aktif, atau kartu kanan untuk melihat seluruh tahap belajar.",
    is_active: true,
  },
  {
    id: null,
    step_order: 4,
    target_key: "profile_avatar",
    friendlyArea: "Tombol Menu Kanan Atas",
    friendlyTag: "Menu Cepat",
    title: "Menu Cepat & Pengaturan",
    description:
      "Ketuk tombol kanan atas untuk mengganti tema gelap/terang, melihat Kisi-Kisi, Arsip Tahun Lalu, atau mengulang panduan.",
    is_active: true,
  },
  {
    id: null,
    step_order: 5,
    target_key: "bottom_nav",
    friendlyArea: "Navigasi Utama 3 Menu",
    friendlyTag: "Navigasi",
    title: "Navigasi Utama 3 Menu",
    description:
      "Berpindah cepat antara Beranda, Belajar, dan Profil lewat dock kaca melayang. Ketuk ulang Beranda untuk kembali ke puncak.",
    is_active: true,
  },
];

interface SchoolRecord {
  id: string;
  name: string;
  school_type?: string | null;
  address?: string | null;
}

interface SchoolClassMasterRecord {
  id: string;
  school_id?: string | null;
  grade_level?: number | null;
}

interface TeacherProfileRecord {
  id: string;
  school_id?: string | null;
  full_name?: string | null;
}

interface ClassRecord {
  id: string;
  school_id?: string | null;
  grade_level?: number | null;
}

interface InstrumentRecord {
  id: string;
  grade_level?: number | null;
  objectives?: unknown;
}

interface MaterialRecord {
  id: string;
  grade_level?: number | null;
  unit_name?: string | null;
}

interface EvaluationRecord {
  id: string;
  grade_level?: number | null;
  type?: string | null;
  title?: string | null;
  question_bank?: Array<{ count: number }> | null;
}

interface AdminMasterDataset {
  schools: SchoolRecord[];
  schoolClassesMaster: SchoolClassMasterRecord[];
  teachers: TeacherProfileRecord[];
  classes: ClassRecord[];
  instruments: InstrumentRecord[];
  materials: MaterialRecord[];
  evaluations: EvaluationRecord[];
  videosCount: number;
  fittRulesCount: number;
  archivesCount: number;
}

function parseStartYear(academicYearStr: string): number {
  const m = String(academicYearStr || "").match(/(20\d{2})/);
  const parsed = m ? parseInt(m[1], 10) : 2026;
  if (!Number.isFinite(parsed) || parsed < 2020 || parsed > 2040) return 2026;
  return parsed;
}

function countJsonObjectives(raw: unknown): number {
  if (!raw) return 0;
  if (Array.isArray(raw)) return raw.length;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  }
  return 0;
}

function normalizeFeatureTours(
  rows: Array<Record<string, unknown>> | null | undefined
): FeatureTourStep[] {
  const byKey: Record<string, Record<string, unknown>> = {};
  if (Array.isArray(rows)) {
    rows.forEach((row) => {
      const k = String(row?.target_key ?? "")
        .trim()
        .toLowerCase();
      if (k && !byKey[k]) {
        byKey[k] = row;
      }
    });
  }

  return DEFAULT_FEATURE_TOURS.map((def) => {
    const matched = byKey[def.target_key];
    if (!matched) return { ...def };
    return {
      id: matched.id ? String(matched.id) : null,
      step_order: Number(matched.step_order ?? def.step_order),
      target_key: def.target_key,
      friendlyArea: def.friendlyArea,
      friendlyTag: def.friendlyTag,
      title: String(matched.title || def.title),
      description: String(matched.description || def.description),
      is_active: matched.is_active !== false,
    };
  }).sort((a, b) => a.step_order - b.step_order);
}

function TactileSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`w-12 h-7 p-0.5 rounded-full transition-colors cursor-pointer shrink-0 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--role-ring)] ${
        checked
          ? "bg-[var(--role-accent-solid)] justify-end"
          : "bg-black/15 dark:bg-white/15 justify-start"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className="w-6 h-6 rounded-full bg-white shadow-sm block"
      />
    </button>
  );
}

export default function AdminDashboard() {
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
  const [adminName, setAdminName] = useState("Admin");
  const [lastSyncTime, setLastSyncTime] = useState("");

  // Pengaturan Penilaian & Kelulusan
  const [academicRules, setAcademicRules] = useState<AcademicRules>(
    DEFAULT_ACADEMIC_RULES
  );
  const [academicDraft, setAcademicDraft] = useState<AcademicRules>(
    DEFAULT_ACADEMIC_RULES
  );
  const [draftStartYear, setDraftStartYear] = useState<number>(2026);
  const [draftRadarPct, setDraftRadarPct] = useState<number>(78);
  const [academicUpdatedAt, setAcademicUpdatedAt] = useState<string>("");
  const [isAcademicModalOpen, setIsAcademicModalOpen] = useState(false);
  const [isSavingAcademic, setIsSavingAcademic] = useState(false);

  // Panduan Beranda Aplikasi Mobile
  const [featureTours, setFeatureTours] = useState<FeatureTourStep[]>(
    normalizeFeatureTours(null)
  );
  const [featureToursDraft, setFeatureToursDraft] = useState<FeatureTourStep[]>(
    normalizeFeatureTours(null)
  );
  const [activeTourIndex, setActiveTourIndex] = useState<number>(0);
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);
  const [isSavingTours, setIsSavingTours] = useState(false);

  // Filter & Interaksi Bento
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");
  const [isSchoolDropdownOpen, setIsSchoolDropdownOpen] = useState(false);
  const schoolDropdownRef = useRef<HTMLDivElement>(null);

  const [barMetricMode, setBarMetricMode] = useState<"soal" | "materi">("soal");
  const [gaugeTab, setGaugeTab] = useState<"modul" | "sekolah" | "panduan">(
    "modul"
  );
  const [bottomTab, setBottomTab] = useState<"modules" | "schools">("modules");

  const [dataset, setDataset] = useState<AdminMasterDataset>({
    schools: [],
    schoolClassesMaster: [],
    teachers: [],
    classes: [],
    instruments: [],
    materials: [],
    evaluations: [],
    videosCount: 0,
    fittRulesCount: 0,
    archivesCount: 0,
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        schoolDropdownRef.current &&
        !schoolDropdownRef.current.contains(e.target as Node)
      ) {
        setIsSchoolDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSchoolDropdownOpen(false);
        setIsAcademicModalOpen(false);
        setIsTourModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const fetchMasterData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user) {
          const { data: myProf } = await supabase
            .from("user_profiles")
            .select("full_name")
            .eq("id", authData.user.id)
            .maybeSingle();
          if (myProf?.full_name) {
            setAdminName(String(myProf.full_name));
          }
        }

        const [
          schoolsRes,
          schoolClassesRes,
          teachersRes,
          classesRes,
          instrumentsRes,
          materialsRes,
          evaluationsRes,
          videosCountRes,
          fittRulesCountRes,
          archivesCountRes,
          academicSettingsRes,
          featureToursRes,
        ] = await Promise.all([
          supabase
            .from("schools")
            .select("id, name, school_type, address")
            .order("created_at", { ascending: false }),
          supabase.from("school_classes").select("id, school_id, grade_level"),
          supabase
            .from("user_profiles")
            .select("id, school_id, full_name")
            .eq("role", "guru"),
          supabase.from("classes").select("id, school_id, grade_level"),
          supabase
            .from("master_instruments")
            .select("id, grade_level, objectives")
            .order("grade_level", { ascending: true }),
          supabase
            .from("master_materials")
            .select("id, grade_level, unit_name")
            .order("grade_level", { ascending: true }),
          supabase
            .from("master_evaluations")
            .select("id, grade_level, type, title, question_bank(count)")
            .order("grade_level", { ascending: true }),
          supabase
            .from("master_practice_videos")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("fitness_algorithms")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("legacy_archives")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("app_settings")
            .select("value, updated_at")
            .eq("key", "academic_rules")
            .maybeSingle(),
          supabase
            .from("app_feature_tours")
            .select("id, step_order, target_key, title, description, is_active")
            .order("step_order", { ascending: true }),
        ]);

        if (schoolsRes.error) throw schoolsRes.error;
        if (materialsRes.error) throw materialsRes.error;
        if (evaluationsRes.error) throw evaluationsRes.error;

        if (academicSettingsRes.data?.value) {
          const parsedRules = normalizeAcademicRules(
            academicSettingsRes.data.value
          );
          setAcademicRules(parsedRules);
          setAcademicDraft(parsedRules);
          setDraftStartYear(parseStartYear(parsedRules.default_academic_year));
          setDraftRadarPct(
            Math.round((Number(parsedRules.radar_target) || 0.78) * 100)
          );
          setAcademicUpdatedAt(String(academicSettingsRes.data.updated_at || ""));
        }

        const parsedTours = normalizeFeatureTours(
          (featureToursRes.data as Array<Record<string, unknown>> | null) || []
        );
        setFeatureTours(parsedTours);
        setFeatureToursDraft(parsedTours);

        setDataset({
          schools: (schoolsRes.data as SchoolRecord[] | null) || [],
          schoolClassesMaster:
            (schoolClassesRes.data as SchoolClassMasterRecord[] | null) || [],
          teachers: (teachersRes.data as TeacherProfileRecord[] | null) || [],
          classes: (classesRes.data as ClassRecord[] | null) || [],
          instruments: (instrumentsRes.data as InstrumentRecord[] | null) || [],
          materials: (materialsRes.data as MaterialRecord[] | null) || [],
          evaluations: (evaluationsRes.data as EvaluationRecord[] | null) || [],
          videosCount: videosCountRes.count || 0,
          fittRulesCount: fittRulesCountRes.count || 0,
          archivesCount: archivesCountRes.count || 0,
        });

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Beranda Pengelola Diperbarui",
            `Sinkronisasi selesai pukul ${nowLabel} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu tekan Muat Ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Data", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchMasterData(false);
  }, [fetchMasterData]);

  const openAcademicModal = () => {
    const normalized = normalizeAcademicRules(academicRules);
    setAcademicDraft(normalized);
    setDraftStartYear(parseStartYear(normalized.default_academic_year));
    setDraftRadarPct(
      Math.round((Number(normalized.radar_target) || 0.78) * 100)
    );
    setIsAcademicModalOpen(true);
  };

  const openTourModal = () => {
    setFeatureToursDraft(featureTours.map((item) => ({ ...item })));
    setActiveTourIndex(0);
    setIsTourModalOpen(true);
  };

  const draftWeightSum1011 =
    (Number(academicDraft.grading_weights?.grade_10_11?.pretest) || 0) +
    (Number(academicDraft.grading_weights?.grade_10_11?.posttest) || 0) +
    (Number(academicDraft.grading_weights?.grade_10_11?.reflections) || 0);

  const draftWeightSum12 =
    (Number(academicDraft.grading_weights?.grade_12?.pretest) || 0) +
    (Number(academicDraft.grading_weights?.grade_12?.posttest) || 0) +
    (Number(academicDraft.grading_weights?.grade_12?.reflections) || 0) +
    (Number(academicDraft.grading_weights?.grade_12?.fitt_program) || 0);

  const handleSaveAcademicRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingAcademic) return;

    if (draftWeightSum1011 !== 100) {
      triggerDynamicIsland(
        "Bobot Nilai Kelas X–XI Belum 100%",
        `Total saat ini ${draftWeightSum1011}%. Pastikan jumlahnya tepat 100%.`,
        "error"
      );
      return;
    }

    if (draftWeightSum12 !== 100) {
      triggerDynamicIsland(
        "Bobot Nilai Kelas XII Belum 100%",
        `Total saat ini ${draftWeightSum12}%. Pastikan jumlahnya tepat 100%.`,
        "error"
      );
      return;
    }

    const safeStartYear = Math.min(
      2040,
      Math.max(2020, Math.round(Number(draftStartYear) || 2026))
    );
    const cleanYear = `${safeStartYear}/${safeStartYear + 1}`;
    const cleanKkm = Math.min(
      100,
      Math.max(50, Math.round(Number(academicDraft.kkm_cbt) || 75))
    );
    const cleanMinPromo = Math.min(
      100,
      Math.max(
        50,
        Math.round(
          Number(academicDraft.promotion_rules?.min_final_score) || cleanKkm
        )
      )
    );
    const cleanRadarPct = Math.min(
      100,
      Math.max(40, Math.round(Number(draftRadarPct) || 78))
    );
    const cleanRadar = Number((cleanRadarPct / 100).toFixed(2));

    const cleanPredicates = (academicDraft.predicates || [])
      .map((p) => ({
        min_score: Math.min(
          100,
          Math.max(0, Math.round(Number(p.min_score) || 0))
        ),
        label: String(p.label || "").trim() || "Predikat",
      }))
      .sort((a, b) => b.min_score - a.min_score);

    const payloadValue: AcademicRules = {
      default_academic_year: cleanYear,
      kkm_cbt: cleanKkm,
      radar_target: cleanRadar,
      allow_theory_on_medical_hold: Boolean(
        academicDraft.allow_theory_on_medical_hold
      ),
      prevent_stage_relock: Boolean(academicDraft.prevent_stage_relock),
      promotion_rules: {
        min_final_score: cleanMinPromo,
        require_posttest_completed: Boolean(
          academicDraft.promotion_rules?.require_posttest_completed
        ),
        require_tkji_completed: Boolean(
          academicDraft.promotion_rules?.require_tkji_completed
        ),
      },
      grading_weights: {
        grade_10_11: {
          pretest: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_10_11?.pretest) || 0
            )
          ),
          posttest: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_10_11?.posttest) || 0
            )
          ),
          reflections: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_10_11?.reflections) ||
                0
            )
          ),
        },
        grade_12: {
          pretest: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_12?.pretest) || 0
            )
          ),
          posttest: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_12?.posttest) || 0
            )
          ),
          reflections: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_12?.reflections) || 0
            )
          ),
          fitt_program: Math.max(
            0,
            Math.round(
              Number(academicDraft.grading_weights?.grade_12?.fitt_program) ||
                0
            )
          ),
        },
        video_weight: 0,
      },
      predicates: cleanPredicates,
    };

    setIsSavingAcademic(true);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from("app_settings").upsert(
        [
          {
            key: "academic_rules",
            value: payloadValue,
            description:
              "Standar penilaian, batas kenaikan kelas, komposisi bobot nilai non-video, target radar, tahun ajaran aktif, dan perlindungan progres siswa.",
            updated_at: nowIso,
          },
        ],
        { onConflict: "key" }
      );
      if (error) throw error;

      setAcademicRules(payloadValue);
      setAcademicDraft(payloadValue);
      setAcademicUpdatedAt(nowIso);
      setIsAcademicModalOpen(false);
      triggerDynamicIsland(
        "Aturan Penilaian Tersimpan",
        `Tahun Ajaran ${cleanYear} · KKM ${cleanKkm} · Batas Naik Kelas ${cleanMinPromo}.`,
        "success"
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Pengaturan", message, "error");
    } finally {
      setIsSavingAcademic(false);
    }
  };

  const handleSaveFeatureTours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingTours) return;

    setIsSavingTours(true);
    try {
      for (let i = 0; i < featureToursDraft.length; i++) {
        const item = featureToursDraft[i];
        const payload = {
          step_order: i + 1,
          target_key: item.target_key,
          title:
            String(item.title || "").trim() || DEFAULT_FEATURE_TOURS[i].title,
          description:
            String(item.description || "").trim() ||
            DEFAULT_FEATURE_TOURS[i].description,
          is_active: Boolean(item.is_active),
        };

        if (item.id) {
          const { error } = await supabase
            .from("app_feature_tours")
            .update(payload)
            .eq("id", item.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("app_feature_tours")
            .insert([payload]);
          if (error) throw error;
        }
      }

      const { data: refreshed, error: refErr } = await supabase
        .from("app_feature_tours")
        .select("id, step_order, target_key, title, description, is_active")
        .order("step_order", { ascending: true });

      if (refErr) throw refErr;

      const normalized = normalizeFeatureTours(
        (refreshed as Array<Record<string, unknown>> | null) || []
      );
      setFeatureTours(normalized);
      setFeatureToursDraft(normalized);
      setIsTourModalOpen(false);

      const activeCount = normalized.filter((t) => t.is_active).length;
      triggerDynamicIsland(
        "Panduan Aplikasi Tersimpan",
        `${activeCount} dari ${normalized.length} langkah panduan aktif.`,
        "success"
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Panduan", message, "error");
    } finally {
      setIsSavingTours(false);
    }
  };

  const activeToursCount = useMemo(
    () => featureTours.filter((t) => t.is_active).length,
    [featureTours]
  );

  const summary = useMemo(() => {
    const {
      schools,
      schoolClassesMaster,
      teachers,
      classes,
      instruments,
      materials,
      evaluations,
      videosCount,
      fittRulesCount,
      archivesCount,
    } = dataset;

    const scopedTeachers =
      selectedSchoolId === "all"
        ? teachers
        : teachers.filter((t) => t.school_id === selectedSchoolId);

    const scopedClasses = classes.filter((c) => {
      const matchSchool =
        selectedSchoolId === "all" || c.school_id === selectedSchoolId;
      const matchGrade =
        selectedGrade === "all" || Number(c.grade_level) === selectedGrade;
      return matchSchool && matchGrade;
    });

    const scopedMasterClasses = schoolClassesMaster.filter((sc) => {
      const matchSchool =
        selectedSchoolId === "all" || sc.school_id === selectedSchoolId;
      const matchGrade =
        selectedGrade === "all" || Number(sc.grade_level) === selectedGrade;
      return matchSchool && matchGrade;
    });

    const scopedInstruments =
      selectedGrade === "all"
        ? instruments
        : instruments.filter((i) => Number(i.grade_level) === selectedGrade);

    const scopedMaterials =
      selectedGrade === "all"
        ? materials
        : materials.filter((m) => Number(m.grade_level) === selectedGrade);

    const scopedEvaluations =
      selectedGrade === "all"
        ? evaluations
        : evaluations.filter((e) => Number(e.grade_level) === selectedGrade);

    const totalQuestionsScoped = scopedEvaluations.reduce(
      (acc, ev) => acc + (Number(ev.question_bank?.[0]?.count) || 0),
      0
    );

    const totalObjectivesScoped = scopedInstruments.reduce(
      (acc, inst) => acc + countJsonObjectives(inst.objectives),
      0
    );

    const gradeBars = ([10, 11, 12] as const).map((g) => {
      const matCount = materials.filter(
        (m) => Number(m.grade_level) === g
      ).length;
      const evalList = evaluations.filter((e) => Number(e.grade_level) === g);
      const soalCount = evalList.reduce(
        (acc, ev) => acc + (Number(ev.question_bank?.[0]?.count) || 0),
        0
      );
      const hasInst = instruments.some((i) => Number(i.grade_level) === g);
      return {
        grade: g,
        label: `Kelas ${g}`,
        shortLabel: `Kls ${g}`,
        matCount,
        evalCount: evalList.length,
        soalCount,
        hasInst,
      };
    });

    const schoolSummaries = schools.map((sch) => {
      const guruCount = teachers.filter((t) => t.school_id === sch.id).length;
      const masterClassCount = schoolClassesMaster.filter(
        (sc) => sc.school_id === sch.id
      ).length;
      const activeClassCount = classes.filter(
        (c) => c.school_id === sch.id
      ).length;
      return {
        id: sch.id,
        name: sch.name,
        type: String(sch.school_type || "SMA").toUpperCase(),
        address: String(sch.address || "Alamat belum diisi"),
        guruCount,
        masterClassCount,
        activeClassCount,
      };
    });

    const schoolsWithTeacherCount = schoolSummaries.filter(
      (s) => s.guruCount > 0
    ).length;

    const moduleCards = [
      {
        id: "institusi",
        badge: "Sekolah & Guru",
        title: "Sekolah Mitra & Akun Guru",
        desc: "Kelola jaringan sekolah SMA/SMK, daftar jurusan/kelas, dan pendaftaran akun Guru PJOK untuk aplikasi mobile.",
        leftLabel: "Sekolah & Daftar Kelas",
        leftVal: `${schools.length} Sekolah · ${scopedMasterClasses.length} Kelas`,
        rightLabel: "Guru PJOK",
        rightVal: `${scopedTeachers.length}`,
        ready: schools.length > 0 && teachers.length > 0,
        href: "/admin/institusi",
      },
      {
        id: "instrumen",
        badge: "Kisi-Kisi",
        title: "Capaian & Tujuan Belajar",
        desc: "Dokumen Capaian Pembelajaran (Fase E & F), kode Tujuan Pembelajaran (TP), dan pemetaan indikator penilaian.",
        leftLabel: "Dokumen Jenjang",
        leftVal: `${scopedInstruments.length} Jenjang · ${totalObjectivesScoped} TP`,
        rightLabel: "Status",
        rightVal: scopedInstruments.length > 0 ? "Siap" : "Kosong",
        ready: scopedInstruments.length > 0,
        href: "/admin/instrumen",
      },
      {
        id: "materi",
        badge: "Modul Bacaan",
        title: "Modul Materi Interaktif",
        desc: "Susun unit bacaan PJOK lengkap dengan gambar, tabel norma, kuis formatif, dan pratinjau layar HP siswa.",
        leftLabel: "Cakupan Materi",
        leftVal:
          selectedGrade === "all"
            ? "Kelas X, XI & XII"
            : `Khusus Kelas ${selectedGrade}`,
        rightLabel: "Unit Materi",
        rightVal: `${scopedMaterials.length}`,
        ready: scopedMaterials.length > 0,
        href: "/admin/materi",
      },
      {
        id: "praktik",
        badge: "Panduan Gerak",
        title: "Katalog Video Praktik",
        desc: "Kelola video demonstrasi teknik gerakan dan koreksi kesalahan yang terhubung ke komponen fisik (bobot 0%).",
        leftLabel: "Ketentuan Bobot",
        leftVal: "Pendamping Gerak · 0%",
        rightLabel: "Jumlah Video",
        rightVal: `${videosCount}`,
        ready: videosCount > 0,
        href: "/admin/praktik",
      },
      {
        id: "evaluasi",
        badge: "Bank Soal",
        title: "Ujian Pre-Test & Post-Test",
        desc: "Kelola paket evaluasi pemahaman kognitif yang terhubung langsung ke kode TP serta impor soal massal.",
        leftLabel: "Paket Evaluasi",
        leftVal: `${scopedEvaluations.length} Paket Aktif`,
        rightLabel: "Butir Soal",
        rightVal: `${totalQuestionsScoped}`,
        ready: scopedEvaluations.length > 0 && totalQuestionsScoped > 0,
        href: "/admin/evaluasi",
      },
      {
        id: "program",
        badge: "Latihan 8 Minggu",
        title: "Matriks Algoritma FITT",
        desc: "Konfigurasi resep latihan adaptif 8 minggu Kelas XII berdasarkan jenis kelamin, norma TKJI, dan IMT.",
        leftLabel: "Cakupan Siklus",
        leftVal: "24 Sesi · 8 Minggu",
        rightLabel: "Daftar Resep",
        rightVal: fittRulesCount.toLocaleString("id-ID"),
        ready: fittRulesCount > 0,
        href: "/admin/program",
      },
    ];

    const readyModulesCount = moduleCards.filter((m) => m.ready).length;
    const moduleReadinessPct = Math.round(
      (readyModulesCount / moduleCards.length) * 100
    );
    const schoolReadinessPct =
      schools.length > 0
        ? Math.round((schoolsWithTeacherCount / schools.length) * 100)
        : 0;
    const tourReadinessPct = Math.round(
      (activeToursCount / Math.max(1, featureTours.length)) * 100
    );

    return {
      totalSchools: schools.length,
      totalGuru: scopedTeachers.length,
      totalActiveClasses: scopedClasses.length,
      totalMasterClasses: scopedMasterClasses.length,
      instrumentsCount: scopedInstruments.length,
      objectivesCount: totalObjectivesScoped,
      materialsCount: scopedMaterials.length,
      evaluationsCount: scopedEvaluations.length,
      questionsCount: totalQuestionsScoped,
      videosCount,
      fittRulesCount,
      archivesCount,
      gradeBars,
      schoolSummaries,
      schoolsWithTeacherCount,
      moduleCards,
      readyModulesCount,
      moduleReadinessPct,
      schoolReadinessPct,
      tourReadinessPct,
    };
  }, [
    dataset,
    selectedSchoolId,
    selectedGrade,
    activeToursCount,
    featureTours.length,
  ]);

  const handleExportMasterCSV = () => {
    const w1011 = academicRules.grading_weights.grade_10_11;
    const w12 = academicRules.grading_weights.grade_12;
    downloadCsvFile(
      `Rekap_Master_Kurikulum_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ["Komponen Pengelolaan", "Nilai"],
        ["Tahun Ajaran Aktif", academicRules.default_academic_year],
        ["KKM Ujian (%)", academicRules.kkm_cbt],
        [
          "Batas Nilai Naik Kelas (%)",
          academicRules.promotion_rules.min_final_score,
        ],
        [
          "Bobot Kelas X-XI (Pre/Post/Refleksi/Video)",
          `${w1011.pretest}% / ${w1011.posttest}% / ${w1011.reflections}% / 0%`,
        ],
        [
          "Bobot Kelas XII (Pre/Post/Refleksi/FITT/Video)",
          `${w12.pretest}% / ${w12.posttest}% / ${w12.reflections}% / ${w12.fitt_program}% / 0%`,
        ],
        ["Sekolah Mitra Terdaftar", summary.totalSchools],
        ["Akun Guru PJOK", summary.totalGuru],
        ["Daftar Kelas / Jurusan Master", summary.totalMasterClasses],
        ["Jenjang Kisi-Kisi Terisi", `${summary.instrumentsCount}/3`],
        ["Total Kode TP", summary.objectivesCount],
        ["Total Unit Materi", summary.materialsCount],
        ["Total Paket Ujian", summary.evaluationsCount],
        ["Total Butir Soal", summary.questionsCount],
        ["Total Video Panduan", summary.videosCount],
        ["Total Resep Latihan FITT", summary.fittRulesCount],
        ["Total Rekaman Arsip", summary.archivesCount],
      ]
    );
    triggerDynamicIsland(
      "Rekap Master Diunduh",
      "Ringkasan kurikulum dan institusi siap dibuka di Excel.",
      "success"
    );
  };

  if (!mounted) return null;

  const activeSchoolObj =
    selectedSchoolId === "all"
      ? null
      : summary.schoolSummaries.find((s) => s.id === selectedSchoolId);

  const maxBarValue = Math.max(
    1,
    ...summary.gradeBars.map((b) =>
      barMetricMode === "soal" ? b.soalCount : b.matCount
    )
  );

  const gaugePct =
    gaugeTab === "modul"
      ? summary.moduleReadinessPct
      : gaugeTab === "sekolah"
      ? summary.schoolReadinessPct
      : summary.tourReadinessPct;

  const gaugeRadius = 50;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, gaugePct)) / 100) * gaugeCircumference;

  const currentTourStep =
    featureToursDraft[activeTourIndex] || featureToursDraft[0];

  const w1011 = academicRules.grading_weights.grade_10_11;
  const w12 = academicRules.grading_weights.grade_12;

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
          ZONA 1: COMMAND HEADER & 3 ANGKA UTAMA (ARSITEKTURAL RALLYO CLUB)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Pusat Kurikulum PJOK
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)] min-w-0">
              <School size={12.5} className="text-role-accent shrink-0" />
              <span className="truncate">
                {activeSchoolObj
                  ? `${activeSchoolObj.name} (${activeSchoolObj.type})`
                  : `TA ${academicRules.default_academic_year} · KKM ${academicRules.kkm_cbt}`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => fetchMasterData(true)}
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
            Beranda Pengelola{" "}
            <span className="text-role-accent">· {adminName || "Admin"}</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <Link
            href="/admin/institusi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none group-hover:text-role-accent transition-colors">
              {isLoading ? "—" : summary.totalSchools}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Sekolah Mitra
            </div>
          </Link>

          <Link
            href="/admin/institusi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : summary.totalGuru}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Guru PJOK
            </div>
          </Link>

          <Link
            href="/admin/materi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : summary.materialsCount}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              {selectedGrade === "all"
                ? "Unit Materi"
                : `Materi Kls ${selectedGrade}`}
            </div>
          </Link>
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
                Data Beranda Belum Berhasil Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchMasterData(true)}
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
        {/* Bar 1 (Matte Black #111111): Tahun Ajaran & KKM */}
        <button
          type="button"
          onClick={openAcademicModal}
          className="lg:col-span-3 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Tahun Ajaran Aktif</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              KKM {academicRules.kkm_cbt}
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-5 pr-2.5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight truncate">
              {academicRules.default_academic_year}
            </span>
            <span className="inline-flex items-center gap-1.5 pl-3 pr-1 py-1 rounded-full bg-white/12 text-[11px] font-medium text-white shrink-0">
              <span>Aturan</span>
              <span className="w-6 h-6 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={12.5} strokeWidth={2.2} />
              </span>
            </span>
          </div>
        </button>

        {/* Bar 2 (Signature Terracotta Clay #C76D45 + Organic Swoosh): Kisi-Kisi & Kode TP */}
        <Link
          href="/admin/instrumen"
          className="lg:col-span-3 space-y-1.5 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Kisi-Kisi &amp; TP</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Fase E &amp; F
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading
                ? "—"
                : `${summary.instrumentsCount}/${
                    selectedGrade === "all" ? 3 : 1
                  } Jenjang`}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0 edufit-tabular">
              {isLoading ? "—" : `${summary.objectivesCount} TP`}
            </span>
          </div>
        </Link>

        {/* Bar 3 (Architectural Striped Surface): Bank Soal & Video */}
        <Link
          href="/admin/evaluasi"
          className="lg:col-span-4 space-y-1.5 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Bank Soal &amp; Video</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              {isLoading ? "—" : `${summary.evaluationsCount} Paket Ujian`}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${summary.questionsCount} Soal`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0 edufit-tabular">
              {isLoading ? "—" : `${summary.videosCount} Video`}
            </span>
          </div>
        </Link>

        {/* Bar 4 (Clean White Card): Brankas Arsip */}
        <Link
          href="/admin/arsip"
          className="lg:col-span-2 space-y-1.5 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Brankas Arsip</span>
            <span className="edufit-tabular opacity-65 shrink-0">Riset</span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading ? "—" : summary.archivesCount}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <Archive size={14} />
            </span>
          </div>
        </Link>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO 3 KOLOM SEJAJAR (TETAP 12-KOLOM BENTO)
         ==================================================================== */}
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 mb-6 relative z-20 items-stretch"
        ref={schoolDropdownRef}
      >
        {/* BENTO 1: KENDALI SISTEM & FILTER CAKUPAN */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                <SlidersHorizontal size={12.5} className="text-role-accent" />
                <span>Cakupan Sistem</span>
              </span>
              <button
                type="button"
                onClick={handleExportMasterCSV}
                disabled={isLoading}
                className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
              >
                <Download size={12} /> Unduh CSV
              </button>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                Kelola Kurikulum
              </h2>
              <p className="text-xs sm:text-[13px] opacity-65 mt-1 leading-relaxed">
                Saring jenjang atau sekolah mitra untuk meninjau kesiapan aset
                kurikulum dan aturan penilaian.
              </p>
            </div>

            {/* Pill Pilih Jenjang */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-full edufit-surface-subtle">
              {(
                [
                  { val: "all", label: "Semua" },
                  { val: 10, label: "Kls 10" },
                  { val: 11, label: "Kls 11" },
                  { val: 12, label: "Kls 12" },
                ] as const
              ).map((g) => (
                <button
                  key={String(g.val)}
                  type="button"
                  onClick={() => setSelectedGrade(g.val)}
                  className={`py-2 px-1.5 rounded-full text-[11px] min-[375px]:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedGrade === g.val
                      ? "seg-btn-active font-semibold shadow-2xs"
                      : "seg-btn-idle"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Underline Dropdown Sekolah */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={isSchoolDropdownOpen}
                onClick={() => setIsSchoolDropdownOpen(!isSchoolDropdownOpen)}
                className={`w-full py-2.5 text-sm sm:text-base font-medium cursor-pointer flex items-center justify-between gap-2 text-left edufit-underline-select ${
                  isSchoolDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {activeSchoolObj
                    ? activeSchoolObj.name
                    : `Semua Sekolah (${summary.totalSchools})`}
                </span>
                <ChevronDown
                  size={17}
                  className={`transition-transform opacity-60 shrink-0 ${
                    isSchoolDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isSchoolDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSchoolId("all");
                        setIsSchoolDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                        selectedSchoolId === "all"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Semua Sekolah ({summary.totalSchools})
                    </button>
                    {summary.schoolSummaries.map((sch) => (
                      <button
                        key={sch.id}
                        type="button"
                        onClick={() => {
                          setSelectedSchoolId(sch.id);
                          setIsSchoolDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                          selectedSchoolId === sch.id
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        <span className="truncate">{sch.name}</span>
                        <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                          {sch.guruCount} Guru
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Dual CTA Pill Signature Rallyo (Matte Black + Circular Arrow & Forest Teal) */}
          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAcademicModal}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Settings2 size={13.5} className="shrink-0" />
                <span className="truncate">Aturan Nilai</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>

            <button
              type="button"
              onClick={openTourModal}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Compass size={13.5} className="shrink-0" />
                <span className="truncate">Panduan ({activeToursCount}/5)</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>
          </div>
        </motion.section>

        {/* BENTO 2: SEBARAN KONTEN PER JENJANG (TERRACOTTA & FOREST TEAL PILL BARS) */}
        <motion.section
          {...staggerReveal(3)}
          className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
              <BarChart3 size={13} className="text-[#c76d45] shrink-0" />
              <span className="truncate">Sebaran per Jenjang</span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--ref-card-solid)] border border-hairline shrink-0">
              {(
                [
                  { key: "soal", label: "Soal" },
                  { key: "materi", label: "Materi" },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setBarMetricMode(m.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    barMetricMode === m.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading
                ? "—"
                : barMetricMode === "soal"
                ? summary.questionsCount
                : summary.materialsCount}
            </span>
            <span className="text-xs sm:text-sm font-medium opacity-65">
              {barMetricMode === "soal"
                ? selectedGrade === "all"
                  ? "Total Soal Kelas X–XII"
                  : `Total Soal Kelas ${selectedGrade}`
                : selectedGrade === "all"
                ? "Total Unit Materi"
                : `Unit Materi Kelas ${selectedGrade}`}
            </span>
          </div>

          <div className="edufit-card-primary !rounded-[20px] p-4 h-44 flex flex-col justify-end">
            {isLoading ? (
              <div className="grid grid-cols-3 gap-4 items-end h-full px-3">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-full bg-[var(--ref-card-subtle)] animate-pulse mx-auto w-7"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4 items-end h-full px-2">
                {summary.gradeBars.map((bar) => {
                  const val =
                    barMetricMode === "soal" ? bar.soalCount : bar.matCount;
                  const pct =
                    val <= 0
                      ? 8
                      : Math.max(20, Math.round((val / maxBarValue) * 100));
                  const isSel = selectedGrade === bar.grade;
                  const isDimmed = selectedGrade !== "all" && !isSel;

                  return (
                    <button
                      key={bar.grade}
                      type="button"
                      onClick={() =>
                        setSelectedGrade(isSel ? "all" : bar.grade)
                      }
                      className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group focus:outline-none"
                      title={`${bar.label}: ${bar.matCount} materi · ${bar.soalCount} soal`}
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
                        {val}
                      </span>
                      <div className="w-8 flex-1 rounded-full chart-track-pill flex items-end overflow-hidden p-0.5">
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
                              : barMetricMode === "soal"
                              ? "bg-[#2c705c] group-hover:bg-[#c76d45]"
                              : "bg-[#597a32] group-hover:bg-[#c76d45]"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-medium edufit-tabular ${
                          isSel
                            ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                            : "opacity-70"
                        }`}
                      >
                        {bar.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* BENTO 3: RINGKASAN KESIAPAN (WARM RADIAL DIAL SIGNATURE RALLYO) */}
        <motion.section
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium min-w-0">
              <Activity size={13} className="text-role-accent shrink-0" />
              <span className="truncate">Kesiapan</span>
            </div>

            <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "modul", label: "Modul" },
                  { key: "sekolah", label: "Sekolah" },
                  { key: "panduan", label: "Panduan" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setGaugeTab(tab.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    gaugeTab === tab.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {tab.label}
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
                    id="adminRallyoDialWarm"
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
                    id="adminRallyoDialTeal"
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
                    gaugeTab === "sekolah"
                      ? "url(#adminRallyoDialTeal)"
                      : "url(#adminRallyoDialWarm)"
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
                  {isLoading ? "—" : `${gaugePct}%`}
                </span>
                <span className="text-[10px] opacity-60 mt-1">
                  {gaugeTab === "modul"
                    ? "Kurikulum"
                    : gaugeTab === "sekolah"
                    ? "Mitra"
                    : "Tour App"}
                </span>
              </div>
            </div>

            <p className="text-xs opacity-65 text-center mt-2">
              {gaugeTab === "modul"
                ? `${summary.readyModulesCount} dari 6 komponen kurikulum telah terisi`
                : gaugeTab === "sekolah"
                ? `${summary.schoolsWithTeacherCount} dari ${summary.totalSchools} sekolah memiliki akun Guru PJOK`
                : `${activeToursCount} dari ${featureTours.length} langkah panduan aplikasi aktif`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline text-center text-xs edufit-tabular">
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : `${summary.readyModulesCount}/6`}
              </span>
              <span className="text-[11px] opacity-60">Modul</span>
            </div>
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : `${summary.totalMasterClasses}`}
              </span>
              <span className="text-[11px] opacity-60">Daftar Kelas</span>
            </div>
            <div>
              <span className="font-semibold block">
                {isLoading
                  ? "—"
                  : summary.fittRulesCount.toLocaleString("id-ID")}
              </span>
              <span className="text-[11px] opacity-60">Resep FITT</span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 4: 2 KARTU EDITORIAL (INLINE TEAL PILLS + MATTE CHARCOAL PANEL)
         ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-8 relative z-10 items-stretch">
        {/* KIRI (7 KOLOM): STANDAR PENILAIAN DENGAN INLINE FOREST TEAL PILLS */}
        <motion.section
          {...staggerReveal(5)}
          className="xl:col-span-7 edufit-card-primary p-5 sm:p-7 flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] font-medium">
                Standar Penilaian · TA {academicRules.default_academic_year}
              </span>
              <button
                type="button"
                onClick={openAcademicModal}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] hover:bg-[#2c705c] hover:text-white transition-colors cursor-pointer edufit-tactile"
              >
                Ubah Aturan
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-normal tracking-[-0.025em] leading-[1.42]">
              Komposisi nilai akhir menerapkan{" "}
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#2c705c] text-white text-base sm:text-lg font-medium edufit-tabular align-baseline mx-0.5">
                KKM {academicRules.kkm_cbt}
              </span>{" "}
              dengan batas kenaikan kelas{" "}
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#c76d45] text-white text-base sm:text-lg font-medium edufit-tabular align-baseline mx-0.5">
                &ge; {academicRules.promotion_rules.min_final_score}
              </span>{" "}
              serta video praktik sebagai pendamping gerak (0%).
            </h2>

            <div className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[var(--ref-card-solid)] border border-hairline">
                  <span className="font-semibold text-role-accent block mb-1">
                    Bobot Kelas X &amp; XI
                  </span>
                  <p className="edufit-tabular opacity-80 leading-relaxed">
                    Pre-Test {w1011.pretest}% · Post-Test {w1011.posttest}% ·
                    Refleksi {w1011.reflections}% · Video 0%
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--ref-card-solid)] border border-hairline">
                  <span className="font-semibold text-[#c76d45] dark:text-[#df865e] block mb-1">
                    Bobot Kelas XII (dengan FITT)
                  </span>
                  <p className="edufit-tabular opacity-80 leading-relaxed">
                    Pre-Test {w12.pretest}% · Post-Test {w12.posttest}% ·
                    Refleksi {w12.reflections}% · FITT {w12.fitt_program}%
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {academicRules.predicates.map((pred, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full text-[11px] font-medium bg-[var(--ref-card-solid)] border border-hairline edufit-tabular"
                  >
                    {pred.label} (&ge;{pred.min_score})
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs opacity-60">
            <span>Berlaku otomatis untuk seluruh sekolah mitra</span>
            <span className="edufit-tabular">
              {academicUpdatedAt
                ? `Diperbarui: ${new Date(academicUpdatedAt).toLocaleDateString(
                    "id-ID"
                  )}`
                : `Target Radar: ${Math.round(
                    (academicRules.radar_target || 0.78) * 100
                  )}%`}
            </span>
          </div>
        </motion.section>

        {/* KANAN (5 KOLOM): KARTU KEBIJAKAN SISTEM DENGAN PANEL MATTE CHARCOAL */}
        <motion.section
          {...staggerReveal(6)}
          className="xl:col-span-5 edufit-card-secondary p-5 sm:p-7 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-2">
                Kebijakan Sistem
              </span>
              <h2 className="text-xl font-medium tracking-[-0.025em]">
                Proteksi &amp; Pengaturan
              </h2>
              <p className="text-xs opacity-65 mt-0.5">
                Aturan keamanan progres belajar dan panduan aplikasi mobile.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-medium badge-tint-role edufit-tabular shrink-0">
              TA {academicRules.default_academic_year}
            </span>
          </div>

          <div
            style={SWOOSH_BG_STYLE}
            className="edufit-panel-forest p-5 flex-1 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#f6c8a8]">
                  Status Kebijakan Aktif
                </span>
                <ShieldCheck size={16} className="text-[#f6c8a8] shrink-0" />
              </div>

              <div className="space-y-2.5 text-white/85">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock size={12.5} className="text-white/55" />
                    <span>Proteksi Progres Siswa</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 font-medium text-white text-[11px]">
                    {academicRules.prevent_stage_relock ? "Aktif" : "Standar"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Akses Teori Tunda Medis</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 font-medium text-white text-[11px]">
                    {academicRules.allow_theory_on_medical_hold
                      ? "Diizinkan"
                      : "Terkunci"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Syarat Post-Test &amp; TKJI</span>
                  <span className="font-medium text-white">
                    {academicRules.promotion_rules.require_posttest_completed &&
                    academicRules.promotion_rules.require_tkji_completed
                      ? "Wajib Keduanya"
                      : "Fleksibel"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span>Panduan Beranda Mobile</span>
                  <span className="font-medium text-white edufit-tabular">
                    {activeToursCount}/{featureTours.length} Aktif
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/12 flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-white/60 block text-[11px]">
                  Brankas Arsip &amp; Riset
                </span>
                <span className="font-medium text-white edufit-tabular">
                  {isLoading ? "—" : `${summary.archivesCount} Rekaman`}
                </span>
              </div>
              <Link
                href="/admin/arsip"
                aria-label="Buka Brankas Arsip"
                className="w-9 h-9 rounded-full bg-white hover:bg-[#c76d45] text-[#111111] hover:text-white flex items-center justify-center transition-colors shrink-0"
              >
                <ArrowUpRight size={15} strokeWidth={2.1} />
              </Link>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 5: GRID BENTO ARSITEKTURAL 6 MODUL & SEKOLAH MITRA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(7)}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-3 relative z-10"
      >
        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1.5">
            Navigasi Modul &amp; Institusi
          </span>
          <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
            {bottomTab === "modules"
              ? `Komponen Kurikulum (${summary.readyModulesCount}/6)`
              : `Sekolah Mitra (${summary.schoolSummaries.length})`}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-2.5">
            <button
              type="button"
              onClick={() => setBottomTab("modules")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                bottomTab === "modules"
                  ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                  : "edufit-surface-subtle opacity-75 hover:opacity-100"
              }`}
            >
              6 Bagian Kurikulum ({summary.moduleCards.length})
            </button>
            <button
              type="button"
              onClick={() => setBottomTab("schools")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                bottomTab === "schools"
                  ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                  : "edufit-surface-subtle opacity-75 hover:opacity-100"
              }`}
            >
              Sekolah Mitra ({summary.schoolSummaries.length})
            </button>
          </div>
        </div>

        <Link
          href={bottomTab === "modules" ? "/admin/materi" : "/admin/institusi"}
          className="group w-full sm:w-auto h-11 pl-5 pr-1.5 text-xs font-medium flex items-center justify-between sm:justify-center gap-3 shadow-sm btn-forest-contrast shrink-0 edufit-tactile"
        >
          <span className="inline-flex items-center gap-2">
            <Layers size={14.5} strokeWidth={2} />
            <span>
              {bottomTab === "modules" ? "Buka CMS Materi" : "Kelola Sekolah"}
            </span>
          </span>
          <span className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
            <ArrowUpRight size={14} strokeWidth={2.1} />
          </span>
        </Link>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-[210px] rounded-[24px] bg-[var(--ref-card-subtle)] animate-pulse"
            />
          ))}
        </div>
      ) : bottomTab === "modules" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
          {summary.moduleCards.map((mod, idx) => {
            const bentoClass =
              BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];
            return (
              <Link
                key={mod.id}
                href={mod.href}
                className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[214px] group transition-transform duration-200 hover:-translate-y-0.5 ${bentoClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="px-3 py-1 rounded-full text-[11px] font-medium border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80">
                      {mod.badge}
                    </span>
                    <span className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#c76d45] group-hover:text-white transition-colors shrink-0">
                      <ArrowUpRight size={14.5} strokeWidth={2} />
                    </span>
                  </div>

                  <h4 className="text-base sm:text-lg font-medium tracking-[-0.02em] leading-snug mb-1.5">
                    {mod.title}
                  </h4>
                  <p className="text-xs opacity-70 leading-relaxed line-clamp-2">
                    {mod.desc}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-3 pt-4 mt-5 border-t border-black/8 dark:border-white/10 edufit-tabular">
                  <div className="min-w-0">
                    <div className="text-[11px] opacity-60 truncate">
                      {mod.leftLabel}
                    </div>
                    <div className="text-xs sm:text-sm font-medium mt-0.5 truncate">
                      {mod.leftVal}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] opacity-60">
                      {mod.rightLabel}
                    </div>
                    <div className="text-lg sm:text-xl font-medium text-role-accent leading-tight">
                      {mod.rightVal}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : summary.schoolSummaries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-10 rounded-[24px] border border-dashed border-hairline text-center relative z-10">
          <p className="text-sm opacity-65">
            Belum ada sekolah mitra terdaftar di sistem.
          </p>
          <Link
            href="/admin/institusi"
            className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 edufit-tactile"
          >
            <Plus size={14} /> Daftarkan Sekolah Pertama
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
          {summary.schoolSummaries.map((sch, idx) => {
            const bentoClass =
              BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];
            const isSelected = selectedSchoolId === sch.id;
            return (
              <div
                key={sch.id}
                onClick={() =>
                  setSelectedSchoolId(isSelected ? "all" : sch.id)
                }
                className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[205px] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 ${bentoClass} ${
                  isSelected ? "bento-showcase-selected" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <span className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role">
                      {sch.type}
                    </span>
                    <Link
                      href="/admin/institusi"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Kelola ${sch.name}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] hover:bg-[#c76d45] hover:text-white transition-colors shrink-0"
                    >
                      <ArrowUpRight size={14.5} strokeWidth={2} />
                    </Link>
                  </div>

                  <h4 className="text-base sm:text-lg font-medium tracking-[-0.02em] leading-snug mb-1 line-clamp-1">
                    {sch.name}
                  </h4>
                  <p className="text-xs opacity-65 leading-relaxed line-clamp-2">
                    {sch.address}
                  </p>
                </div>

                <div className="flex items-end justify-between gap-3 pt-4 mt-5 border-t border-black/8 dark:border-white/10 edufit-tabular">
                  <div>
                    <div className="text-[11px] opacity-60">
                      Daftar Jurusan &amp; Kelas
                    </div>
                    <div className="text-xs sm:text-sm font-medium mt-0.5">
                      {sch.masterClassCount} Master · {sch.activeClassCount}{" "}
                      Aktif
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] opacity-60">Guru PJOK</div>
                    <div className="text-lg sm:text-xl font-medium text-role-accent leading-tight">
                      {sch.guruCount}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          MODAL 1: PENGATURAN PENILAIAN & KELULUSAN
         ==================================================================== */}
      <AnimatePresence>
        {isAcademicModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsAcademicModalOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-3xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsAcademicModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Pengaturan"
              >
                <X size={17} />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-1 pr-12">
                <span className="text-xs font-semibold text-role-accent">
                  Standar Penilaian &amp; Kelulusan
                </span>
                {academicUpdatedAt && (
                  <span className="text-[11px] edufit-tabular opacity-60">
                    · Diperbarui{" "}
                    {new Date(academicUpdatedAt).toLocaleDateString("id-ID")}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Aturan Penilaian Siswa
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5 leading-relaxed">
                Atur tahun ajaran aktif, nilai ketuntasan, komposisi bobot nilai
                akhir, serta syarat kenaikan kelas untuk seluruh sekolah mitra.
              </p>

              <form onSubmit={handleSaveAcademicRules} className="space-y-4">
                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold block">
                      Tahun Ajaran Aktif
                    </label>
                    <span className="px-2.5 py-0.5 rounded-full text-xs edufit-tabular font-semibold badge-tint-role">
                      {draftStartYear}/{draftStartYear + 1}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftStartYear((y) => Math.max(2020, Number(y) - 1))
                      }
                      className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                      aria-label="Kurangi Tahun Ajaran"
                    >
                      <Minus size={16} />
                    </button>
                    <div className="flex-1 flex items-center justify-center gap-2 px-3 h-11 rounded-[16px] edufit-card-primary !rounded-[16px]">
                      <input
                        required
                        type="number"
                        inputMode="numeric"
                        min={2020}
                        max={2040}
                        value={draftStartYear}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val)) setDraftStartYear(val);
                        }}
                        className="w-16 bg-transparent text-center text-sm sm:text-base font-semibold edufit-tabular outline-none"
                      />
                      <span className="text-sm opacity-50">/</span>
                      <span className="text-sm sm:text-base font-semibold edufit-tabular text-role-accent">
                        {draftStartYear + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftStartYear((y) => Math.min(2040, Number(y) + 1))
                      }
                      className="w-11 h-11 rounded-full edufit-card-primary !rounded-full flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                      aria-label="Tambah Tahun Ajaran"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 min-[375px]:grid-cols-3 gap-2.5">
                  <div className="p-3.5 rounded-[18px] edufit-surface-subtle">
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      KKM Ujian (50–100)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={50}
                      max={100}
                      value={academicDraft.kkm_cbt}
                      onChange={(e) =>
                        setAcademicDraft({
                          ...academicDraft,
                          kkm_cbt: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[14px]"
                    />
                  </div>
                  <div className="p-3.5 rounded-[18px] edufit-surface-subtle">
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Batas Naik Kelas
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={50}
                      max={100}
                      value={academicDraft.promotion_rules.min_final_score}
                      onChange={(e) =>
                        setAcademicDraft({
                          ...academicDraft,
                          promotion_rules: {
                            ...academicDraft.promotion_rules,
                            min_final_score: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[14px]"
                    />
                  </div>
                  <div className="p-3.5 rounded-[18px] edufit-surface-subtle">
                    <label className="text-[11px] font-medium opacity-70 block mb-1.5">
                      Target Radar (%)
                    </label>
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={40}
                      max={100}
                      value={draftRadarPct}
                      onChange={(e) =>
                        setDraftRadarPct(Number(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2.5 rounded-[14px] text-sm font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[14px]"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="p-4 rounded-[20px] flex items-center justify-between gap-3 edufit-surface-subtle">
                    <div className="flex items-start gap-3 min-w-0">
                      <Lock
                        size={17}
                        className="text-role-accent shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-semibold block">
                          Jaga Progres Siswa Tetap Terbuka
                        </span>
                        <span className="text-[11.5px] opacity-65 block mt-0.5 leading-relaxed">
                          Jika ada materi baru ditambahkan di tengah semester,
                          siswa yang sudah selesai tidak akan terkunci kembali.
                        </span>
                      </div>
                    </div>
                    <TactileSwitch
                      checked={Boolean(academicDraft.prevent_stage_relock)}
                      onChange={() =>
                        setAcademicDraft({
                          ...academicDraft,
                          prevent_stage_relock:
                            !academicDraft.prevent_stage_relock,
                        })
                      }
                      label="Jaga Progres Siswa Tetap Terbuka"
                    />
                  </div>

                  <div className="p-4 rounded-[20px] flex items-center justify-between gap-3 edufit-surface-subtle">
                    <div className="flex items-start gap-3 min-w-0">
                      <ShieldCheck
                        size={17}
                        className="text-role-accent shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-semibold block">
                          Beri Akses Materi bagi Siswa Tunda Medis
                        </span>
                        <span className="text-[11.5px] opacity-65 block mt-0.5 leading-relaxed">
                          Siswa dengan catatan kesehatan tetap bisa membaca
                          materi, ikut Post-Test, dan melihat rapor tanpa
                          terhalang tes lapangan.
                        </span>
                      </div>
                    </div>
                    <TactileSwitch
                      checked={Boolean(
                        academicDraft.allow_theory_on_medical_hold
                      )}
                      onChange={() =>
                        setAcademicDraft({
                          ...academicDraft,
                          allow_theory_on_medical_hold:
                            !academicDraft.allow_theory_on_medical_hold,
                        })
                      }
                      label="Beri Akses Materi bagi Siswa Tunda Medis"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="p-3.5 rounded-[18px] flex items-center justify-between gap-3 edufit-surface-subtle">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold block">
                          Wajib Selesai Post-Test
                        </span>
                        <span className="text-[11px] opacity-65 block mt-0.5">
                          Syarat kelayakan naik kelas.
                        </span>
                      </div>
                      <TactileSwitch
                        checked={Boolean(
                          academicDraft.promotion_rules
                            .require_posttest_completed
                        )}
                        onChange={() =>
                          setAcademicDraft({
                            ...academicDraft,
                            promotion_rules: {
                              ...academicDraft.promotion_rules,
                              require_posttest_completed:
                                !academicDraft.promotion_rules
                                  .require_posttest_completed,
                            },
                          })
                        }
                        label="Wajib Selesai Post-Test"
                      />
                    </div>

                    <div className="p-3.5 rounded-[18px] flex items-center justify-between gap-3 edufit-surface-subtle">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold block">
                          Wajib Ada Nilai TKJI
                        </span>
                        <span className="text-[11px] opacity-65 block mt-0.5">
                          Dikecualikan bagi tunda medis.
                        </span>
                      </div>
                      <TactileSwitch
                        checked={Boolean(
                          academicDraft.promotion_rules.require_tkji_completed
                        )}
                        onChange={() =>
                          setAcademicDraft({
                            ...academicDraft,
                            promotion_rules: {
                              ...academicDraft.promotion_rules,
                              require_tkji_completed:
                                !academicDraft.promotion_rules
                                  .require_tkji_completed,
                            },
                          })
                        }
                        label="Wajib Ada Nilai TKJI"
                      />
                    </div>
                  </div>
                </div>

                {/* Bobot Nilai */}
                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-role-accent block">
                        Pembagian Bobot Nilai Akhir (Total 100%)
                      </span>
                      <span className="text-[11px] opacity-65 block mt-0.5">
                        Video praktik hanya panduan gerakan sehingga berbobot
                        0%.
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold badge-tint-sky">
                      Video: 0%
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[18px] edufit-card-primary !rounded-[18px] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        Kelas X &amp; XI
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] edufit-tabular font-semibold ${
                          draftWeightSum1011 === 100
                            ? "badge-tint-emerald"
                            : "badge-tint-rose"
                        }`}
                      >
                        Total: {draftWeightSum1011}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { k: "pretest", label: "Pre-Test" },
                          { k: "posttest", label: "Post-Test" },
                          { k: "reflections", label: "Refleksi" },
                        ] as const
                      ).map((item) => (
                        <div key={item.k}>
                          <label className="text-[10.5px] font-medium opacity-65 block mb-1">
                            {item.label} (%)
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            value={
                              academicDraft.grading_weights.grade_10_11[item.k]
                            }
                            onChange={(e) =>
                              setAcademicDraft({
                                ...academicDraft,
                                grading_weights: {
                                  ...academicDraft.grading_weights,
                                  grade_10_11: {
                                    ...academicDraft.grading_weights
                                      .grade_10_11,
                                    [item.k]: Number(e.target.value),
                                  },
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-[18px] edufit-card-primary !rounded-[18px] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        Kelas XII (Termasuk Rancangan FITT)
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] edufit-tabular font-semibold ${
                          draftWeightSum12 === 100
                            ? "badge-tint-emerald"
                            : "badge-tint-rose"
                        }`}
                      >
                        Total: {draftWeightSum12}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { k: "pretest", label: "Pre-Test" },
                          { k: "posttest", label: "Post-Test" },
                          { k: "reflections", label: "Refleksi" },
                          { k: "fitt_program", label: "Rancangan" },
                        ] as const
                      ).map((item) => (
                        <div key={item.k}>
                          <label className="text-[10.5px] font-medium opacity-65 block mb-1">
                            {item.label} (%)
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            value={
                              academicDraft.grading_weights.grade_12[item.k]
                            }
                            onChange={(e) =>
                              setAcademicDraft({
                                ...academicDraft,
                                grading_weights: {
                                  ...academicDraft.grading_weights,
                                  grade_12: {
                                    ...academicDraft.grading_weights.grade_12,
                                    [item.k]: Number(e.target.value),
                                  },
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-surface-subtle"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Predikat Rapor */}
                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                  <span className="text-xs font-semibold text-role-accent block">
                    Kategori Predikat Rapor
                  </span>
                  <div className="space-y-2">
                    {academicDraft.predicates.map((pred, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center"
                      >
                        <div className="col-span-4 sm:col-span-3">
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            value={pred.min_score}
                            onChange={(e) => {
                              const next = [...academicDraft.predicates];
                              next[idx] = {
                                ...next[idx],
                                min_score: Number(e.target.value),
                              };
                              setAcademicDraft({
                                ...academicDraft,
                                predicates: next,
                              });
                            }}
                            className="w-full px-3 py-2.5 rounded-[12px] text-xs font-semibold edufit-tabular outline-none edufit-card-primary !rounded-[12px]"
                            placeholder="Min"
                          />
                        </div>
                        <div className="col-span-8 sm:col-span-9">
                          <input
                            required
                            type="text"
                            value={pred.label}
                            onChange={(e) => {
                              const next = [...academicDraft.predicates];
                              next[idx] = {
                                ...next[idx],
                                label: e.target.value,
                              };
                              setAcademicDraft({
                                ...academicDraft,
                                predicates: next,
                              });
                            }}
                            className="w-full px-3.5 py-2.5 rounded-[12px] text-xs font-medium outline-none edufit-card-primary !rounded-[12px]"
                            placeholder="Nama Predikat"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const def = normalizeAcademicRules(null);
                      setAcademicDraft(def);
                      setDraftStartYear(
                        parseStartYear(def.default_academic_year)
                      );
                      setDraftRadarPct(Math.round(def.radar_target * 100));
                    }}
                    className="h-12 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Kembalikan Standar
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAcademic}
                    className="h-12 px-6 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
                  >
                    <Save size={15} />
                    {isSavingAcademic ? "Menyimpan..." : "Simpan Pengaturan"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: PANDUAN BERANDA APLIKASI MOBILE
         ==================================================================== */}
      <AnimatePresence>
        {isTourModalOpen && currentTourStep && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsTourModalOpen(false)}
            />
            <motion.div
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-4xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsTourModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Panduan"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pengenalan Awal Aplikasi Mobile
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Panduan Beranda Siswa
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5 leading-relaxed">
                Ketuk salah satu area pada pratinjau layar HP untuk melihat
                sorotan sekaligus mengubah teks panduannya.
              </p>

              <form onSubmit={handleSaveFeatureTours} className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-5 flex flex-col items-center">
                    <div className="w-full max-w-[300px] rounded-[34px] border-[6px] border-[#18181b] bg-gradient-to-b from-[#1b0201] via-[#4a0704] to-[#09090b] text-white p-3.5 shadow-xl relative overflow-hidden">
                      <div className="space-y-2.5 relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 opacity-75">
                            <div className="w-7 h-7 rounded-full bg-orange-500/30 border border-orange-400/60 flex items-center justify-center text-[10px] font-semibold shrink-0">
                              S
                            </div>
                            <div className="min-w-0">
                              <div className="text-[9px] text-white/70 truncate">
                                Selamat Pagi · Kelas 12
                              </div>
                              <div className="text-[11px] font-semibold truncate">
                                Nama Siswa
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTourIndex(3)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 ${
                              activeTourIndex === 3
                                ? "bg-white text-[#8f1708] ring-2 ring-orange-400 relative z-20"
                                : "bg-white/15 text-white/70 opacity-60 hover:opacity-95"
                            }`}
                            title="Sorot Menu Cepat Kanan Atas"
                          >
                            <LayoutGrid size={13} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTourIndex(0)}
                          className={`w-full text-left p-3 rounded-[18px] transition-all cursor-pointer ${
                            activeTourIndex === 0
                              ? "bg-white/15 ring-2 ring-orange-400 relative z-20"
                              : "bg-white/8 opacity-50 hover:opacity-85"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[9px] text-white/80">
                            <span>Nilai Akhir EduFit</span>
                            <span className="text-amber-200 font-semibold">
                              TKJI Baik
                            </span>
                          </div>
                          <div className="text-2xl font-semibold edufit-tabular mt-0.5">
                            86 pt
                          </div>
                          <div className="grid grid-cols-4 gap-1 mt-2">
                            <span className="py-1 rounded-lg bg-white text-[#8f1708] text-[8.5px] font-bold text-center">
                              Mulai
                            </span>
                            <span className="py-1 rounded-lg bg-white/15 text-white text-[8.5px] font-medium text-center">
                              Rapor
                            </span>
                            <span className="py-1 rounded-lg bg-white/15 text-white text-[8.5px] font-medium text-center">
                              Latihan
                            </span>
                            <span className="py-1 rounded-lg bg-white/15 text-white text-[8.5px] font-medium text-center">
                              Alur
                            </span>
                          </div>
                        </button>

                        <div className="rounded-[22px] bg-[#141418] p-2.5 space-y-2 border border-white/10">
                          <button
                            type="button"
                            onClick={() => setActiveTourIndex(1)}
                            className={`w-full text-left p-2.5 rounded-[16px] transition-all cursor-pointer ${
                              activeTourIndex === 1
                                ? "bg-[#1f1f24] ring-2 ring-orange-400 relative z-20"
                                : "bg-white/5 opacity-50 hover:opacity-85"
                            }`}
                          >
                            <div className="grid grid-cols-3 gap-1 mb-2">
                              <span className="py-0.5 rounded-full bg-[#d94a0c] text-white text-[8.5px] font-semibold text-center">
                                Grafik
                              </span>
                              <span className="py-0.5 rounded-full bg-white/10 text-white/70 text-[8.5px] text-center">
                                5 Pos
                              </span>
                              <span className="py-0.5 rounded-full bg-white/10 text-white/70 text-[8.5px] text-center">
                                IMT
                              </span>
                            </div>
                            <div className="h-8 flex items-end gap-1.5 px-1">
                              {[48, 72, 60, 88, 70, 94].map((h, i) => (
                                <div
                                  key={i}
                                  className="flex-1 rounded-t-md bg-orange-500/80"
                                  style={{ height: `${h}%` }}
                                />
                              ))}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveTourIndex(2)}
                            className={`w-full grid grid-cols-2 gap-1.5 text-left p-1 rounded-[16px] transition-all cursor-pointer ${
                              activeTourIndex === 2
                                ? "bg-[#1f1f24] ring-2 ring-orange-400 relative z-20"
                                : "opacity-50 hover:opacity-85"
                            }`}
                          >
                            <div className="p-2 rounded-[12px] bg-white/8">
                              <Dumbbell
                                size={11}
                                className="text-orange-400 mb-1"
                              />
                              <div className="text-[8px] text-white/60">
                                Program 8 Mgg
                              </div>
                              <div className="text-[10px] font-semibold">
                                Lari 1.200m
                              </div>
                            </div>
                            <div className="p-2 rounded-[12px] bg-white/8">
                              <Layers
                                size={11}
                                className="text-sky-400 mb-1"
                              />
                              <div className="text-[8px] text-white/60">
                                Alur Belajar
                              </div>
                              <div className="text-[10px] font-semibold">
                                5/8 Tahap
                              </div>
                            </div>
                          </button>

                          <div className="p-2.5 rounded-[14px] bg-[#161619] border border-orange-400/40 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[9px]">
                              <span className="font-semibold text-orange-400">
                                Langkah {activeTourIndex + 1} dari{" "}
                                {featureToursDraft.length} ·{" "}
                                {currentTourStep.friendlyTag}
                              </span>
                              {!currentTourStep.is_active && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                  Nonaktif
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-semibold leading-snug">
                              {currentTourStep.title || "Judul belum diisi"}
                            </div>
                            <p className="text-[9.5px] text-white/75 leading-relaxed line-clamp-3">
                              {currentTourStep.description ||
                                "Penjelasan panduan belum diisi."}
                            </p>
                          </div>

                          <div className="flex justify-center pt-1">
                            <button
                              type="button"
                              onClick={() => setActiveTourIndex(4)}
                              className={`inline-flex items-center gap-2.5 py-1.5 px-3 rounded-full bg-[#16161b] border border-white/15 transition-all cursor-pointer ${
                                activeTourIndex === 4
                                  ? "ring-2 ring-orange-400 relative z-20"
                                  : "opacity-60 hover:opacity-95"
                              }`}
                            >
                              <span className="w-7 h-7 rounded-full bg-[#d94a0c] text-white flex items-center justify-center">
                                <Home size={12} />
                              </span>
                              <span className="w-7 h-7 rounded-full text-white/70 flex items-center justify-center">
                                <BookOpen size={12} />
                              </span>
                              <span className="w-7 h-7 rounded-full text-white/70 flex items-center justify-center">
                                <User size={12} />
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {featureToursDraft.map((step, idx) => {
                        const selected = activeTourIndex === idx;
                        return (
                          <button
                            key={step.target_key}
                            type="button"
                            onClick={() => setActiveTourIndex(idx)}
                            className={`px-3 py-2 rounded-full text-xs font-medium cursor-pointer transition-all edufit-tactile flex items-center gap-1.5 ${
                              selected
                                ? "seg-btn-active font-semibold shadow-sm"
                                : "edufit-surface-subtle"
                            }`}
                          >
                            <span className="edufit-tabular">{idx + 1}.</span>
                            <span>{step.friendlyTag}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-4 sm:p-5 rounded-[22px] edufit-surface-subtle space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold text-role-accent block">
                            Langkah {activeTourIndex + 1} dari{" "}
                            {featureToursDraft.length}
                          </span>
                          <h3 className="text-base font-semibold truncate">
                            {currentTourStep.friendlyArea}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-medium opacity-70">
                            {currentTourStep.is_active ? "Tampil" : "Sembunyi"}
                          </span>
                          <TactileSwitch
                            checked={Boolean(currentTourStep.is_active)}
                            onChange={() => {
                              const next = [...featureToursDraft];
                              next[activeTourIndex] = {
                                ...next[activeTourIndex],
                                is_active: !next[activeTourIndex].is_active,
                              };
                              setFeatureToursDraft(next);
                            }}
                            label="Aktifkan langkah panduan ini"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium opacity-75 block mb-1.5">
                          Judul Panduan
                        </label>
                        <input
                          required
                          type="text"
                          value={currentTourStep.title}
                          onChange={(e) => {
                            const next = [...featureToursDraft];
                            next[activeTourIndex] = {
                              ...next[activeTourIndex],
                              title: e.target.value,
                            };
                            setFeatureToursDraft(next);
                          }}
                          placeholder="Tulis judul singkat yang mudah dipahami siswa..."
                          className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-semibold outline-none edufit-card-primary !rounded-[16px]"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium opacity-75 block mb-1.5">
                          Penjelasan untuk Siswa
                        </label>
                        <textarea
                          required
                          rows={3}
                          value={currentTourStep.description}
                          onChange={(e) => {
                            const next = [...featureToursDraft];
                            next[activeTourIndex] = {
                              ...next[activeTourIndex],
                              description: e.target.value,
                            };
                            setFeatureToursDraft(next);
                          }}
                          placeholder="Jelaskan kegunaan bagian ini kepada siswa..."
                          className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm leading-relaxed outline-none resize-none edufit-card-primary !rounded-[16px]"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          disabled={activeTourIndex === 0}
                          onClick={() =>
                            setActiveTourIndex((i) => Math.max(0, i - 1))
                          }
                          className="h-10 px-4 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 edufit-card-primary !rounded-full edufit-tactile"
                        >
                          <ChevronLeft size={14} /> Sebelumnya
                        </button>
                        <button
                          type="button"
                          disabled={
                            activeTourIndex === featureToursDraft.length - 1
                          }
                          onClick={() =>
                            setActiveTourIndex((i) =>
                              Math.min(featureToursDraft.length - 1, i + 1)
                            )
                          }
                          className="h-10 px-4 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 edufit-card-primary !rounded-full edufit-tactile"
                        >
                          Berikutnya <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-hairline">
                  <button
                    type="button"
                    onClick={() =>
                      setFeatureToursDraft(
                        DEFAULT_FEATURE_TOURS.map((def, idx) => ({
                          ...def,
                          id: featureToursDraft[idx]?.id || null,
                        }))
                      )
                    }
                    className="h-12 px-5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Kembalikan Teks Bawaan
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingTours}
                    className="h-12 px-6 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
                  >
                    <Save size={15} />
                    {isSavingTours ? "Menyimpan..." : "Simpan Panduan"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}