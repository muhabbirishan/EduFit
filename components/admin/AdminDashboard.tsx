"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import EarlyWarningDesk, {
  type EarlyWarningItem,
} from "@/components/shared/EarlyWarningDesk";
import SplitBenchmarkBoard, {
  type BenchmarkEntityRow,
} from "@/components/shared/SplitBenchmarkBoard";
import {
  DEFAULT_ACADEMIC_RULES,
  classifyEvaluationType,
  downloadCsvFile,
  extractFittSlotCode,
  isFittWorkoutLog,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
  type AcademicRules,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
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
  Scale,
  School,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  User,
  X
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

function parseStartYear(academicYearStr: string): number {
  const m = String(academicYearStr || "").match(/(20\d{2})/);
  const parsed = m ? parseInt(m[1], 10) : 2026;
  if (!Number.isFinite(parsed) || parsed < 2020 || parsed > 2040) return 2026;
  return parsed;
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

function isMedicalHoldStatus(fieldStatus?: string | null): boolean {
  const raw = String(fieldStatus || "")
    .trim()
    .toLowerCase();
  if (!raw) return false;
  return (
    raw.includes("medis") ||
    raw.includes("tunda") ||
    raw.includes("parq") ||
    raw.includes("par-q") ||
    raw.includes("hold")
  );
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
      className={`w-12 h-7 p-0.5 rounded-full transition-colors cursor-pointer shrink-0 flex items-center ${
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

interface RawDataset {
  schools: Array<Record<string, any>>;
  schoolClassesMaster: Array<Record<string, any>>;
  profiles: Array<Record<string, any>>;
  classes: Array<Record<string, any>>;
  studentClasses: Array<Record<string, any>>;
  instruments: Array<Record<string, any>>;
  materials: Array<Record<string, any>>;
  evals: Array<Record<string, any>>;
  evalScores: Array<Record<string, any>>;
  reflections: Array<Record<string, any>>;
  metrics: Array<Record<string, any>>;
  programs: Array<Record<string, any>>;
  practices: Array<Record<string, any>>;
  videosCount: number;
  questionsCount: number;
  fittRulesCount: number;
  archivesCount: number;
}

export default function AdminDashboard() {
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
  const [adminProfile, setAdminProfile] = useState({
    full_name: "Pengelola",
    role: "Pengelola Kurikulum PJOK",
  });
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // State Pengaturan Penilaian & Kelulusan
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

  // State Panduan Beranda Siswa (Dengan Pratinjau Spotlight 3-Tab Pure Meridian)
  const [featureTours, setFeatureTours] = useState<FeatureTourStep[]>(
    normalizeFeatureTours(null)
  );
  const [featureToursDraft, setFeatureToursDraft] = useState<FeatureTourStep[]>(
    normalizeFeatureTours(null)
  );
  const [activeTourIndex, setActiveTourIndex] = useState<number>(0);
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);
  const [isSavingTours, setIsSavingTours] = useState(false);

  // Filter Cakupan & Mode Analitik
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<
    number | "all"
  >("all");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("all");
  const [isSchoolDropdownOpen, setIsSchoolDropdownOpen] = useState(false);
  const schoolDropdownRef = useRef<HTMLDivElement>(null);

  const [analyticsPanelTab, setAnalyticsPanelTab] = useState<
    "grades" | "tkji_pos" | "readiness"
  >("grades");
  const [bottomShowcaseTab, setBottomShowcaseTab] = useState<
    "modules" | "schools"
  >("modules");

  const [rawDataset, setRawDataset] = useState<RawDataset>({
    schools: [],
    schoolClassesMaster: [],
    profiles: [],
    classes: [],
    studentClasses: [],
    instruments: [],
    materials: [],
    evals: [],
    evalScores: [],
    reflections: [],
    metrics: [],
    programs: [],
    practices: [],
    videosCount: 0,
    questionsCount: 0,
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
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchEcosystemData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user) {
          const { data: myProf } = await supabase
            .from("user_profiles")
            .select("full_name")
            .eq("id", authData.user.id)
            .maybeSingle();
          if (myProf?.full_name) {
            setAdminProfile({
              full_name: myProf.full_name,
              role: "Pengelola Kurikulum PJOK",
            });
          }
        }

        const [
          schoolsRes,
          schoolClassesRes,
          profilesRes,
          classesRes,
          studentClassesRes,
          instrumentsRes,
          materialsRes,
          evalsRes,
          evalScoresRes,
          reflectionsRes,
          metricsRes,
          programsRes,
          practicesRes,
          videosCountRes,
          questionsCountRes,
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
            .select("id, school_id, role, full_name"),
          supabase.from("classes").select("id, school_id, grade_level, name"),
          supabase.from("student_classes").select("student_id, class_id"),
          supabase
            .from("master_instruments")
            .select("id, grade_level, objectives"),
          supabase
            .from("master_materials")
            .select("id, grade_level, unit_name"),
          supabase
            .from("master_evaluations")
            .select("id, grade_level, type, title"),
          supabase
            .from("student_evaluation_scores")
            .select(
              "student_id, score, submitted_at, master_evaluations(type, title, grade_level)"
            )
            .order("submitted_at", { ascending: false }),
          supabase
            .from("student_reflections")
            .select("id, student_id, material_id, unit_name, score, grade"),
          supabase
            .from("student_physical_metrics")
            .select(
              "student_id, total_tkji_score, tkji_category, bmi_category, run_60m_score, pull_up_hang_score, sit_up_score, vertical_jump_score, endurance_run_score, is_remedial, field_status, measurement_date, created_at"
            )
            .order("measurement_date", { ascending: false })
            .order("created_at", { ascending: false }),
          supabase
            .from("student_programs")
            .select(
              "id, student_id, type, status, score_analisis, score_fitt, score_pemulihan, score_evaluasi, updated_at"
            )
            .order("updated_at", { ascending: false }),
          supabase
            .from("optional_practices")
            .select(
              "id, student_id, unit_name, slot_code, algorithm_id, rpe_level, created_at"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("master_practice_videos")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("question_bank")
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
          setAcademicUpdatedAt(academicSettingsRes.data.updated_at || "");
        }

        const parsedTours = normalizeFeatureTours(featureToursRes.data || []);
        setFeatureTours(parsedTours);
        setFeatureToursDraft(parsedTours);

        setRawDataset({
          schools: schoolsRes.data || [],
          schoolClassesMaster: schoolClassesRes.data || [],
          profiles: profilesRes.data || [],
          classes: classesRes.data || [],
          studentClasses: studentClassesRes.data || [],
          instruments: instrumentsRes.data || [],
          materials: materialsRes.data || [],
          evals: evalsRes.data || [],
          evalScores: evalScoresRes.data || [],
          reflections: (reflectionsRes.data || []).filter((r: any) =>
            isValidStudentReflectionUnit(r.unit_name)
          ),
          metrics: metricsRes.data || [],
          programs: programsRes.data || [],
          practices: practicesRes.data || [],
          videosCount: videosCountRes.count || 0,
          questionsCount: questionsCountRes.count || 0,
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
            "Data Beranda Diperbarui",
            `Sinkronisasi selesai pukul ${nowLabel} WIB.`,
            "success"
          );
        }
      } catch {
        triggerDynamicIsland(
          "Gagal Memuat Data Beranda",
          "Periksa koneksi internet lalu tekan Muat Ulang.",
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchEcosystemData(false);
  }, [fetchEcosystemData]);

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
    } catch (err: any) {
      triggerDynamicIsland(
        "Gagal Menyimpan Pengaturan",
        err?.message || "Periksa koneksi internet lalu coba lagi.",
        "error"
      );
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

      const normalized = normalizeFeatureTours(refreshed || []);
      setFeatureTours(normalized);
      setFeatureToursDraft(normalized);
      setIsTourModalOpen(false);

      const activeCount = normalized.filter((t) => t.is_active).length;
      triggerDynamicIsland(
        "Panduan Siswa Tersimpan",
        `${activeCount} dari ${normalized.length} langkah panduan aktif.`,
        "success"
      );
    } catch (err: any) {
      triggerDynamicIsland(
        "Gagal Menyimpan Panduan",
        err?.message || "Periksa koneksi internet lalu coba lagi.",
        "error"
      );
    } finally {
      setIsSavingTours(false);
    }
  };

  const activeToursCount = useMemo(
    () => featureTours.filter((t) => t.is_active).length,
    [featureTours]
  );

  // ========================================================================
  // AGREGASI EKOSISTEM + EARLY WARNING TRIAGE + BENCHMARK LINTAS SEKOLAH
  // ========================================================================
  const stats = useMemo(() => {
    const {
      schools,
      schoolClassesMaster,
      profiles,
      classes,
      studentClasses,
      instruments,
      materials,
      evals,
      evalScores,
      reflections,
      metrics,
      programs,
      practices,
      videosCount,
      questionsCount,
      fittRulesCount,
      archivesCount,
    } = rawDataset;

    const kkm = academicRules.kkm_cbt;

    const schoolNameById = new Map<string, string>();
    schools.forEach((s) => schoolNameById.set(String(s.id), String(s.name)));

    const profileById = new Map<string, Record<string, any>>();
    profiles.forEach((p) => profileById.set(String(p.id), p));

    const classById = new Map<string, Record<string, any>>();
    classes.forEach((c) => classById.set(String(c.id), c));

    const studentClassObjMap = new Map<string, Record<string, any>>();
    studentClasses.forEach((sc) => {
      const cls = classById.get(String(sc.class_id));
      if (cls && !studentClassObjMap.has(String(sc.student_id))) {
        studentClassObjMap.set(String(sc.student_id), cls);
      }
    });

    const filteredProfiles =
      selectedSchoolId === "all"
        ? profiles
        : profiles.filter((p) => p.school_id === selectedSchoolId);

    const schoolStudentIds = new Set(
      filteredProfiles
        .filter((p) => String(p.role) === "siswa")
        .map((p) => String(p.id))
    );

    const totalGuru = filteredProfiles.filter(
      (p) => String(p.role) === "guru"
    ).length;

    const filteredClasses =
      selectedSchoolId === "all"
        ? classes
        : classes.filter((c) => c.school_id === selectedSchoolId);

    const activeStudentIds = new Set(
      Array.from(schoolStudentIds).filter((sId) => {
        if (selectedGradeFilter === "all") return true;
        const cls = studentClassObjMap.get(sId);
        return Number(cls?.grade_level) === selectedGradeFilter;
      })
    );

    // Evaluasi CBT (Anti false-positive + Isolasi grade_level)
    const scopedEvalScores = evalScores.filter((es) => {
      const sId = String(es.student_id || "");
      if (!activeStudentIds.has(sId)) return false;
      const evGrade = Number(es.master_evaluations?.grade_level || 0);
      if (selectedGradeFilter !== "all" && evGrade !== selectedGradeFilter) {
        return false;
      }
      const studentGrade = Number(studentClassObjMap.get(sId)?.grade_level || 0);
      if (studentGrade > 0 && evGrade > 0 && evGrade !== studentGrade) {
        return false;
      }
      return true;
    });

    let preSum = 0;
    let preCnt = 0;
    let postSum = 0;
    let postCnt = 0;
    let kkmPassCnt = 0;

    const latestPreByStudent = new Map<string, number>();
    const latestPostByStudent = new Map<string, number>();

    scopedEvalScores.forEach((ev) => {
      const sId = String(ev.student_id || "");
      const kind = classifyEvaluationType(
        ev.master_evaluations?.type,
        ev.master_evaluations?.title
      );
      const s = Number(ev.score);
      if (!Number.isFinite(s)) return;

      if (kind === "pretest" && !latestPreByStudent.has(sId)) {
        latestPreByStudent.set(sId, Math.round(s));
        preSum += s;
        preCnt++;
      } else if (kind === "posttest" && !latestPostByStudent.has(sId)) {
        latestPostByStudent.set(sId, Math.round(s));
        postSum += s;
        postCnt++;
        if (s >= kkm) kkmPassCnt++;
      }
    });

    const avgPretest = preCnt > 0 ? Math.round(preSum / preCnt) : 0;
    const avgPosttest = postCnt > 0 ? Math.round(postSum / postCnt) : 0;
    const kognitifGain = postCnt > 0 ? avgPosttest - avgPretest : 0;
    const kkmPassPct =
      postCnt > 0 ? Math.round((kkmPassCnt / postCnt) * 100) : 0;

    // Refleksi terisolasi per jenjang
    const materialGradeMap: Record<string, number> = {};
    materials.forEach((m) => {
      if (m.id && m.grade_level) {
        materialGradeMap[String(m.id)] = Number(m.grade_level);
      }
    });

    const scopedReflections = reflections.filter((r) => {
      const sId = String(r.student_id || "");
      if (!activeStudentIds.has(sId)) return false;
      const mGrade =
        materialGradeMap[String(r.material_id || "")] ??
        Number(studentClassObjMap.get(sId)?.grade_level || 0);
      if (selectedGradeFilter !== "all") {
        return mGrade === selectedGradeFilter;
      }
      return true;
    });

    const gradedReflections = scopedReflections.filter(
      (r) => r.score !== null || (r.grade && String(r.grade).trim() !== "")
    ).length;

    // Metrik Fisik terbaru per siswa
    const latestMetricByStudent = new Map<string, Record<string, any>>();
    metrics.forEach((m) => {
      const sId = String(m.student_id || "");
      if (!activeStudentIds.has(sId)) return;
      if (!latestMetricByStudent.has(sId)) {
        latestMetricByStudent.set(sId, m);
      }
    });
    const scopedLatestMetrics = Array.from(latestMetricByStudent.values());

    let tkjiSum = 0;
    let tkjiCnt = 0;
    let tkjiBaik = 0;
    let tkjiSedang = 0;
    let tkjiKurang = 0;
    let bmiNormal = 0;
    let bmiKurus = 0;
    let bmiLebih = 0;
    let medicalHoldCount = 0;
    let remedialPhysicalCount = 0;

    const posAccum = {
      run_60m: { key: "run_60m", label: "Lari 60m", sum: 0, count: 0 },
      pull_up_hang: {
        key: "pull_up_hang",
        label: "Pull-Up / Gantung",
        sum: 0,
        count: 0,
      },
      sit_up: { key: "sit_up", label: "Sit-Up 60 dtk", sum: 0, count: 0 },
      vertical_jump: {
        key: "vertical_jump",
        label: "Loncat Tegak",
        sum: 0,
        count: 0,
      },
      endurance_run: {
        key: "endurance_run",
        label: "Lari 1000m / 1200m",
        sum: 0,
        count: 0,
      },
    };

    scopedLatestMetrics.forEach((m) => {
      if (isMedicalHoldStatus(m.field_status)) medicalHoldCount++;
      if (m.is_remedial) remedialPhysicalCount++;

      const sc = Number(m.total_tkji_score) || 0;
      const tCat = String(m.tkji_category || "").toLowerCase();
      if (sc > 0) {
        tkjiSum += sc;
        tkjiCnt++;
        if (sc >= 18 || tCat.includes("baik")) tkjiBaik++;
        else if (sc >= 14 || tCat.includes("sedang")) tkjiSedang++;
        else tkjiKurang++;
      }

      const p1 = Number(m.run_60m_score) || 0;
      if (p1 > 0) {
        posAccum.run_60m.sum += p1;
        posAccum.run_60m.count++;
      }
      const p2 = Number(m.pull_up_hang_score) || 0;
      if (p2 > 0) {
        posAccum.pull_up_hang.sum += p2;
        posAccum.pull_up_hang.count++;
      }
      const p3 = Number(m.sit_up_score) || 0;
      if (p3 > 0) {
        posAccum.sit_up.sum += p3;
        posAccum.sit_up.count++;
      }
      const p4 = Number(m.vertical_jump_score) || 0;
      if (p4 > 0) {
        posAccum.vertical_jump.sum += p4;
        posAccum.vertical_jump.count++;
      }
      const p5 = Number(m.endurance_run_score) || 0;
      if (p5 > 0) {
        posAccum.endurance_run.sum += p5;
        posAccum.endurance_run.count++;
      }

      const bCat = String(m.bmi_category || "").toLowerCase();
      if (bCat.includes("normal")) bmiNormal++;
      else if (bCat.includes("kurus") || bCat.includes("under")) bmiKurus++;
      else if (
        bCat.includes("over") ||
        bCat.includes("obes") ||
        bCat.includes("lebih") ||
        bCat.includes("gemuk")
      ) {
        bmiLebih++;
      }
    });

    const tkjiPosBreakdown = Object.values(posAccum).map((p) => ({
      key: p.key,
      label: p.label,
      avg: p.count > 0 ? Number((p.sum / p.count).toFixed(2)) : 0,
      count: p.count,
      pct:
        p.count > 0
          ? Math.min(100, Math.round((p.sum / p.count / 5) * 100))
          : 0,
    }));

    const measuredPosList = tkjiPosBreakdown.filter((p) => p.count > 0);
    const weakestTkjiPos =
      measuredPosList.length > 0
        ? measuredPosList.reduce((min, item) =>
            item.avg < min.avg ? item : min
          )
        : null;

    const bmiMeasuredTotal = bmiNormal + bmiKurus + bmiLebih;
    const bmiNormalPct =
      bmiMeasuredTotal > 0
        ? Math.round((bmiNormal / bmiMeasuredTotal) * 100)
        : 0;
    const avgTkji = tkjiCnt > 0 ? Number((tkjiSum / tkjiCnt).toFixed(1)) : 0;

    // Program & Latihan FITT (seragam via isFittWorkoutLog)
    const scopedPrograms = programs.filter((p) =>
      activeStudentIds.has(String(p.student_id || ""))
    );
    const scopedPractices = practices.filter((op) =>
      activeStudentIds.has(String(op.student_id || ""))
    );

    let fittSessionsCount = 0;
    let videoLogsCount = 0;
    const recentRpeByStudent = new Map<string, number[]>();

    scopedPractices.forEach((op) => {
      const sId = String(op.student_id || "");
      if (isFittWorkoutLog(op)) {
        fittSessionsCount++;
        const rpe = Number(op.rpe_level);
        if (Number.isFinite(rpe) && rpe >= 1 && rpe <= 5) {
          const arr = recentRpeByStudent.get(sId) || [];
          if (arr.length < 2) {
            arr.push(rpe);
            recentRpeByStudent.set(sId, arr);
          }
        }
      } else if (String(op.unit_name || "").trim()) {
        videoLogsCount++;
      }
    });

    // ======================================================================
    // VIEW BARU #1: EARLY WARNING DESK (TRIAGE KASUS LINTAS SEKOLAH)
    // ======================================================================
    const triageItems: EarlyWarningItem[] = [];

    const resolveStudentContext = (sId: string) => {
      const prof = profileById.get(sId);
      const cls = studentClassObjMap.get(sId);
      const schName =
        schoolNameById.get(String(cls?.school_id || prof?.school_id || "")) ||
        "Sekolah Mitra";
      const clsName = cls?.name
        ? `${cls.name} (Kls ${cls.grade_level})`
        : "Belum masuk kelas";
      return {
        name: String(prof?.full_name || "Siswa"),
        context: `${schName} · ${clsName}`,
      };
    };

    // 1. Kasus Tunda Medis & Remedial TKJI
    scopedLatestMetrics.forEach((m) => {
      const sId = String(m.student_id || "");
      const info = resolveStudentContext(sId);
      if (isMedicalHoldStatus(m.field_status)) {
        triageItems.push({
          id: `med-${sId}`,
          category: "medical",
          studentName: info.name,
          contextLabel: info.context,
          detail: academicRules.allow_theory_on_medical_hold
            ? "Status Tunda Medis aktif. Jalur teori dan rapor tetap terbuka sesuai kebijakan."
            : "Status Tunda Medis aktif. Membutuhkan konfirmasi akses materi dari pengelola.",
          metricBadge: "Tunda Medis",
          actionLabel: "Cek Arsip",
          href: "/admin/arsip",
          priority: 1,
        });
      }
    });

    // 2. Kasus Kelelahan FITT (2 sesi terakhir RPE >= 4 atau sesi terakhir RPE = 5)
    recentRpeByStudent.forEach((rpes, sId) => {
      const isExtreme = rpes[0] === 5;
      const isConsecutiveHigh = rpes.length >= 2 && rpes[0] >= 4 && rpes[1] >= 4;
      if (isExtreme || isConsecutiveHigh) {
        const info = resolveStudentContext(sId);
        triageItems.push({
          id: `rpe-${sId}`,
          category: "fatigue",
          studentName: info.name,
          contextLabel: info.context,
          detail: isExtreme
            ? "Melaporkan kelelahan maksimal (RPE 5/5) pada sesi FITT terakhir."
            : `Beban tinggi berturut-turut (${rpes[0]}/5 & ${rpes[1]}/5) pada 2 sesi terakhir.`,
          metricBadge: `RPE ${rpes[0]}/5`,
          actionLabel: "Lihat FITT",
          href: "/admin/program",
          priority: 2,
        });
      }
    });

    // 3. Antrean Koreksi (Refleksi & Rancangan FITT belum dinilai)
    const ungradedRefByStudent = new Map<string, number>();
    scopedReflections.forEach((r) => {
      const isGraded =
        r.score !== null || (r.grade && String(r.grade).trim() !== "");
      if (!isGraded) {
        const sId = String(r.student_id || "");
        ungradedRefByStudent.set(sId, (ungradedRefByStudent.get(sId) || 0) + 1);
      }
    });

    ungradedRefByStudent.forEach((cnt, sId) => {
      const info = resolveStudentContext(sId);
      triageItems.push({
        id: `ref-pending-${sId}`,
        category: "pending_grade",
        studentName: info.name,
        contextLabel: info.context,
        detail: `${cnt} refleksi modul bacaan sudah dikirim dan menunggu penilaian Guru PJOK.`,
        metricBadge: `${cnt} Refleksi`,
        actionLabel: "Arsip",
        href: "/admin/arsip",
        priority: 3,
      });
    });

    const seenPendingProg = new Set<string>();
    scopedPrograms.forEach((p) => {
      const sId = String(p.student_id || "");
      if (seenPendingProg.has(sId)) return;
      const sumRubric =
        (Number(p.score_analisis) || 0) +
        (Number(p.score_fitt) || 0) +
        (Number(p.score_pemulihan) || 0) +
        (Number(p.score_evaluasi) || 0);
      if (sumRubric === 0) {
        seenPendingProg.add(sId);
        const info = resolveStudentContext(sId);
        triageItems.push({
          id: `prog-pending-${sId}`,
          category: "pending_grade",
          studentName: info.name,
          contextLabel: info.context,
          detail: `Rancangan FITT (${String(p.type || "awal")}) menunggu skor rubrik 4 aspek.`,
          metricBadge: "Rubrik FITT",
          actionLabel: "Program",
          href: "/admin/program",
          priority: 3,
        });
      }
    });

    // 4. Siswa Tertinggal Ujian (Sudah Pre-Test, belum Post-Test padahal Post-Test sudah berjalan)
    if (postCnt > 0) {
      latestPreByStudent.forEach((preVal, sId) => {
        if (!latestPostByStudent.has(sId)) {
          const info = resolveStudentContext(sId);
          triageItems.push({
            id: `lag-post-${sId}`,
            category: "lagging",
            studentName: info.name,
            contextLabel: info.context,
            detail: `Sudah menyelesaikan Pre-Test (${preVal}%), namun belum mengerjakan Post-Test.`,
            metricBadge: "Belum Post",
            actionLabel: "Evaluasi",
            href: "/admin/evaluasi",
            priority: 4,
          });
        }
      });
    }

    // Ringkasan per Jenjang
    const gradeSummaries = [10, 11, 12].map((g) => {
      const matCnt = materials.filter(
        (m) => Number(m.grade_level) === g
      ).length;
      const evCnt = evals.filter((e) => Number(e.grade_level) === g).length;
      const clsCnt = filteredClasses.filter(
        (c) => Number(c.grade_level) === g
      ).length;

      let gPreSum = 0;
      let gPreCnt = 0;
      let gPostSum = 0;
      let gPostCnt = 0;
      const seenPre = new Set<string>();
      const seenPost = new Set<string>();

      evalScores.forEach((ev) => {
        const sId = String(ev.student_id || "");
        if (selectedSchoolId !== "all" && !schoolStudentIds.has(sId)) return;
        if (Number(ev.master_evaluations?.grade_level) !== g) return;

        const s = Number(ev.score);
        if (!Number.isFinite(s)) return;
        const kind = classifyEvaluationType(
          ev.master_evaluations?.type,
          ev.master_evaluations?.title
        );

        if (kind === "pretest" && !seenPre.has(sId)) {
          seenPre.add(sId);
          gPreSum += s;
          gPreCnt++;
        } else if (kind === "posttest" && !seenPost.has(sId)) {
          seenPost.add(sId);
          gPostSum += s;
          gPostCnt++;
        }
      });

      const preAvg = gPreCnt > 0 ? Math.round(gPreSum / gPreCnt) : 0;
      const postAvg = gPostCnt > 0 ? Math.round(gPostSum / gPostCnt) : 0;

      return {
        grade: g,
        materialCount: matCnt,
        evalCount: evCnt,
        classCount: clsCnt,
        avgPre: preAvg,
        avgPost: postAvg,
        hasPost: gPostCnt > 0,
      };
    });

    // ======================================================================
    // VIEW BARU #4: BENCHMARK LINTAS SEKOLAH + RINGKASAN SEKOLAH MITRA
    // ======================================================================
    const allLatestMetricMap = new Map<string, Record<string, any>>();
    metrics.forEach((m) => {
      const sId = String(m.student_id || "");
      if (!allLatestMetricMap.has(sId)) {
        allLatestMetricMap.set(sId, m);
      }
    });

    const fittSlotsByStudent = new Map<string, Set<string>>();
    practices.forEach((op) => {
      if (!isFittWorkoutLog(op)) return;
      const sId = String(op.student_id || "");
      const slot =
        extractFittSlotCode(op) || String(op.unit_name || "").toLowerCase();
      if (!slot) return;
      const set = fittSlotsByStudent.get(sId) || new Set<string>();
      set.add(slot);
      fittSlotsByStudent.set(sId, set);
    });

    const schoolSummaries = schools.map((sch) => {
      const schId = String(sch.id);
      const sGuru = profiles.filter(
        (p) => p.school_id === schId && String(p.role) === "guru"
      ).length;

      const sStudentIds = new Set(
        profiles
          .filter((p) => p.school_id === schId && String(p.role) === "siswa")
          .map((p) => String(p.id))
          .filter((sId) => {
            if (selectedGradeFilter === "all") return true;
            return (
              Number(studentClassObjMap.get(sId)?.grade_level) ===
              selectedGradeFilter
            );
          })
      );

      const sRombel = classes.filter(
        (c) =>
          c.school_id === schId &&
          (selectedGradeFilter === "all" ||
            Number(c.grade_level) === selectedGradeFilter)
      ).length;

      const sMasterKelas = schoolClassesMaster.filter(
        (scm) => scm.school_id === schId
      ).length;

      let sPreSum = 0;
      let sPreCnt = 0;
      let sPostSum = 0;
      let sPostCnt = 0;
      let sKkmPassed = 0;
      const seenPre = new Set<string>();
      const seenPost = new Set<string>();

      evalScores.forEach((ev) => {
        const sId = String(ev.student_id || "");
        if (!sStudentIds.has(sId)) return;
        const evGrade = Number(ev.master_evaluations?.grade_level || 0);
        if (
          selectedGradeFilter !== "all" &&
          evGrade !== selectedGradeFilter
        ) {
          return;
        }
        const sGrade = Number(studentClassObjMap.get(sId)?.grade_level || 0);
        if (sGrade > 0 && evGrade > 0 && evGrade !== sGrade) return;

        const scoreVal = Number(ev.score);
        if (!Number.isFinite(scoreVal)) return;
        const kind = classifyEvaluationType(
          ev.master_evaluations?.type,
          ev.master_evaluations?.title
        );

        if (kind === "pretest" && !seenPre.has(sId)) {
          seenPre.add(sId);
          sPreSum += scoreVal;
          sPreCnt++;
        } else if (kind === "posttest" && !seenPost.has(sId)) {
          seenPost.add(sId);
          sPostSum += scoreVal;
          sPostCnt++;
          if (scoreVal >= kkm) sKkmPassed++;
        }
      });

      let sTkjiSum = 0;
      let sTkjiCnt = 0;
      let grade12Students = 0;
      let fittPctSum = 0;

      sStudentIds.forEach((sId) => {
        const m = allLatestMetricMap.get(sId);
        const tkjiVal = Number(m?.total_tkji_score || 0);
        if (tkjiVal > 0) {
          sTkjiSum += tkjiVal;
          sTkjiCnt++;
        }
        if (Number(studentClassObjMap.get(sId)?.grade_level) === 12) {
          grade12Students++;
          const doneSlots = Math.min(24, fittSlotsByStudent.get(sId)?.size || 0);
          fittPctSum += (doneSlots / 24) * 100;
        }
      });

      const avgPre = sPreCnt > 0 ? Math.round(sPreSum / sPreCnt) : null;
      const avgPost = sPostCnt > 0 ? Math.round(sPostSum / sPostCnt) : null;
      const avgGain =
        avgPre !== null && avgPost !== null ? avgPost - avgPre : null;
      const kkmPct =
        sPostCnt > 0 ? Math.round((sKkmPassed / sPostCnt) * 100) : 0;
      const avgTkjiVal =
        sTkjiCnt > 0 ? Number((sTkjiSum / sTkjiCnt).toFixed(1)) : null;
      const fittCompletionPct =
        grade12Students > 0 ? Math.round(fittPctSum / grade12Students) : null;

      return {
        id: schId,
        name: String(sch.name),
        type: String(sch.school_type || "SMA"),
        address: String(sch.address || "Alamat belum diisi"),
        guruCount: sGuru,
        siswaCount: sStudentIds.size,
        classCount: sRombel,
        masterClassCount: sMasterKelas,
        avgPre,
        avgPost,
        avgGain,
        kkmPassPct: kkmPct,
        avgTkjiScore: avgTkjiVal,
        fittCompletionPct,
      };
    });

    const benchmarkRows: BenchmarkEntityRow[] = schoolSummaries.map((s) => ({
      id: s.id,
      name: s.name,
      subtitle: `${s.type} · ${s.guruCount} Guru · ${s.classCount} Kelas`,
      badgeText: s.type,
      studentCount: s.siswaCount,
      kkmPassPct: s.kkmPassPct,
      avgPreScore: s.avgPre,
      avgPostScore: s.avgPost,
      avgGain: s.avgGain,
      avgTkjiScore: s.avgTkjiScore,
      fittCompletionPct: s.fittCompletionPct,
    }));

    const scopedMaterialsCount =
      selectedGradeFilter === "all"
        ? materials.length
        : materials.filter((m) => Number(m.grade_level) === selectedGradeFilter)
            .length;
    const scopedEvalsCount =
      selectedGradeFilter === "all"
        ? evals.length
        : evals.filter((e) => Number(e.grade_level) === selectedGradeFilter)
            .length;
    const scopedInstrumentsCount =
      selectedGradeFilter === "all"
        ? instruments.length
        : instruments.filter(
            (i) => Number(i.grade_level) === selectedGradeFilter
          ).length;

    const adminModulesCards = [
      {
        id: "institusi",
        code: "Sekolah & Guru",
        spineClass: "edufit-grade-11-accent",
        badgeClass: "badge-tint-emerald",
        title: "Sekolah & Guru PJOK",
        desc: `${schools.length} Sekolah Mitra · ${schoolClassesMaster.length} Daftar Kelas`,
        metricLeftLabel: "Guru PJOK",
        metricLeftVal: `${totalGuru}`,
        metricRightLabel: "Kelas Aktif",
        metricRightVal: `${filteredClasses.length}`,
        ready: schools.length > 0 && totalGuru > 0,
        href: "/admin/institusi",
      },
      {
        id: "instrumen",
        code: "Kisi-Kisi",
        spineClass: "edufit-grade-11-accent",
        badgeClass: "badge-tint-sky",
        title: "Capaian & Tujuan Belajar",
        desc: "Dokumen Capaian Pembelajaran (Fase E & F) dan indikator penilaian",
        metricLeftLabel: "Jenjang Terisi",
        metricLeftVal: `${scopedInstrumentsCount} Kls`,
        metricRightLabel: "Status",
        metricRightVal: scopedInstrumentsCount > 0 ? "Siap" : "Kosong",
        ready: scopedInstrumentsCount > 0,
        href: "/admin/instrumen",
      },
      {
        id: "materi",
        code: "Modul Bacaan",
        spineClass: "edufit-grade-10-accent",
        badgeClass: "badge-tint-amber",
        title: "Modul Materi Siswa",
        desc: "Unit bacaan interaktif dengan pratinjau langsung aplikasi HP siswa",
        metricLeftLabel: "Unit Materi",
        metricLeftVal: `${scopedMaterialsCount}`,
        metricRightLabel: "Refleksi Dinilai",
        metricRightVal: `${gradedReflections}/${scopedReflections.length}`,
        ready: scopedMaterialsCount > 0,
        href: "/admin/materi",
      },
      {
        id: "praktik",
        code: "Panduan Gerak",
        spineClass: "edufit-grade-11-accent",
        badgeClass: "badge-tint-violet",
        title: "Katalog Video Praktik",
        desc: "Panduan teknik gerakan & koreksi kesalahan (bobot nilai 0%)",
        metricLeftLabel: "Jumlah Video",
        metricLeftVal: `${videosCount}`,
        metricRightLabel: "Catatan Latihan",
        metricRightVal: `${videoLogsCount}`,
        ready: videosCount > 0,
        href: "/admin/praktik",
      },
      {
        id: "evaluasi",
        code: "Bank Soal",
        spineClass: "edufit-grade-12-accent",
        badgeClass: "badge-tint-sky",
        title: "Ujian Pre-Test & Post-Test",
        desc: "Paket ujian pemahaman yang terhubung ke kode Tujuan Pembelajaran",
        metricLeftLabel: "Paket Ujian",
        metricLeftVal: `${scopedEvalsCount}`,
        metricRightLabel: "Butir Soal",
        metricRightVal: `${questionsCount}`,
        ready: scopedEvalsCount > 0 && questionsCount > 0,
        href: "/admin/evaluasi",
      },
      {
        id: "program",
        code: "Latihan 8 Minggu",
        spineClass: "edufit-grade-12-accent",
        badgeClass: "badge-tint-emerald",
        title: "Program Latihan FITT",
        desc: "Resep latihan adaptif 8 minggu Kelas XII berbasis hasil TKJI & IMT",
        metricLeftLabel: "Daftar Resep",
        metricLeftVal: fittRulesCount.toLocaleString("id-ID"),
        metricRightLabel: "Sesi Tuntas",
        metricRightVal: `${fittSessionsCount}`,
        ready: fittRulesCount > 0,
        href: "/admin/program",
      },
    ];

    const readyModulesCount = adminModulesCards.filter((m) => m.ready).length;
    const curriculumReadinessPct = Math.round(
      (readyModulesCount / adminModulesCards.length) * 100
    );

    return {
      totalSchools: schools.length,
      totalGuru,
      totalSiswa: activeStudentIds.size,
      totalClasses: filteredClasses.length,
      scopedMaterialsCount,
      scopedEvalsCount,
      videosCount,
      questionsCount,
      fittRulesCount,
      archivesCount,
      avgPretest,
      avgPosttest,
      preCnt,
      postCnt,
      kognitifGain,
      kkmPassPct,
      totalReflections: scopedReflections.length,
      gradedReflections,
      tkjiMeasuredCount: tkjiCnt,
      avgTkji,
      tkjiBaik,
      tkjiSedang,
      tkjiKurang,
      tkjiPosBreakdown,
      weakestTkjiPos,
      medicalHoldCount,
      remedialPhysicalCount,
      bmiNormal,
      bmiKurus,
      bmiLebih,
      bmiMeasuredTotal,
      bmiNormalPct,
      totalPrograms: scopedPrograms.length,
      fittSessionsCount,
      videoLogsCount,
      gradeSummaries,
      schoolSummaries,
      benchmarkRows,
      triageItems,
      adminModulesCards,
      readyModulesCount,
      curriculumReadinessPct,
    };
  }, [rawDataset, selectedSchoolId, selectedGradeFilter, academicRules]);

  const handleExportCSV = () => {
    const w1011 = academicRules.grading_weights.grade_10_11;
    const w12 = academicRules.grading_weights.grade_12;
    downloadCsvFile(
      `Rekap_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ["Indikator Ringkasan", "Nilai"],
        ["Tahun Ajaran Aktif", academicRules.default_academic_year],
        ["KKM Ujian (%)", academicRules.kkm_cbt],
        [
          "Batas Nilai Naik Kelas (%)",
          academicRules.promotion_rules.min_final_score,
        ],
        [
          "Jaga Progres Tetap Terbuka",
          academicRules.prevent_stage_relock ? "Aktif" : "Nonaktif",
        ],
        [
          "Bobot Kelas X-XI (Pre/Post/Refleksi/Video)",
          `${w1011.pretest}% / ${w1011.posttest}% / ${w1011.reflections}% / 0%`,
        ],
        [
          "Bobot Kelas XII (Pre/Post/Refleksi/FITT/Video)",
          `${w12.pretest}% / ${w12.posttest}% / ${w12.reflections}% / ${w12.fitt_program}% / 0%`,
        ],
        ["Total Sekolah Mitra", stats.totalSchools],
        ["Total Guru PJOK", stats.totalGuru],
        ["Total Siswa Aktif", stats.totalSiswa],
        ["Total Kelas Aktif", stats.totalClasses],
        ["Total Unit Materi", stats.scopedMaterialsCount],
        ["Total Paket Ujian", stats.scopedEvalsCount],
        ["Total Butir Soal", stats.questionsCount],
        ["Total Video Panduan", stats.videosCount],
        ["Total Resep Latihan 8 Minggu", stats.fittRulesCount],
        ["Total Arsip Tersimpan", stats.archivesCount],
        ["Rata-rata Pre-Test (%)", stats.avgPretest],
        ["Rata-rata Post-Test (%)", stats.avgPosttest],
        ["Ketuntasan KKM (%)", stats.kkmPassPct],
        ["Rata-rata Skor TKJI (/25)", stats.avgTkji],
        [
          "Komponen Fisik Terlemah",
          stats.weakestTkjiPos
            ? `${stats.weakestTkjiPos.label} (${stats.weakestTkjiPos.avg}/5)`
            : "Belum ada data",
        ],
        ["Siswa Tunda Medis", stats.medicalHoldCount],
        ["Siswa Remedial Fisik", stats.remedialPhysicalCount],
        ["Siswa IMT Normal", stats.bmiNormal],
        ["Siswa IMT Kurus", stats.bmiKurus],
        ["Siswa IMT Berlebih", stats.bmiLebih],
      ]
    );
    triggerDynamicIsland(
      "Rekap Berhasil Diunduh",
      "Berkas CSV UTF-8 siap dibuka di Excel.",
      "success"
    );
  };

  if (!mounted) return null;

  if (isLoading) {
    return (
      <div className="edufit-admin-theme h-[55vh] flex items-center justify-center font-light text-lg sm:text-2xl tracking-tight opacity-60">
        Menyiapkan Beranda Pengelola...
      </div>
    );
  }

  const activeSchoolObj =
    selectedSchoolId === "all"
      ? null
      : stats.schoolSummaries.find((s) => s.id === selectedSchoolId);

  const currentTourStep =
    featureToursDraft[activeTourIndex] || featureToursDraft[0];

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
          ZONA 1: COMMAND HEADER & 3 ANGKA UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium mb-2 opacity-75">
            <span className="font-semibold text-role-accent">
              Pusat Kurikulum PJOK
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <School size={13.5} className="text-role-accent shrink-0" />
              <span className="truncate">
                {activeSchoolObj
                  ? `${activeSchoolObj.name} (${activeSchoolObj.type})`
                  : `TA ${academicRules.default_academic_year} · KKM ${academicRules.kkm_cbt}`}
              </span>
            </span>
            <span className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => fetchEcosystemData(true)}
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw size={12} />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>

          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl font-light tracking-tight leading-[1.1] break-words">
            Halo,{" "}
            <span className="font-semibold">
              {adminProfile.full_name || "Pengelola"}
            </span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <Link
            href="/admin/institusi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none group-hover:text-role-accent transition-colors">
              {stats.totalSchools}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Sekolah Mitra
            </div>
          </Link>

          <Link
            href="/admin/institusi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {stats.totalGuru}
            </div>
            <div className="text-xs font-medium opacity-65 mt-2">
              Guru PJOK
            </div>
          </Link>

          <Link
            href="/admin/institusi"
            className="group block min-w-0 edufit-tactile"
          >
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none group-hover:text-role-accent transition-colors">
              {stats.totalSiswa}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              {selectedGradeFilter === "all"
                ? "Siswa Aktif"
                : `Siswa Kls ${selectedGradeFilter}`}
            </div>
          </Link>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: FILTER CAKUPAN 1 BARIS + 4 RINGKASAN INDIKATOR
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="rounded-[22px] p-4 sm:p-5 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] mb-6 relative z-20"
        ref={schoolDropdownRef}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-4 mb-4 border-b border-hairline">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75 shrink-0">
              <SlidersHorizontal size={14} className="text-role-accent" />
              <span>Cakupan:</span>
            </div>

            {/* Filter Jenjang */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
              {(
                [
                  { val: "all", label: "Semua" },
                  { val: 10, label: "Kls 10" },
                  { val: 11, label: "Kls 11" },
                  { val: 12, label: "Kls 12" },
                ] as const
              ).map((g) => {
                const active = selectedGradeFilter === g.val;
                return (
                  <button
                    key={String(g.val)}
                    type="button"
                    onClick={() => setSelectedGradeFilter(g.val)}
                    className={`py-1.5 px-3 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            {/* Dropdown Sekolah */}
            <div className="relative flex-1 sm:max-w-xs min-w-0">
              <button
                type="button"
                onClick={() => setIsSchoolDropdownOpen(!isSchoolDropdownOpen)}
                className="w-full h-9 px-3.5 rounded-full text-xs font-semibold flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
              >
                <span className="truncate">
                  {activeSchoolObj
                    ? activeSchoolObj.name
                    : `Semua Sekolah (${stats.totalSchools})`}
                </span>
                <ChevronDown
                  size={15}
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
                    <div
                      onClick={() => {
                        setSelectedSchoolId("all");
                        setIsSchoolDropdownOpen(false);
                      }}
                      className={`px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                        selectedSchoolId === "all"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Semua Sekolah ({stats.totalSchools})
                    </div>
                    {stats.schoolSummaries.map((sch) => (
                      <div
                        key={sch.id}
                        onClick={() => {
                          setSelectedSchoolId(sch.id);
                          setIsSchoolDropdownOpen(false);
                        }}
                        className={`px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                          selectedSchoolId === sch.id
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        <span className="truncate">{sch.name}</span>
                        <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                          {sch.siswaCount} Siswa
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Aksi Cepat Pengelola */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAcademicModal}
              className="h-9 px-3.5 rounded-full text-xs font-semibold edufit-surface-subtle hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Settings2 size={13.5} /> Aturan Penilaian
            </button>
            <button
              type="button"
              onClick={openTourModal}
              className="h-9 px-3.5 rounded-full text-xs font-semibold edufit-surface-subtle hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Compass size={13.5} /> Panduan Siswa ({activeToursCount}/5)
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="h-9 px-4 rounded-full text-xs font-semibold btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Download size={13.5} /> Rekap CSV
            </button>
          </div>
        </div>

        {/* 4 Indikator Inti (Tabular Bersih, Bebas Polkadot) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between text-[11px] opacity-65 mb-1">
              <span>Kesiapan Kurikulum</span>
              <span className="font-semibold text-role-accent edufit-tabular">
                {stats.readyModulesCount}/6
              </span>
            </div>
            <div className="text-2xl font-semibold edufit-tabular">
              {stats.curriculumReadinessPct}%
            </div>
            <p className="text-[11px] opacity-65 mt-0.5 truncate">
              {stats.scopedMaterialsCount} materi · {stats.questionsCount} soal
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between text-[11px] opacity-65 mb-1">
              <span>Teori Pre → Post</span>
              <span
                className={`font-semibold edufit-tabular ${
                  stats.kognitifGain >= 0
                    ? "text-emerald-accent"
                    : "text-rose-500"
                }`}
              >
                {stats.postCnt > 0
                  ? stats.kognitifGain >= 0
                    ? `+${stats.kognitifGain} pt`
                    : `${stats.kognitifGain} pt`
                  : `KKM ${academicRules.kkm_cbt}`}
              </span>
            </div>
            <div className="text-2xl font-semibold edufit-tabular">
              {stats.avgPretest}% → {stats.avgPosttest}%
            </div>
            <p className="text-[11px] opacity-65 mt-0.5 truncate">
              Ketuntasan KKM: {stats.kkmPassPct}% ({stats.postCnt} peserta)
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between text-[11px] opacity-65 mb-1">
              <span>Kebugaran TKJI &amp; IMT</span>
              <span className="font-semibold text-sky-accent edufit-tabular">
                {stats.tkjiMeasuredCount} Teruji
              </span>
            </div>
            <div className="text-2xl font-semibold edufit-tabular">
              {stats.avgTkji > 0 ? `${stats.avgTkji}/25` : "—"}
            </div>
            <p className="text-[11px] opacity-65 mt-0.5 truncate">
              {stats.weakestTkjiPos
                ? `Terlemah: ${stats.weakestTkjiPos.label} (${stats.weakestTkjiPos.avg}/5)`
                : `IMT Normal: ${stats.bmiNormalPct}%`}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
            <div className="flex items-center justify-between text-[11px] opacity-65 mb-1">
              <span>Perlu Tindak Lanjut</span>
              <span
                className={`font-semibold edufit-tabular ${
                  stats.medicalHoldCount > 0
                    ? "text-rose-500"
                    : "text-emerald-accent"
                }`}
              >
                {stats.medicalHoldCount} Medis
              </span>
            </div>
            <div className="text-2xl font-semibold edufit-tabular">
              {stats.triageItems.length} Kasus
            </div>
            <p className="text-[11px] opacity-65 mt-0.5 truncate">
              {stats.remedialPhysicalCount} remedial ·{" "}
              {stats.totalReflections - stats.gradedReflections} belum dinilai
            </p>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 3: WORKSPACE ASIMETRIS (8 KOLOM ANALITIK + BENCHMARK : 4 KOLOM TRIAGE)
         ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-7 relative z-10 items-start">
        {/* KOLOM KIRI (8 KOLOM): ANALITIK MENDALAM + SPLIT BENCHMARK BOARD */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Panel Analitik 3-Mode */}
          <motion.section
            {...staggerReveal(2)}
            className="rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-role-accent mb-0.5">
                  <BrainCircuit size={14} />
                  <span>Diagnostik Kurikulum &amp; Fisik</span>
                </div>
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight">
                  {analyticsPanelTab === "grades"
                    ? "Capaian Ujian per Jenjang Kelas"
                    : analyticsPanelTab === "tkji_pos"
                    ? "Profil Rata-Rata 5 Pos TKJI"
                    : "Kesiapan Sistem, TKJI & Komposisi IMT"}
                </h2>
              </div>

              <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
                {(
                  [
                    { key: "grades", label: "Jenjang" },
                    { key: "tkji_pos", label: "5 Pos TKJI" },
                    { key: "readiness", label: "IMT & Distribusi" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setAnalyticsPanelTab(t.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      analyticsPanelTab === t.key
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {analyticsPanelTab === "grades" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {stats.gradeSummaries.map((row) => {
                  const isSel = selectedGradeFilter === row.grade;
                  const gain = row.hasPost ? row.avgPost - row.avgPre : null;
                  return (
                    <button
                      key={row.grade}
                      type="button"
                      onClick={() =>
                        setSelectedGradeFilter(isSel ? "all" : row.grade)
                      }
                      className={`edufit-exam-ledger text-left cursor-pointer ${
                        isSel ? "ring-2 ring-[var(--role-accent-solid)]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-role-accent">
                          Kelas {row.grade}
                        </span>
                        <span className="text-[11px] opacity-65 edufit-tabular">
                          {row.classCount} Rombel · {row.materialCount} Unit
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 edufit-tabular">
                        <div>
                          <span className="text-[10.5px] opacity-60 block">
                            Pre-Test
                          </span>
                          <span className="text-xl font-medium">
                            {row.avgPre}%
                          </span>
                        </div>
                        <TrendingUp
                          size={15}
                          className={
                            gain !== null && gain >= 0
                              ? "text-emerald-accent"
                              : "opacity-40"
                          }
                        />
                        <div className="text-right">
                          <span className="text-[10.5px] opacity-60 block">
                            Post-Test
                          </span>
                          <span className="text-xl font-semibold text-role-accent">
                            {row.hasPost ? `${row.avgPost}%` : "—"}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded-full bg-[var(--ref-card-subtle)] overflow-hidden">
                          <div
                            className="h-full chart-fill-sky rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, row.avgPre)}%` }}
                          />
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--ref-card-subtle)] overflow-hidden">
                          <div
                            className="h-full chart-fill-role rounded-full transition-all duration-500"
                            style={{
                              width: `${
                                row.hasPost ? Math.min(100, row.avgPost) : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {analyticsPanelTab === "tkji_pos" && (
              <div className="space-y-3">
                {stats.tkjiPosBreakdown.map((pos) => {
                  const isWeakest =
                    stats.weakestTkjiPos &&
                    stats.weakestTkjiPos.key === pos.key;
                  return (
                    <div
                      key={pos.key}
                      className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{pos.label}</span>
                          {isWeakest && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold badge-tint-rose">
                              Titik Terlemah
                            </span>
                          )}
                        </div>
                        <span className="edufit-tabular text-role-accent shrink-0">
                          {pos.count > 0
                            ? `${pos.avg} / 5 (${pos.count} siswa)`
                            : "Belum teruji"}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isWeakest ? "bg-rose-500" : "chart-fill-role"
                          }`}
                          style={{ width: `${pos.pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {analyticsPanelTab === "readiness" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Distribusi Kategori TKJI</span>
                    <span className="edufit-tabular text-role-accent">
                      {stats.tkjiMeasuredCount} Siswa
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center edufit-tabular">
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-emerald-accent">
                        {stats.tkjiBaik}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">Baik</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-role-accent">
                        {stats.tkjiSedang}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">
                        Sedang
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-rose-500">
                        {stats.tkjiKurang}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">
                        Kurang
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Komposisi IMT Siswa</span>
                    <span className="edufit-tabular text-emerald-accent">
                      {stats.bmiNormalPct}% Normal
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center edufit-tabular">
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-sky-accent">
                        {stats.bmiKurus}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">Kurus</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-emerald-accent">
                        {stats.bmiNormal}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">
                        Normal
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ref-card-bg)]">
                      <div className="text-xl font-semibold text-amber-500">
                        {stats.bmiLebih}
                      </div>
                      <div className="text-[11px] opacity-65 mt-0.5">Lebih</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.section>

          {/* VIEW BARU #4: SPLIT BENCHMARK BOARD LINTAS SEKOLAH */}
          <motion.div {...staggerReveal(3)}>
            <SplitBenchmarkBoard
              title="Papan Komparasi Sekolah Mitra"
              subtitle="Bandingkan ketuntasan KKM, kenaikan Pre → Post, skor TKJI, dan konsistensi latihan FITT antar sekolah"
              entityLabel="Sekolah"
              kkmThreshold={academicRules.kkm_cbt}
              rows={stats.benchmarkRows}
              csvFilenamePrefix="Benchmark_Sekolah_EduFit"
              onSelectEntity={(row) =>
                setSelectedSchoolId((prev) =>
                  prev === row.id ? "all" : row.id
                )
              }
              onExportSuccess={(cnt) =>
                triggerDynamicIsland(
                  "Benchmark Riset Diunduh",
                  `${cnt} sekolah mitra diekspor ke format CSV Excel.`,
                  "success"
                )
              }
            />
          </motion.div>
        </div>

        {/* KOLOM KANAN (4 KOLOM): VIEW BARU #1 EARLY WARNING DESK + PANEL KEBIJAKAN */}
        <div className="xl:col-span-4 space-y-5 min-w-0">
          <motion.div {...staggerReveal(2)}>
            <EarlyWarningDesk
              title="Perlu Perhatian Hari Ini"
              subtitle="Deteksi otomatis tunda medis, kelelahan RPE tinggi, antrean koreksi, dan ujian tertinggal"
              items={stats.triageItems}
              maxVisible={6}
            />
          </motion.div>

          {/* Panel Tata Kelola Kebijakan & Arsip */}
          <motion.section
            {...staggerReveal(4)}
            className="rounded-[24px] p-5 bg-[#091e4c] text-white space-y-4 border border-white/10"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-300">
                Kebijakan Akademik Aktif
              </span>
              <span className="text-xs font-semibold edufit-tabular text-white/80">
                TA {academicRules.default_academic_year}
              </span>
            </div>

            <div className="space-y-2.5 text-xs text-white/85">
              <div className="flex items-center justify-between gap-2 py-2 border-b border-white/10">
                <span className="inline-flex items-center gap-2">
                  <Lock size={14} className="text-sky-300 shrink-0" />
                  <span>Proteksi Progres Siswa</span>
                </span>
                <strong className="text-white">
                  {academicRules.prevent_stage_relock ? "Aktif" : "Standar"}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-2 py-2 border-b border-white/10">
                <span className="inline-flex items-center gap-2">
                  <Scale size={14} className="text-sky-300 shrink-0" />
                  <span>Batas Naik Kelas (Video 0%)</span>
                </span>
                <strong className="text-white edufit-tabular">
                  &ge; {academicRules.promotion_rules.min_final_score}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-2 py-2 border-b border-white/10">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={14} className="text-sky-300 shrink-0" />
                  <span>Akses Teori Tunda Medis</span>
                </span>
                <strong className="text-white">
                  {academicRules.allow_theory_on_medical_hold
                    ? "Diizinkan"
                    : "Terkunci"}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-2 py-1.5">
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-300 shrink-0" />
                  <span>Tunda Medis / Remedial</span>
                </span>
                <strong className="text-white edufit-tabular">
                  {stats.medicalHoldCount} / {stats.remedialPhysicalCount}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2 pt-1">
              <Link
                href="/admin/arsip"
                className="h-11 px-4 rounded-full text-xs font-semibold bg-sky-400 hover:bg-sky-300 text-[#030917] inline-flex items-center justify-center gap-2 transition-colors edufit-tactile"
              >
                <Archive size={14} />
                <span>Arsip &amp; Kelulusan ({stats.archivesCount})</span>
                <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                onClick={openAcademicModal}
                className="h-10 px-4 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/16 text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer edufit-tactile"
              >
                <Settings2 size={14} /> Ubah Aturan Penilaian
              </button>
            </div>
          </motion.section>
        </div>
      </div>

      {/* ====================================================================
          ZONA 4: VARIASI KARTU — EDITORIAL BOOK CARD & ROSTER BOARDING STRIP
         ==================================================================== */}
      <motion.div
        {...staggerReveal(5)}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-3 relative z-10"
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold text-role-accent mb-0.5">
            Navigasi Modul &amp; Institusi
          </div>
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
            {bottomShowcaseTab === "modules"
              ? `Komponen Kurikulum (${stats.readyModulesCount}/6 Siap)`
              : `Daftar Sekolah Mitra (${stats.schoolSummaries.length})`}
          </h3>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2">
            <button
              type="button"
              onClick={() => setBottomShowcaseTab("modules")}
              className={`text-xs font-semibold transition-opacity cursor-pointer ${
                bottomShowcaseTab === "modules"
                  ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                  : "opacity-50 hover:opacity-85"
              }`}
            >
              6 Bagian Kurikulum
            </button>
            <button
              type="button"
              onClick={() => setBottomShowcaseTab("schools")}
              className={`text-xs font-semibold transition-opacity cursor-pointer ${
                bottomShowcaseTab === "schools"
                  ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                  : "opacity-50 hover:opacity-85"
              }`}
            >
              Sekolah Mitra ({stats.schoolSummaries.length})
            </button>
          </div>
        </div>

        <Link
          href={
            bottomShowcaseTab === "modules"
              ? "/admin/materi"
              : "/admin/institusi"
          }
          className="w-full sm:w-auto h-10 px-5 text-xs font-semibold flex items-center justify-center gap-2 shadow-sm btn-role-primary shrink-0 edufit-tactile"
        >
          <Layers size={15} strokeWidth={2.2} />
          <span>
            {bottomShowcaseTab === "modules"
              ? "Buka CMS Materi"
              : "Kelola Sekolah"}
          </span>
        </Link>
      </motion.div>

      {bottomShowcaseTab === "modules" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
          {stats.adminModulesCards.map((mod) => (
            <Link
              key={mod.id}
              href={mod.href}
              className={`edufit-book-card ${mod.spineClass} min-h-[205px] group`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${mod.badgeClass}`}
                  >
                    {mod.code}
                  </span>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--ref-card-subtle)] group-hover:bg-[var(--role-accent-soft)] group-hover:text-role-accent transition-colors shrink-0">
                    <ArrowUpRight size={15} />
                  </div>
                </div>

                <h4 className="text-lg font-semibold tracking-tight leading-snug mb-1">
                  {mod.title}
                </h4>
                <p className="text-xs opacity-70 leading-relaxed line-clamp-2">
                  {mod.desc}
                </p>
              </div>

              <div className="flex items-end justify-between gap-2 border-t border-hairline pt-3.5 mt-4 edufit-tabular">
                <div>
                  <div className="text-[11px] opacity-60">
                    {mod.metricLeftLabel}
                  </div>
                  <div className="text-xl font-semibold leading-tight">
                    {mod.metricLeftVal}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] opacity-60">
                    {mod.metricRightLabel}
                  </div>
                  <div className="text-lg font-semibold text-role-accent leading-tight">
                    {mod.metricRightVal}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : stats.schoolSummaries.length === 0 ? (
        <div className="flex items-center justify-center p-10 rounded-[22px] border border-dashed border-hairline opacity-60 text-center text-sm">
          Belum ada sekolah mitra terdaftar di sistem.
        </div>
      ) : (
        <div className="space-y-2.5 relative z-10">
          {stats.schoolSummaries.map((sch) => {
            const isSelected = selectedSchoolId === sch.id;
            return (
              <div
                key={sch.id}
                onClick={() =>
                  setSelectedSchoolId(isSelected ? "all" : sch.id)
                }
                className={`edufit-roster-strip flex-col sm:flex-row sm:items-center cursor-pointer ${
                  sch.type.toUpperCase() === "SMK"
                    ? "edufit-grade-11-accent"
                    : "edufit-grade-10-accent"
                } ${isSelected ? "ring-2 ring-[var(--role-accent-solid)]" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-semibold truncate">
                      {sch.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold badge-tint-role shrink-0">
                      {sch.type}
                    </span>
                  </div>
                  <p className="text-xs opacity-65 truncate mt-0.5">
                    {sch.address}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 edufit-tabular shrink-0">
                  <div>
                    <span className="text-[10.5px] opacity-60 block">Guru</span>
                    <span className="text-sm font-semibold">
                      {sch.guruCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] opacity-60 block">
                      Kelas
                    </span>
                    <span className="text-sm font-semibold">
                      {sch.classCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] opacity-60 block">
                      Siswa
                    </span>
                    <span className="text-sm font-semibold text-role-accent">
                      {sch.siswaCount}
                    </span>
                  </div>
                  <Link
                    href="/admin/institusi"
                    onClick={(e) => e.stopPropagation()}
                    className="h-8 px-3 rounded-full text-xs font-semibold bg-[var(--ref-card-subtle)] hover:bg-[var(--role-accent-soft)] hover:text-role-accent inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Kelola</span>
                    <ArrowUpRight size={13} />
                  </Link>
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsAcademicModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Pengaturan"
              >
                <X size={17} />
              </button>

              <div className="flex flex-wrap items-center gap-2 mb-1 pr-10">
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
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1.5 pr-8">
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
                    <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold badge-tint-role">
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
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold badge-tint-sky">
                      Video: 0%
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[18px] edufit-card-primary !rounded-[18px] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        Kelas X &amp; XI
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] edufit-tabular font-semibold ${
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
                        className={`px-2 py-0.5 rounded-lg text-[11px] edufit-tabular font-semibold ${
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
          MODAL 2: PANDUAN BERANDA SISWA (PRATINJAU 3-TAB FLOATING GLASS DOCK)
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.28, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-4xl max-h-[92vh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsTourModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                aria-label="Tutup Panduan"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Pengenalan Awal Aplikasi Siswa
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1.5 pr-8">
                Panduan Beranda Siswa
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5 leading-relaxed">
                Ketuk salah satu area pada pratinjau layar HP (Pure Meridian +
                3-Tab Dock) untuk melihat sorotan sekaligus mengubah teks
                panduannya.
              </p>

              <form onSubmit={handleSaveFeatureTours} className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* PRATINJAU HP PURE MERIDIAN + 3-TAB FLOATING GLASS DOCK */}
                  <div className="lg:col-span-5 flex flex-col items-center">
                    <div className="w-full max-w-[300px] rounded-[34px] border-[6px] border-[#18181b] bg-gradient-to-b from-[#1b0201] via-[#4a0704] to-[#09090b] text-white p-3.5 shadow-xl relative overflow-hidden">
                      <div className="space-y-2.5 relative z-10">
                        {/* Header & Tombol Menu (Langkah 4) */}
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

                        {/* Area Indeks Utama (Langkah 1) */}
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

                        {/* Sliding Sheet Area */}
                        <div className="rounded-[22px] bg-[#141418] p-2.5 space-y-2 border border-white/10">
                          {/* Area Grafik & IMT (Langkah 2) */}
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

                          {/* Area Pintasan 2 Kartu (Langkah 3) */}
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

                          {/* Balon Pratinjau Teks Panduan */}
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

                          {/* 3-Item Floating Glass Dock (Selaras main.dart) */}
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

                  {/* KOLOM KANAN: EDITOR TEKS PANDUAN */}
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
                          className="h-9 px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 edufit-card-primary !rounded-full edufit-tactile"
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
                          className="h-9 px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 edufit-card-primary !rounded-full edufit-tactile"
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
                    {isSavingTours ? "Menyimpan..." : "Simpan Panduan Siswa"}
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