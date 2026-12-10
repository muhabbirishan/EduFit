"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Grid3X3,
  LayoutGrid,
  MoveHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  Target,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BENTO_SHOWCASE_CLASSES,
  DEFAULT_ACADEMIC_RULES,
  classifyEvaluationType,
  cleanDisplayClassName,
  downloadCsvFile,
  extractClassYearLabel,
  fetchAllRowsByIdChunks,
  getGradeBadgeClass,
  normalizeAcademicRules,
  type AcademicRulesConfig,
} from "./guruShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const staggerReveal = (index: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.44,
    delay: Math.min(index, 10) * 0.05,
    ease: MOBILE_FLUID_EASE,
  },
});

function useAnimatedNumber(
  target: number,
  durationMs: number = 540,
  decimals: number = 0
): number {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const [display, setDisplay] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = safeTarget;

    if (Math.abs(endVal - startVal) < 0.001) {
      currentRef.current = endVal;
      setDisplay(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextRaw = startVal + (endVal - startVal) * eased;
      const factor = Math.pow(10, decimals);
      const rounded = Math.round(nextRaw * factor) / factor;

      currentRef.current = nextRaw;
      setDisplay(progress >= 1 ? endVal : rounded);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = endVal;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [safeTarget, durationMs, decimals]);

  return display;
}

const TP_COLOR_PALETTE = [
  {
    badgeClass: "badge-tint-role",
    textClass: "text-role-accent",
    ringVar: "var(--role-accent-solid)",
  },
  {
    badgeClass: "badge-tint-sky",
    textClass: "text-sky-accent",
    ringVar: "var(--ref-chart-sky)",
  },
  {
    badgeClass: "badge-tint-emerald",
    textClass: "text-emerald-accent",
    ringVar: "var(--ref-chart-emerald)",
  },
  {
    badgeClass: "badge-tint-violet",
    textClass: "text-violet-accent",
    ringVar: "var(--ref-chart-violet)",
  },
  {
    badgeClass: "badge-tint-rose",
    textClass: "text-rose-accent",
    ringVar: "var(--ref-chart-rose)",
  },
  {
    badgeClass: "badge-tint-amber",
    textClass: "text-gold-accent",
    ringVar: "var(--ref-chart-gold)",
  },
] as const;

interface TeacherClassRow {
  id: string;
  name: string;
  grade_level: number;
  class_code?: string | null;
  created_at?: string | null;
}

interface TpAggregateRow {
  code: string;
  desc: string;
  preCorrect: number;
  preTotal: number;
  prePct: number;
  postCorrect: number;
  postTotal: number;
  postPct: number;
  gainPct: number;
}

interface StudentAnswerDetail {
  questionId: string;
  tpCode: string;
  questionText: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
}

interface StudentTheoryRow {
  studentId: string;
  fullName: string;
  email: string;
  gender: "L" | "P";
  classId: string;
  className: string;
  gradeLevel: number;
  pretestScore: number | null;
  pretestDate: string | null;
  pretestEvalRecordId: string | null;
  posttestScore: number | null;
  posttestDate: string | null;
  posttestEvalRecordId: string | null;
  gain: number | null;
  isKkmPassed: boolean;
  statusKey: "tuntas" | "remedial" | "pre_only" | "belum";
  tpBreakdown: TpAggregateRow[];
  tpMap: Record<string, TpAggregateRow>;
  preAnswers: StudentAnswerDetail[];
  postAnswers: StudentAnswerDetail[];
}

interface RawStudentAnswer {
  id: string;
  student_evaluation_id: string | null;
  question_id: string | null;
  selected_option: string | null;
  is_correct: boolean;
}

export default function TeoriPage() {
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

  const [academicRules, setAcademicRules] = useState<AcademicRulesConfig>(
    DEFAULT_ACADEMIC_RULES
  );
  const academicRulesRef = useRef<AcademicRulesConfig>(DEFAULT_ACADEMIC_RULES);
  const [isInitialized, setIsInitialized] = useState(false);

  const [classes, setClasses] = useState<TeacherClassRow[]>([]);
  const [gradeFilter, setGradeFilter] = useState<number | "all">("all");
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const classDropdownRef = useRef<HTMLDivElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [studentsList, setStudentsList] = useState<StudentTheoryRow[]>([]);
  const [classTpStats, setClassTpStats] = useState<TpAggregateRow[]>([]);
  const [selectedTpCode, setSelectedTpCode] = useState<string | null>(null);
  const [evalMeta, setEvalMeta] = useState<{
    preTitle: string;
    postTitle: string;
    preQCount: number;
    postQCount: number;
    gradeCount: number;
  }>({
    preTitle: "Pre-Test",
    postTitle: "Post-Test",
    preQCount: 0,
    postQCount: 0,
    gradeCount: 1,
  });

  const [gaugeMode, setGaugeMode] = useState<"kkm" | "post" | "pre">("kkm");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "tuntas" | "remedial" | "belum"
  >("all");
  const [viewMode, setViewMode] = useState<"bento" | "table" | "heatmap">(
    "bento"
  );
  const [heatmapExamMode, setHeatmapExamMode] = useState<"post" | "pre">(
    "post"
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedStudent, setSelectedStudent] =
    useState<StudentTheoryRow | null>(null);
  const [modalTab, setModalTab] = useState<"tp" | "post_ans" | "pre_ans">("tp");
  const [focusedModalTp, setFocusedModalTp] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        classDropdownRef.current &&
        !classDropdownRef.current.contains(e.target as Node)
      ) {
        setIsClassDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    async function initTeacherClasses() {
      setIsLoading(true);
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || !active) {
          if (active) setIsLoading(false);
          return;
        }

        const [clsRes, rulesRes] = await Promise.all([
          supabase
            .from("classes")
            .select("id, name, grade_level, class_code, created_at")
            .eq("guru_id", user.id)
            .order("grade_level", { ascending: true })
            .order("created_at", { ascending: false }),
          supabase
            .from("app_settings")
            .select("value")
            .eq("key", "academic_rules")
            .maybeSingle(),
        ]);

        if (!active) return;
        if (clsRes.error) throw clsRes.error;

        const parsedRules = normalizeAcademicRules(rulesRes.data?.value);
        academicRulesRef.current = parsedRules;
        setAcademicRules(parsedRules);

        const data = (clsRes.data as TeacherClassRow[]) || [];
        setClasses(data);

        const qClassId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("classId")
            : null;
        const matchedFromUrl = qClassId
          ? data.find((c) => c.id === qClassId) || null
          : null;

        if (matchedFromUrl) {
          setGradeFilter(Number(matchedFromUrl.grade_level) || "all");
          setSelectedClassId(matchedFromUrl.id);
        } else {
          setGradeFilter("all");
          setSelectedClassId("all");
        }

        setIsInitialized(true);
        if (data.length === 0) setIsLoading(false);
      } catch {
        if (active) {
          triggerDynamicIsland(
            "Gagal Memuat Kelas",
            "Periksa koneksi internet lalu muat ulang halaman.",
            "error"
          );
          setIsLoading(false);
        }
      }
    }
    initTeacherClasses();
    return () => {
      active = false;
    };
  }, [triggerDynamicIsland]);

  const filteredClassesList = useMemo(() => {
    if (gradeFilter === "all") return classes;
    return classes.filter((c) => Number(c.grade_level) === gradeFilter);
  }, [classes, gradeFilter]);

  const selectedClass = useMemo(() => {
    if (selectedClassId === "all") return null;
    return filteredClassesList.find((c) => c.id === selectedClassId) || null;
  }, [filteredClassesList, selectedClassId]);

  const targetClasses = useMemo(() => {
    if (selectedClass) return [selectedClass];
    return filteredClassesList;
  }, [selectedClass, filteredClassesList]);

  const targetClassesRef = useRef<TeacherClassRow[]>([]);
  targetClassesRef.current = targetClasses;

  const targetClassesKey = useMemo(
    () => targetClasses.map((c) => c.id).join(","),
    [targetClasses]
  );

  const isMultiClassMode = selectedClass === null && targetClasses.length > 1;

  const handleGradeFilterChange = (g: number | "all") => {
    setGradeFilter(g);
    const nextList =
      g === "all"
        ? classes
        : classes.filter((c) => Number(c.grade_level) === g);

    if (g === "all") {
      setSelectedClassId("all");
      return;
    }

    if (nextList.length === 1) {
      setSelectedClassId(nextList[0].id);
    } else {
      setSelectedClassId("all");
    }
  };

  const handleSelectSpecificClass = (classIdOrAll: string) => {
    setSelectedClassId(classIdOrAll);
    setIsClassDropdownOpen(false);
  };

  const fetchClassesTheoryData = useCallback(
    async (
      targetClsList: TeacherClassRow[],
      kkmValue: number,
      notifySuccess = false
    ) => {
      if (!targetClsList || targetClsList.length === 0) {
        setStudentsList([]);
        setClassTpStats([]);
        setSelectedTpCode(null);
        setEvalMeta({
          preTitle: "Pre-Test",
          postTitle: "Post-Test",
          preQCount: 0,
          postQCount: 0,
          gradeCount: 0,
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const classIds = targetClsList.map((c) => c.id);
        const classById = new Map<string, TeacherClassRow>();
        const gradeLevelsSet = new Set<number>();
        targetClsList.forEach((c) => {
          classById.set(c.id, c);
          gradeLevelsSet.add(Number(c.grade_level) || 10);
        });
        const gradeLevels = Array.from(gradeLevelsSet).sort((a, b) => a - b);

        const [scRows, instRes, evalsRes] = await Promise.all([
          fetchAllRowsByIdChunks<any>(
            classIds,
            async (chunk, from, to) =>
              await supabase
                .from("student_classes")
                .select(
                  "student_id, class_id, user_profiles(id, full_name, email, gender)"
                )
                .in("class_id", chunk)
                .range(from, to)
          ),
          supabase
            .from("master_instruments")
            .select("grade_level, objectives")
            .in("grade_level", gradeLevels),
          supabase
            .from("master_evaluations")
            .select("id, title, type, grade_level")
            .in("grade_level", gradeLevels)
            .order("created_at", { ascending: true }),
        ]);

        if (instRes.error) throw instRes.error;
        if (evalsRes.error) throw evalsRes.error;

        // Deduplikasi defensif berdasarkan student_id
        const uniqueScMap = new Map<string, Record<string, any>>();
        scRows.forEach((r: any) => {
          const sId = String(r.student_id || "");
          if (sId && !uniqueScMap.has(sId)) {
            uniqueScMap.set(sId, r);
          }
        });
        const scList = Array.from(uniqueScMap.values());
        const studentIds = scList.map((r) => String(r.student_id));

        // Peta deskripsi TP per jenjang + fallback kode langsung
        const tpDescByGradeCode = new Map<string, string>();
        const tpDescFallback = new Map<string, string>();
        (instRes.data || []).forEach((inst: any) => {
          const gNum = Number(inst.grade_level) || 10;
          let rawObj: unknown = inst.objectives;
          if (typeof rawObj === "string") {
            try {
              rawObj = JSON.parse(rawObj);
            } catch {
              rawObj = [];
            }
          }
          if (Array.isArray(rawObj)) {
            rawObj.forEach((item: Record<string, unknown>) => {
              const code = String(item?.code ?? "")
                .trim()
                .toUpperCase();
              const text = String(item?.text ?? "").trim();
              if (code && text) {
                tpDescByGradeCode.set(`${gNum}::${code}`, text);
                if (!tpDescFallback.has(code)) tpDescFallback.set(code, text);
              }
            });
          }
        });

        const resolveTpDesc = (gradeNum: number, code: string) =>
          tpDescByGradeCode.get(`${gradeNum}::${code}`) ||
          tpDescFallback.get(code) ||
          `Tujuan Pembelajaran ${code}`;

        // Pemetaan paket evaluasi Pre-Test & Post-Test per grade_level
        const evalsRaw = (evalsRes.data as Array<Record<string, any>>) || [];
        const preEvalByGrade = new Map<number, Record<string, any>>();
        const postEvalByGrade = new Map<number, Record<string, any>>();

        evalsRaw.forEach((ev) => {
          const gNum = Number(ev.grade_level) || 10;
          const kind = classifyEvaluationType(ev.type, ev.title);
          if (kind === "pretest" && !preEvalByGrade.has(gNum)) {
            preEvalByGrade.set(gNum, ev);
          } else if (kind === "posttest" && !postEvalByGrade.has(gNum)) {
            postEvalByGrade.set(gNum, ev);
          }
        });

        const preEvalIdSet = new Set<string>(
          Array.from(preEvalByGrade.values()).map((e) => String(e.id))
        );
        const postEvalIdSet = new Set<string>(
          Array.from(postEvalByGrade.values()).map((e) => String(e.id))
        );
        const evalIds = Array.from(new Set([...preEvalIdSet, ...postEvalIdSet]));

        let questionsRaw: Array<Record<string, any>> = [];
        let scoresRaw: Array<Record<string, any>> = [];

        if (evalIds.length > 0 || studentIds.length > 0) {
          const [qData, sData] = await Promise.all([
            evalIds.length > 0
              ? fetchAllRowsByIdChunks<any>(
                  evalIds,
                  async (chunk, from, to) =>
                    await supabase
                      .from("question_bank")
                      .select(
                        "id, evaluation_id, learning_objective_code, question_text, correct_answer"
                      )
                      .in("evaluation_id", chunk)
                      .order("created_at", { ascending: true })
                      .range(from, to)
                )
              : Promise.resolve([]),
            studentIds.length > 0
              ? fetchAllRowsByIdChunks<any>(
                  studentIds,
                  async (chunk, from, to) =>
                    await supabase
                      .from("student_evaluation_scores")
                      .select(
                        "id, student_id, evaluation_id, score, status, submitted_at, master_evaluations(id, type, title, grade_level)"
                      )
                      .in("student_id", chunk)
                      .order("submitted_at", { ascending: false })
                      .range(from, to)
                )
              : Promise.resolve([]),
          ]);
          questionsRaw = qData;
          scoresRaw = sData;
        }

        const questionById: Record<string, Record<string, any>> = {};
        let preQCount = 0;
        let postQCount = 0;
        questionsRaw.forEach((q) => {
          questionById[String(q.id)] = q;
          const evId = String(q.evaluation_id || "");
          if (preEvalIdSet.has(evId)) preQCount++;
          if (postEvalIdSet.has(evId)) postQCount++;
        });

        const singleGrade = gradeLevels.length === 1 ? gradeLevels[0] : null;
        setEvalMeta({
          preTitle: singleGrade
            ? String(
                preEvalByGrade.get(singleGrade)?.title ||
                  `Pre-Test Kelas ${singleGrade}`
              )
            : "Pre-Test Lintas Jenjang",
          postTitle: singleGrade
            ? String(
                postEvalByGrade.get(singleGrade)?.title ||
                  `Post-Test Kelas ${singleGrade}`
              )
            : "Post-Test Lintas Jenjang",
          preQCount,
          postQCount,
          gradeCount: gradeLevels.length,
        });

        if (studentIds.length === 0) {
          setStudentsList([]);
          setClassTpStats([]);
          setSelectedTpCode(null);
          setIsLoading(false);
          return;
        }

        // Peta kelas tiap siswa agar pencocokan evaluasi ketat pada jenjang siswa
        const studentGradeById = new Map<string, number>();
        scList.forEach((item) => {
          const clsObj =
            classById.get(String(item.class_id || "")) || targetClsList[0];
          studentGradeById.set(
            String(item.student_id),
            Number(clsObj?.grade_level) || 10
          );
        });

        const preScoreByStudent: Record<string, Record<string, any>> = {};
        const postScoreByStudent: Record<string, Record<string, any>> = {};

        scoresRaw.forEach((sc) => {
          if (sc.score === null || sc.score === undefined) return;
          const sId = String(sc.student_id || "");
          const stuGrade = studentGradeById.get(sId);
          if (!stuGrade) return;

          const evId = String(sc.evaluation_id || "");
          const evGrade = Number(sc.master_evaluations?.grade_level || 0);
          const kind = classifyEvaluationType(
            sc.master_evaluations?.type,
            sc.master_evaluations?.title
          );

          const expectedPre = preEvalByGrade.get(stuGrade);
          const expectedPost = postEvalByGrade.get(stuGrade);

          const isMatchPre =
            (expectedPre && evId === String(expectedPre.id)) ||
            (evGrade === stuGrade && kind === "pretest");
          const isMatchPost =
            (expectedPost && evId === String(expectedPost.id)) ||
            (evGrade === stuGrade && kind === "posttest");

          if (isMatchPre && !preScoreByStudent[sId]) {
            preScoreByStudent[sId] = sc;
          }
          if (isMatchPost && !postScoreByStudent[sId]) {
            postScoreByStudent[sId] = sc;
          }
        });

        const relevantEvalRecordIds = Array.from(
          new Set([
            ...Object.values(preScoreByStudent).map((r) => String(r.id || "")),
            ...Object.values(postScoreByStudent).map((r) => String(r.id || "")),
          ])
        ).filter(Boolean);

        // Chunked + paginated query bebas batas 1.000 baris & panjang URL
        let answersRaw: RawStudentAnswer[] = [];
        if (relevantEvalRecordIds.length > 0) {
          answersRaw = await fetchAllRowsByIdChunks<RawStudentAnswer>(
            relevantEvalRecordIds,
            async (chunk, from, to) => {
              const { data, error } = await supabase
                .from("student_answers")
                .select(
                  "id, student_evaluation_id, question_id, selected_option, is_correct"
                )
                .in("student_evaluation_id", chunk)
                .range(from, to);
              return {
                data: (data as RawStudentAnswer[] | null) ?? null,
                error,
              };
            }
          );
        }

        const answersByEvalRecord: Record<string, RawStudentAnswer[]> = {};
        answersRaw.forEach((ans) => {
          const recId = String(ans.student_evaluation_id || "");
          if (!recId) return;
          if (!answersByEvalRecord[recId]) answersByEvalRecord[recId] = [];
          answersByEvalRecord[recId].push(ans);
        });

        const classTpMap: Record<
          string,
          {
            desc: string;
            preC: number;
            preT: number;
            postC: number;
            postT: number;
          }
        > = {};

        const ensureClassTp = (code: string, gradeNum: number) => {
          if (!classTpMap[code]) {
            classTpMap[code] = {
              desc: resolveTpDesc(gradeNum, code),
              preC: 0,
              preT: 0,
              postC: 0,
              postT: 0,
            };
          }
          return classTpMap[code];
        };

        const rows: StudentTheoryRow[] = scList
          .map((item) => {
            const sId = String(item.student_id);
            const prof = item.user_profiles || {};
            const stuClass =
              classById.get(String(item.class_id || "")) || targetClsList[0];
            const gradeLevel = Number(stuClass?.grade_level) || 10;
            const cleanClsName = cleanDisplayClassName(stuClass?.name);

            const rawGender = String(prof.gender || "L")
              .trim()
              .toUpperCase();
            const gender: "L" | "P" = rawGender.startsWith("P") ? "P" : "L";

            const preRec = preScoreByStudent[sId] || null;
            const postRec = postScoreByStudent[sId] || null;

            const preVal =
              preRec?.score !== null && preRec?.score !== undefined
                ? Math.round(Number(preRec.score))
                : null;
            const postVal =
              postRec?.score !== null && postRec?.score !== undefined
                ? Math.round(Number(postRec.score))
                : null;
            const gain =
              preVal !== null && postVal !== null ? postVal - preVal : null;

            const isKkmPassed = postVal !== null && postVal >= kkmValue;
            const statusKey: StudentTheoryRow["statusKey"] =
              postVal !== null
                ? isKkmPassed
                  ? "tuntas"
                  : "remedial"
                : preVal !== null
                ? "pre_only"
                : "belum";

            const studentTpMap: Record<
              string,
              { preC: number; preT: number; postC: number; postT: number }
            > = {};

            const ensureStudentTp = (code: string) => {
              if (!studentTpMap[code]) {
                studentTpMap[code] = { preC: 0, preT: 0, postC: 0, postT: 0 };
              }
              return studentTpMap[code];
            };

            const mapAnswers = (
              evalRecordId: string | null,
              isPost: boolean
            ): StudentAnswerDetail[] => {
              if (!evalRecordId) return [];
              const list = answersByEvalRecord[String(evalRecordId)] || [];
              return list.map((a) => {
                const q = questionById[String(a.question_id)] || {};
                const tpCode = String(q.learning_objective_code || "UMUM")
                  .trim()
                  .toUpperCase();
                const isRight = Boolean(a.is_correct);

                const stTp = ensureStudentTp(tpCode);
                const clsTp = ensureClassTp(tpCode, gradeLevel);
                if (isPost) {
                  stTp.postT += 1;
                  clsTp.postT += 1;
                  if (isRight) {
                    stTp.postC += 1;
                    clsTp.postC += 1;
                  }
                } else {
                  stTp.preT += 1;
                  clsTp.preT += 1;
                  if (isRight) {
                    stTp.preC += 1;
                    clsTp.preC += 1;
                  }
                }

                return {
                  questionId: String(a.question_id || ""),
                  tpCode,
                  questionText: String(
                    q.question_text || "Butir soal ujian"
                  ),
                  selectedOption: String(a.selected_option || "-")
                    .trim()
                    .toUpperCase(),
                  correctOption: String(q.correct_answer || "-")
                    .trim()
                    .toUpperCase(),
                  isCorrect: isRight,
                };
              });
            };

            const preAnswers = mapAnswers(
              preRec?.id ? String(preRec.id) : null,
              false
            );
            const postAnswers = mapAnswers(
              postRec?.id ? String(postRec.id) : null,
              true
            );

            const tpBreakdown: TpAggregateRow[] = Object.entries(studentTpMap)
              .map(([code, st]) => {
                const prePct =
                  st.preT > 0 ? Math.round((st.preC / st.preT) * 100) : 0;
                const postPct =
                  st.postT > 0 ? Math.round((st.postC / st.postT) * 100) : 0;
                return {
                  code,
                  desc: resolveTpDesc(gradeLevel, code),
                  preCorrect: st.preC,
                  preTotal: st.preT,
                  prePct,
                  postCorrect: st.postC,
                  postTotal: st.postT,
                  postPct,
                  gainPct: st.postT > 0 ? postPct - prePct : 0,
                };
              })
              .sort((a, b) => a.code.localeCompare(b.code));

            const tpMap: Record<string, TpAggregateRow> = {};
            tpBreakdown.forEach((row) => {
              tpMap[row.code] = row;
            });

            return {
              studentId: sId,
              fullName: String(prof.full_name || "Siswa"),
              email: String(prof.email || "-"),
              gender,
              classId: stuClass?.id || String(item.class_id || ""),
              className: cleanClsName,
              gradeLevel,
              pretestScore: preVal,
              pretestDate: preRec?.submitted_at
                ? String(preRec.submitted_at)
                : null,
              pretestEvalRecordId: preRec?.id ? String(preRec.id) : null,
              posttestScore: postVal,
              posttestDate: postRec?.submitted_at
                ? String(postRec.submitted_at)
                : null,
              posttestEvalRecordId: postRec?.id ? String(postRec.id) : null,
              gain,
              isKkmPassed,
              statusKey,
              tpBreakdown,
              tpMap,
              preAnswers,
              postAnswers,
            };
          })
          .sort((a, b) => a.fullName.localeCompare(b.fullName));

        const aggTpList: TpAggregateRow[] = Object.entries(classTpMap)
          .map(([code, st]) => {
            const prePct =
              st.preT > 0 ? Math.round((st.preC / st.preT) * 100) : 0;
            const postPct =
              st.postT > 0 ? Math.round((st.postC / st.postT) * 100) : 0;
            return {
              code,
              desc: st.desc,
              preCorrect: st.preC,
              preTotal: st.preT,
              prePct,
              postCorrect: st.postC,
              postTotal: st.postT,
              postPct,
              gainPct: st.postT > 0 ? postPct - prePct : 0,
            };
          })
          .sort((a, b) => a.code.localeCompare(b.code));

        setStudentsList(rows);
        setClassTpStats(aggTpList);
        setSelectedTpCode((prev) =>
          prev && aggTpList.some((t) => t.code === prev) ? prev : null
        );
        setSelectedStudent((prev) =>
          prev ? rows.find((r) => r.studentId === prev.studentId) || null : null
        );

        const nowLabel = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowLabel);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Nilai Teori Diperbarui",
            `${rows.length} siswa dari ${targetClsList.length} kelas & ${aggTpList.length} TP dimuat (KKM ${kkmValue}).`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu muat ulang.";
        triggerDynamicIsland("Gagal Memuat Data Teori", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  // Trigger tepat 1x per perubahan daftar kelas target
  useEffect(() => {
    if (!isInitialized) return;
    fetchClassesTheoryData(
      targetClassesRef.current,
      academicRulesRef.current.kkm_cbt,
      false
    );
  }, [isInitialized, targetClassesKey, fetchClassesTheoryData]);

  const stats = useMemo(() => {
    const total = studentsList.length;
    const preRows = studentsList.filter((s) => s.pretestScore !== null);
    const postRows = studentsList.filter((s) => s.posttestScore !== null);
    const tuntasRows = postRows.filter((s) => s.isKkmPassed);
    const remedialRows = postRows.filter((s) => !s.isKkmPassed);
    const belumRows = studentsList.filter((s) => s.posttestScore === null);

    const avgPre = preRows.length
      ? Math.round(
          preRows.reduce((acc, s) => acc + (s.pretestScore || 0), 0) /
            preRows.length
        )
      : 0;
    const avgPost = postRows.length
      ? Math.round(
          postRows.reduce((acc, s) => acc + (s.posttestScore || 0), 0) /
            postRows.length
        )
      : 0;
    const gain = postRows.length > 0 && preRows.length > 0 ? avgPost - avgPre : 0;
    const kkmPassPct = postRows.length
      ? Math.round((tuntasRows.length / postRows.length) * 100)
      : 0;

    return {
      total,
      preCount: preRows.length,
      postCount: postRows.length,
      tuntasCount: tuntasRows.length,
      remedialCount: remedialRows.length,
      belumCount: belumRows.length,
      avgPre,
      avgPost,
      gain,
      kkmPassPct,
    };
  }, [studentsList]);

  const filteredStudents = useMemo(() => {
    return studentsList.filter((s) => {
      if (statusFilter === "tuntas" && !s.isKkmPassed) return false;
      if (
        statusFilter === "remedial" &&
        !(s.posttestScore !== null && !s.isKkmPassed)
      ) {
        return false;
      }
      if (statusFilter === "belum" && s.posttestScore !== null) return false;

      if (
        searchQuery.trim() &&
        !s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.email.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !s.className.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [studentsList, statusFilter, searchQuery]);

  const activeTpIndex = selectedTpCode
    ? classTpStats.findIndex((t) => t.code === selectedTpCode)
    : -1;
  const activeTpObj = activeTpIndex >= 0 ? classTpStats[activeTpIndex] : null;
  const activeTpPalette =
    activeTpIndex >= 0
      ? TP_COLOR_PALETTE[activeTpIndex % TP_COLOR_PALETTE.length]
      : null;

  const activeGaugePct =
    gaugeMode === "kkm"
      ? stats.kkmPassPct
      : gaugeMode === "post"
      ? stats.avgPost
      : stats.avgPre;

  const animatedGaugePct = useAnimatedNumber(activeGaugePct, 560, 0);
  const animatedPreKpi = useAnimatedNumber(stats.avgPre, 520, 0);
  const animatedPostKpi = useAnimatedNumber(stats.avgPost, 520, 0);
  const animatedKkmKpi = useAnimatedNumber(stats.kkmPassPct, 520, 0);
  const animatedBentoPre = useAnimatedNumber(
    activeTpObj ? activeTpObj.prePct : stats.avgPre,
    480,
    0
  );
  const animatedBentoPost = useAnimatedNumber(
    activeTpObj ? activeTpObj.postPct : stats.avgPost,
    480,
    0
  );

  const handleExportTheoryCSV = () => {
    if (filteredStudents.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data nilai teori untuk diunduh.",
        "error"
      );
      return;
    }

    const kkm = academicRules.kkm_cbt;
    const rawFileLabel = selectedClass
      ? cleanDisplayClassName(selectedClass.name)
      : gradeFilter === "all"
      ? "Semua_Kelas"
      : `Semua_Kelas_${gradeFilter}`;
    const safeCls = rawFileLabel.replace(/[^a-zA-Z0-9]/g, "_");

    downloadCsvFile(
      `Rekap_Ujian_Teori_${safeCls || "Kelas"}_KKM${kkm}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      [
        [
          "Nama Lengkap",
          "Email",
          "L/P",
          "Kelas",
          "Nilai Pre-Test",
          "Nilai Post-Test",
          "Selisih Peningkatan",
          `Status Ketuntasan (KKM ${kkm})`,
          ...classTpStats.map((tp) => `Post TP ${tp.code} (%)`),
        ],
        ...filteredStudents.map((s) => [
          s.fullName,
          s.email,
          s.gender,
          s.className,
          s.pretestScore ?? "-",
          s.posttestScore ?? "-",
          s.gain !== null ? (s.gain > 0 ? `+${s.gain}` : `${s.gain}`) : "-",
          s.posttestScore === null
            ? "Belum Post-Test"
            : s.isKkmPassed
            ? `Tuntas (>= ${kkm})`
            : `Belum Tuntas (< ${kkm})`,
          ...classTpStats.map((tp) => {
            const cell = s.tpMap[tp.code];
            return cell && cell.postTotal > 0 ? `${cell.postPct}%` : "-";
          }),
        ]),
      ]
    );

    triggerDynamicIsland(
      "Rekap Teori Diunduh",
      `${filteredStudents.length} data siswa & pemetaan TP siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const kkm = academicRules.kkm_cbt;
  const midThreshold = Math.max(50, kkm - 15);

  const scopeLabelText = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (Kls ${
        selectedClass.grade_level
      } · ${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : filteredClassesList.length === 0
    ? gradeFilter === "all"
      ? "Belum Ada Ruang Kelas"
      : `Belum Ada Kelas ${gradeFilter}`
    : gradeFilter === "all"
    ? `Semua Kelas (${filteredClassesList.length} Kelas)`
    : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`;

  const dropdownButtonLabel = selectedClass
    ? `${cleanDisplayClassName(selectedClass.name)} (${extractClassYearLabel(
        selectedClass,
        academicRules.default_academic_year
      )})`
    : filteredClassesList.length === 0
    ? gradeFilter === "all"
      ? "Belum ada kelas..."
      : `Belum ada Kelas ${gradeFilter}...`
    : gradeFilter === "all"
    ? `Semua Kelas (${filteredClassesList.length} Kelas)`
    : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * circumference;
  const gaugeStrokeClass =
    gaugeMode === "kkm"
      ? "gauge-circle-emerald"
      : gaugeMode === "post"
      ? "gauge-circle-role"
      : "gauge-circle-sky";

  const openStudentDetail = (
    st: StudentTheoryRow,
    tab: "tp" | "post_ans" | "pre_ans" = "tp",
    tpCode: string | null = null
  ) => {
    setSelectedStudent(st);
    setModalTab(tab);
    setFocusedModalTp(tpCode ?? selectedTpCode);
  };

  const hasActiveFilters =
    statusFilter !== "all" ||
    searchQuery.trim() !== "" ||
    selectedTpCode !== null;

  return (
    <div className="edufit-guru-theme w-full pt-2 pb-10 sm:pb-12 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="guru"
      />

      {/* ====================================================================
          ZONA 1: HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6 sm:gap-8 pb-7 sm:pb-9 mb-7 sm:mb-9 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs sm:text-sm font-medium mb-3 sm:mb-4 opacity-80">
            <span className="font-semibold text-role-accent">
              Ujian Pemahaman &amp; Pemetaan TP
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <BookOpen size={15} className="text-role-accent shrink-0" />
              <span className="break-words">{scopeLabelText}</span>
            </span>
            <span className="opacity-45">·</span>
            <span className="edufit-tabular text-emerald-accent font-semibold">
              KKM {kkm}
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() =>
                fetchClassesTheoryData(targetClassesRef.current, kkm, true)
              }
              className="edufit-tabular text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw
                size={13}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>
          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light tracking-tight leading-[1.1] break-words">
            Evaluasi Teori <br />
            <span className="font-semibold">Pre-Test &amp; Post-Test</span>
          </h1>
        </div>

        <div className="grid grid-cols-2 min-[425px]:grid-cols-3 gap-5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-sky-accent">
              {isLoading ? "—" : `${animatedPreKpi}%`}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Pre ({stats.preCount})
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : `${animatedPostKpi}%`}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-70 mt-2 sm:mt-3">
              Post ({stats.postCount})
            </div>
          </div>

          <div className="min-w-0 col-span-2 min-[425px]:col-span-1">
            <div className="text-3xl min-[375px]:text-4xl sm:text-5xl xl:text-6xl font-light edufit-tabular tracking-tight leading-none text-emerald-accent">
              {isLoading ? "—" : `${animatedKkmKpi}%`}
            </div>
            <div className="text-xs sm:text-sm font-medium opacity-65 mt-2 sm:mt-3">
              Tuntas KKM
            </div>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 2: 4 BAR RINGKASAN COLORFUL
         ==================================================================== */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5 items-end mb-7 sm:mb-9 relative z-10"
      >
        <button
          type="button"
          onClick={() => setGaugeMode("pre")}
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Ujian Awal (Pre-Test)</span>
            <span className="edufit-tabular text-sky-accent font-semibold shrink-0">
              {evalMeta.gradeCount > 1
                ? `${evalMeta.gradeCount} Jenjang`
                : `${evalMeta.preQCount} Soal`}
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 ${
              gaugeMode === "pre"
                ? "telemetry-bar-primary-active"
                : "telemetry-bar-primary"
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight">
              {isLoading ? "—" : `${stats.avgPre}%`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-sky-300">
              {stats.preCount}/{stats.total} Siswa
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setGaugeMode("post")}
          className="lg:col-span-3 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Ujian Akhir (Post-Test)</span>
            <span
              className={`edufit-tabular font-semibold shrink-0 ${
                stats.gain >= 0 ? "text-emerald-accent" : "text-rose-accent"
              }`}
            >
              {stats.postCount > 0 && stats.preCount > 0
                ? stats.gain >= 0
                  ? `+${stats.gain} poin`
                  : `${stats.gain} poin`
                : "Belum Ujian"}
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 telemetry-bar-accent ${
              gaugeMode === "post"
                ? "ring-2 ring-[var(--role-accent-solid)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight">
              {isLoading ? "—" : `${stats.avgPost}%`}
            </span>
            <span className="text-xs sm:text-[13px] font-semibold">
              {evalMeta.gradeCount > 1
                ? `${evalMeta.postQCount} Butir`
                : `${evalMeta.postQCount} Soal`}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setGaugeMode("kkm");
            setStatusFilter(statusFilter === "remedial" ? "all" : "remedial");
            document
              .getElementById("daftar-teori-siswa")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-4 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Ketuntasan KKM (&ge; {kkm})</span>
            <span className="edufit-tabular text-emerald-accent font-semibold shrink-0">
              {stats.tuntasCount} Tuntas
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 relative overflow-hidden flex flex-wrap items-center justify-between gap-2 telemetry-bar-striped ${
              statusFilter === "remedial"
                ? "ring-2 ring-[var(--ref-chart-rose)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-light edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${stats.tuntasCount}/${stats.postCount}`}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 relative z-10 shrink-0">
              <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold badge-tint-rose">
                {stats.remedialCount} &lt; KKM
              </span>
              <span className="px-2.5 py-0.5 rounded-lg text-xs edufit-tabular font-semibold badge-tint-amber">
                {stats.belumCount} Belum
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode("heatmap");
            document
              .getElementById("daftar-teori-siswa")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="lg:col-span-2 space-y-2 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs sm:text-[13px] font-medium opacity-75 px-1">
            <span className="truncate">Indikator TP</span>
            <span className="text-violet-accent font-semibold shrink-0">
              Heatmap
            </span>
          </div>
          <div
            className={`min-h-[60px] py-3 px-5 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px] ${
              viewMode === "heatmap"
                ? "ring-2 ring-[var(--ref-chart-violet)]"
                : ""
            }`}
          >
            <span className="text-xl sm:text-2xl font-semibold edufit-tabular tracking-tight text-violet-accent">
              {classTpStats.length} TP
            </span>
            <Target size={17} className="text-violet-accent shrink-0" />
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO UTAMA (TABLET 768PX ADAPTIF 2 KOLOM PADA BENTO 3)
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 sm:gap-6 relative z-20 mb-8 sm:mb-10">
        {/* Bento 1: Filter Pilih Ruang Kelas & Unduh CSV */}
        <motion.div
          {...staggerReveal(2)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-visible flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-primary min-w-0"
        >
          <div className="relative z-30 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] font-medium opacity-80 mb-4">
              <span className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal
                  size={15}
                  className="text-role-accent shrink-0"
                />
                <span className="truncate">Pilih Ruang Kelas</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedClass ? (
                  <span
                    className={`px-2.5 py-0.5 rounded-lg edufit-tabular text-xs font-semibold ${getGradeBadgeClass(
                      selectedClass.grade_level
                    )}`}
                  >
                    Kls {selectedClass.grade_level}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-lg edufit-tabular text-xs font-semibold badge-tint-role">
                    {filteredClassesList.length} Kelas
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-lg edufit-tabular text-xs font-semibold badge-tint-emerald">
                  KKM {kkm}
                </span>
              </div>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-semibold tracking-tight mb-1.5">
              Saring Nilai Teori
            </h2>
            <p className="text-sm sm:text-[15px] mb-5 leading-relaxed opacity-70">
              Pantau perbandingan Pre-Test dan Post-Test, ketuntasan KKM, serta
              peta penguasaan per butir TP.
            </p>

            <div className="grid grid-cols-2 min-[375px]:grid-cols-4 gap-1.5 p-1.5 rounded-full mb-5 edufit-surface-subtle">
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
                  onClick={() => handleGradeFilterChange(g.val)}
                  className={`py-2 px-2 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                    gradeFilter === g.val
                      ? "seg-btn-active font-semibold shadow-sm"
                      : "seg-btn-idle"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="relative w-full" ref={classDropdownRef}>
              <button
                type="button"
                onClick={() =>
                  filteredClassesList.length > 0 &&
                  setIsClassDropdownOpen(!isClassDropdownOpen)
                }
                disabled={filteredClassesList.length === 0}
                className={`w-full bg-transparent py-2.5 text-base sm:text-lg font-medium tracking-tight cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex justify-between items-center gap-2 select-none text-left edufit-underline-select ${
                  isClassDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">{dropdownButtonLabel}</span>
                <ChevronDown
                  size={19}
                  className={`transition-transform duration-300 opacity-60 shrink-0 ${
                    isClassDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isClassDropdownOpen && filteredClassesList.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-60 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                  >
                    {filteredClassesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleSelectSpecificClass("all")}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 border-b border-hairline ${
                          selectedClassId === "all" ? "text-role-accent" : ""
                        }`}
                      >
                        <span className="truncate">
                          {gradeFilter === "all"
                            ? `Semua Kelas (${filteredClassesList.length} Kelas)`
                            : `Semua Kelas ${gradeFilter} (${filteredClassesList.length} Kelas)`}
                        </span>
                        {selectedClassId === "all" && (
                          <Check size={15} className="shrink-0" />
                        )}
                      </button>
                    )}

                    {filteredClassesList.map((cls) => (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => handleSelectSpecificClass(cls.id)}
                        className={`w-full text-left px-4 py-3 text-sm sm:text-[15px] font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-2 ${
                          selectedClassId === cls.id
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        <span className="truncate">
                          {cleanDisplayClassName(cls.name)} (Kls{" "}
                          {cls.grade_level})
                        </span>
                        <span className="text-xs edufit-tabular opacity-60 shrink-0">
                          TA{" "}
                          {extractClassYearLabel(
                            cls,
                            academicRules.default_academic_year
                          )}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportTheoryCSV}
            disabled={filteredStudents.length === 0}
            className="w-full h-12 px-5 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-35 relative z-10 btn-role-primary edufit-tactile"
          >
            <Download size={16} className="shrink-0" />
            <span className="truncate">Unduh Rekap Excel (CSV)</span>
          </button>
        </motion.div>

        {/* Bento 2: Pemetaan Penguasaan per Kode TP */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-5 xl:min-h-[430px] edufit-card-secondary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <BrainCircuit size={16} className="text-sky-accent shrink-0" />
              <span className="truncate">Penguasaan per TP</span>
            </div>
            {selectedTpCode ? (
              <button
                type="button"
                onClick={() => setSelectedTpCode(null)}
                className="px-3 py-1 rounded-full text-xs font-semibold badge-tint-rose cursor-pointer edufit-tactile"
              >
                Reset TP
              </button>
            ) : (
              stats.postCount > 0 &&
              stats.gain !== 0 && (
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-semibold edufit-tabular inline-flex items-center gap-1 shrink-0 ${
                    stats.gain > 0 ? "badge-tint-emerald" : "badge-tint-rose"
                  }`}
                >
                  <TrendingUp size={12} />
                  {stats.gain > 0 ? `+${stats.gain}` : stats.gain} pt
                </span>
              )
            )}
          </div>

          <div className="relative z-10 min-w-0">
            <div className="text-3xl sm:text-4xl font-light edufit-tabular tracking-tight leading-none">
              <span className="text-sky-accent">{animatedBentoPre}%</span>{" "}
              <span className="opacity-45">&rarr;</span>{" "}
              <span className="text-role-accent font-medium">
                {animatedBentoPost}%
              </span>
            </div>
            <p className="text-sm opacity-75 mt-2 line-clamp-2 leading-relaxed">
              {activeTpObj
                ? `${activeTpObj.code}: ${activeTpObj.desc}`
                : "Ketuk salah satu Kode TP di bawah untuk memfokuskan uraian & siswa."}
            </p>
          </div>

          <div className="space-y-2.5 relative z-10 max-h-[215px] overflow-y-auto no-scrollbar pr-0.5">
            {classTpStats.length === 0 ? (
              <div className="py-10 px-4 text-center text-sm opacity-60 rounded-[18px] edufit-card-primary !rounded-[18px]">
                Belum ada rekaman jawaban butir soal TP pada cakupan ini.
              </div>
            ) : (
              classTpStats.map((tp, idx) => {
                const isSel = selectedTpCode === tp.code;
                const isDimmed = Boolean(selectedTpCode && !isSel);
                const passedTp = tp.postPct >= kkm;
                const palette = TP_COLOR_PALETTE[idx % TP_COLOR_PALETTE.length];
                return (
                  <button
                    key={tp.code}
                    type="button"
                    onClick={() => setSelectedTpCode(isSel ? null : tp.code)}
                    style={
                      isSel
                        ? { boxShadow: `0 0 0 2px ${palette.ringVar}` }
                        : undefined
                    }
                    className={`w-full p-3.5 rounded-[18px] text-left transition-all cursor-pointer edufit-card-primary !rounded-[18px] edufit-tactile ${
                      isDimmed ? "opacity-55 hover:opacity-90" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold mb-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs edufit-tabular ${palette.badgeClass}`}
                      >
                        TP {tp.code}
                      </span>
                      <span className="edufit-tabular text-xs sm:text-[13px]">
                        <span className="text-sky-accent">
                          Pre {tp.prePct}%
                        </span>{" "}
                        &rarr;{" "}
                        <span
                          className={
                            passedTp
                              ? "text-emerald-accent"
                              : "text-role-accent"
                          }
                        >
                          Post {tp.postPct}%
                        </span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                        <motion.div
                          initial={false}
                          animate={{ width: `${Math.min(100, tp.prePct)}%` }}
                          transition={{
                            duration: 0.55,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className="h-full chart-fill-sky rounded-full"
                        />
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                        <motion.div
                          initial={false}
                          animate={{ width: `${Math.min(100, tp.postPct)}%` }}
                          transition={{
                            duration: 0.55,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className={`h-full rounded-full ${
                            passedTp ? "chart-fill-emerald" : "chart-fill-role"
                          }`}
                        />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>

        {/* Bento 3: Indeks Ketuntasan KKM (Adaptif 2 Kolom di Tablet 768px) */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-6 xl:min-h-[430px] edufit-card-primary min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div className="flex items-center gap-2 opacity-85 text-xs sm:text-sm font-semibold min-w-0">
              <Award size={16} className="text-emerald-accent shrink-0" />
              <span className="truncate">Ketuntasan KKM</span>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full w-full sm:w-auto edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "kkm", label: `KKM ${kkm}` },
                  { key: "post", label: "Post" },
                  { key: "pre", label: "Pre" },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setGaugeMode(m.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium text-center whitespace-nowrap cursor-pointer transition-all ${
                    gaugeMode === m.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5 items-center relative z-10 my-auto">
            <div className="flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                <svg
                  className="w-36 h-36 sm:w-40 sm:h-40 -rotate-90"
                  viewBox="0 0 140 140"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth="7"
                    strokeDasharray="2 5"
                    className="gauge-circle-track"
                  />
                  <motion.circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={false}
                    animate={{
                      strokeDashoffset: dashOffset,
                      strokeOpacity: activeGaugePct > 0 ? 1 : 0,
                    }}
                    transition={{
                      strokeDashoffset: {
                        duration: 0.68,
                        ease: MOBILE_FLUID_EASE,
                      },
                      strokeOpacity: {
                        duration: 0.3,
                        delay: activeGaugePct === 0 ? 0.35 : 0,
                      },
                    }}
                    className={`transition-[stroke] duration-500 ${gaugeStrokeClass}`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-3xl sm:text-4xl font-light edufit-tabular tracking-tight">
                    {isLoading ? "—" : `${animatedGaugePct}%`}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium opacity-75 text-center md:text-left xl:text-center leading-relaxed">
                {gaugeMode === "kkm"
                  ? `${stats.tuntasCount} dari ${stats.postCount} peserta Post-Test mencapai KKM ≥ ${kkm}`
                  : gaugeMode === "post"
                  ? `Rata-rata Post-Test dari ${stats.postCount} siswa`
                  : `Rata-rata Pre-Test dari ${stats.preCount} siswa`}
              </p>

              <div className="grid grid-cols-3 gap-2 text-xs sm:text-[13px] font-semibold edufit-tabular pt-3.5 border-t border-hairline text-center">
                <span className="text-emerald-accent truncate">
                  {stats.tuntasCount} Tuntas
                </span>
                <span className="text-rose-accent truncate">
                  {stats.remedialCount} &lt; KKM
                </span>
                <span className="opacity-70 truncate">
                  {stats.belumCount} Belum
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ====================================================================
          ZONA 4: DAFTAR NILAI TEORI SISWA + MODE HEATMAP TP × SISWA
         ==================================================================== */}
      <div
        id="daftar-teori-siswa"
        className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-5 sm:mb-6 gap-4 relative z-10 scroll-mt-24"
      >
        <div className="min-w-0 w-full lg:w-auto">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs sm:text-sm font-semibold text-role-accent">
              Rekapitulasi Ujian &amp; Diagnostik TP
            </span>
            {activeTpObj && activeTpPalette && (
              <span
                className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${activeTpPalette.badgeClass}`}
              >
                Fokus: TP {activeTpObj.code}
              </span>
            )}
          </div>
          <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Capaian Teori ({filteredStudents.length})
          </h3>
          <div className="flex items-center gap-x-4 gap-y-2 mt-3 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { key: "all", label: `Semua (${stats.total})` },
                {
                  key: "tuntas",
                  label: `Tuntas ≥ ${kkm} (${stats.tuntasCount})`,
                },
                {
                  key: "remedial",
                  label: `Belum Tuntas (${stats.remedialCount})`,
                },
                {
                  key: "belum",
                  label: `Belum Post-Test (${stats.belumCount})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-opacity cursor-pointer shrink-0 ${
                  statusFilter === tab.key
                    ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                    : "opacity-55 hover:opacity-85"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                  setSelectedTpCode(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold badge-tint-rose cursor-pointer shrink-0"
              >
                <RotateCcw size={11} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="grid grid-cols-3 sm:flex p-1.5 rounded-full edufit-surface-subtle shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("bento")}
              className={`px-2.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                viewMode === "bento"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <LayoutGrid size={14} className="shrink-0" /> Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-2.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                viewMode === "table"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <Table2 size={14} className="shrink-0" /> Tabel
            </button>
            <button
              type="button"
              onClick={() => setViewMode("heatmap")}
              className={`px-2.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                viewMode === "heatmap"
                  ? "seg-btn-active font-semibold"
                  : "seg-btn-idle"
              }`}
            >
              <Grid3X3 size={14} className="shrink-0" /> Heatmap
            </button>
          </div>

          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isMultiClassMode
                  ? "Cari nama, kelas, atau email..."
                  : "Cari nama atau email..."
              }
              className="w-full h-11 pl-11 pr-9 rounded-full text-sm font-medium outline-none edufit-card-primary !rounded-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-14 rounded-[26px] border border-dashed border-hairline opacity-65 animate-pulse text-center text-base">
          Memuat nilai Pre-Test, Post-Test, dan pemetaan TP...
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 p-14 rounded-[26px] border border-dashed border-hairline text-center">
          <Users className="w-10 h-10 opacity-55" />
          <div className="text-base opacity-70">
            {targetClasses.length === 0
              ? "Belum ada ruang kelas yang dibuka untuk jenjang ini."
              : "Tidak ada siswa pada pilihan saringan ini."}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
                setSelectedTpCode(null);
              }}
              className="h-10 px-5 rounded-full text-sm font-semibold btn-role-primary cursor-pointer edufit-tactile"
            >
              Tampilkan Semua Siswa
            </button>
          )}
        </div>
      ) : viewMode === "bento" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 relative z-10">
          {filteredStudents.map((st, index) => {
            const showcaseClass =
              BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];
            const statusBadgeClass =
              st.statusKey === "tuntas"
                ? "badge-tint-emerald"
                : st.statusKey === "remedial"
                ? "badge-tint-rose"
                : st.statusKey === "pre_only"
                ? "badge-tint-sky"
                : "edufit-surface-subtle";
            const statusLabel =
              st.statusKey === "tuntas"
                ? `Tuntas ≥ ${kkm}`
                : st.statusKey === "remedial"
                ? `Belum Tuntas (< ${kkm})`
                : st.statusKey === "pre_only"
                ? "Sudah Pre-Test"
                : "Belum Ujian";

            const focusedStudentTp = selectedTpCode
              ? st.tpMap[selectedTpCode]
              : null;

            return (
              <motion.article
                key={st.studentId}
                {...staggerReveal(index % 6)}
                className={`p-5 sm:p-7 rounded-[26px] flex flex-col justify-between min-h-[265px] shadow-sm relative overflow-hidden ${showcaseClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-semibold ${statusBadgeClass}`}
                    >
                      {statusLabel}
                    </span>
                    {isMultiClassMode && (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-semibold ${getGradeBadgeClass(
                          st.gradeLevel
                        )}`}
                      >
                        {st.className}
                      </span>
                    )}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold edufit-tabular ${
                      st.gender === "L" ? "badge-tint-sky" : "badge-tint-rose"
                    }`}
                  >
                    {st.gender === "L" ? "Putra" : "Putri"}
                  </span>
                </div>

                <div className="my-4 relative z-10 min-w-0 space-y-2.5">
                  <div>
                    <div className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug mb-0.5 truncate">
                      {st.fullName}
                    </div>
                    <p className="text-xs sm:text-sm opacity-65 truncate">
                      {st.email}
                    </p>
                  </div>

                  {selectedTpCode && activeTpPalette && (
                    <div
                      className={`px-3 py-2 rounded-xl text-xs edufit-tabular font-semibold flex items-center justify-between gap-2 ${activeTpPalette.badgeClass}`}
                    >
                      <span>TP {selectedTpCode}</span>
                      <span>
                        {focusedStudentTp
                          ? `Pre ${focusedStudentTp.prePct}% → Post ${focusedStudentTp.postPct}%`
                          : "Belum teruji"}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-1 edufit-tabular">
                    <div>
                      <span className="text-xs opacity-65 block mb-0.5">
                        Pre-Test
                      </span>
                      <span className="text-xl sm:text-2xl font-medium text-sky-accent">
                        {st.pretestScore !== null ? `${st.pretestScore}` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs opacity-65 block mb-0.5">
                        Post-Test
                      </span>
                      <span
                        className={`text-xl sm:text-2xl font-semibold ${
                          st.isKkmPassed
                            ? "text-emerald-accent"
                            : st.posttestScore !== null
                            ? "text-rose-accent"
                            : "opacity-60"
                        }`}
                      >
                        {st.posttestScore !== null
                          ? `${st.posttestScore}`
                          : "—"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs opacity-65 block mb-0.5">
                        Selisih
                      </span>
                      <span
                        className={`text-xl sm:text-2xl font-semibold ${
                          st.gain !== null && st.gain > 0
                            ? "text-role-accent"
                            : st.gain !== null && st.gain < 0
                            ? "text-rose-accent"
                            : "opacity-60"
                        }`}
                      >
                        {st.gain !== null
                          ? st.gain > 0
                            ? `+${st.gain}`
                            : `${st.gain}`
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 dark:border-white/10 pt-4 relative z-10">
                  <span className="text-xs edufit-tabular opacity-70 font-medium">
                    {st.tpBreakdown.length} TP Tercatat
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openStudentDetail(st, "post_ans")}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-sky cursor-pointer edufit-tactile"
                    >
                      Jawaban
                    </button>
                    <button
                      type="button"
                      onClick={() => openStudentDetail(st, "tp")}
                      className="h-9 px-3.5 rounded-full text-xs font-semibold badge-tint-role inline-flex items-center gap-1 cursor-pointer edufit-tactile"
                    >
                      <span>Peta TP</span>
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : viewMode === "table" ? (
        <div className="p-4 min-[375px]:p-5 sm:p-7 overflow-hidden relative z-10 edufit-card-primary space-y-3">
          <div className="flex items-center justify-end gap-1.5 text-[11px] opacity-60 lg:hidden">
            <MoveHorizontal size={13} />
            <span>Geser tabel ke samping untuk melihat rincian nilai</span>
          </div>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="text-xs sm:text-sm font-semibold border-b border-hairline opacity-65">
                  <th className="py-3.5 px-3">Nama Siswa</th>
                  {isMultiClassMode && <th className="py-3.5 px-3">Kelas</th>}
                  <th className="py-3.5 px-3 text-center">Pre-Test</th>
                  <th className="py-3.5 px-3 text-center">Post-Test</th>
                  <th className="py-3.5 px-3 text-center">Selisih</th>
                  <th className="py-3.5 px-3 text-center">Status (KKM {kkm})</th>
                  <th className="py-3.5 px-3 text-right">Rincian</th>
                </tr>
              </thead>
              <tbody className="text-sm sm:text-[15px]">
                {filteredStudents.map((st) => (
                  <tr
                    key={st.studentId}
                    onClick={() => openStudentDetail(st, "tp")}
                    className="border-b border-hairline hover:bg-black/[0.025] dark:hover:bg-white/[0.025] cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-3">
                      <div className="font-semibold">{st.fullName}</div>
                      <div className="text-xs opacity-60 mt-0.5">
                        {st.email}
                      </div>
                    </td>
                    {isMultiClassMode && (
                      <td className="py-4 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${getGradeBadgeClass(
                            st.gradeLevel
                          )}`}
                        >
                          {st.className}
                        </span>
                      </td>
                    )}
                    <td className="py-4 px-3 text-center edufit-tabular text-sky-accent font-medium">
                      {st.pretestScore !== null ? st.pretestScore : "—"}
                    </td>
                    <td className="py-4 px-3 text-center edufit-tabular font-semibold">
                      {st.posttestScore !== null ? st.posttestScore : "—"}
                    </td>
                    <td className="py-4 px-3 text-center edufit-tabular font-semibold">
                      {st.gain !== null
                        ? st.gain > 0
                          ? `+${st.gain}`
                          : `${st.gain}`
                        : "—"}
                    </td>
                    <td className="py-4 px-3 text-center">
                      <span
                        className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                          st.statusKey === "tuntas"
                            ? "badge-tint-emerald"
                            : st.statusKey === "remedial"
                            ? "badge-tint-rose"
                            : st.statusKey === "pre_only"
                            ? "badge-tint-sky"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        {st.statusKey === "tuntas"
                          ? "Tuntas"
                          : st.statusKey === "remedial"
                          ? `< KKM ${kkm}`
                          : st.statusKey === "pre_only"
                          ? "Pre-Test"
                          : "Belum"}
                      </span>
                    </td>
                    <td className="py-4 px-3 text-right edufit-tabular text-sm font-semibold text-role-accent">
                      {st.tpBreakdown.length} TP &rarr;
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* MATRIKS HEATMAP PENGUASAAN TP × SISWA — RESPONSIF 320PX */
        <div className="p-4 min-[375px]:p-5 sm:p-7 overflow-hidden relative z-10 edufit-card-primary space-y-4 sm:space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-hairline">
            <div className="space-y-1">
              <span className="text-xs sm:text-sm font-semibold text-role-accent block">
                Diagnostik Kolektif Kelas
              </span>
              <h4 className="text-xl sm:text-2xl font-semibold tracking-tight">
                Matriks Heatmap TP × Siswa
              </h4>
              <p className="text-xs sm:text-sm opacity-70">
                Ketuk sel nilai mana saja untuk membuka analisis butir soal dan
                pemetaan TP siswa tersebut.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex p-1.5 rounded-full edufit-surface-subtle shrink-0">
              <button
                type="button"
                onClick={() => setHeatmapExamMode("post")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                  heatmapExamMode === "post" ? "seg-btn-active" : "seg-btn-idle"
                }`}
              >
                Post-Test
              </button>
              <button
                type="button"
                onClick={() => setHeatmapExamMode("pre")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                  heatmapExamMode === "pre" ? "seg-btn-active" : "seg-btn-idle"
                }`}
              >
                Pre-Test
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded edufit-heat-high inline-block" />
              <span>Tuntas (&ge; {kkm}%)</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded edufit-heat-mid inline-block" />
              <span>
                Mendekati ({midThreshold}–{kkm - 1}%)
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded edufit-heat-low inline-block" />
              <span>Perlu Penguatan (&lt; {midThreshold}%)</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded edufit-heat-empty inline-block" />
              <span>Belum Diuji</span>
            </span>
          </div>

          {classTpStats.length === 0 ? (
            <div className="py-12 text-center text-sm opacity-65 rounded-2xl edufit-surface-subtle">
              Belum ada data jawaban per Kode TP pada cakupan ini.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-end gap-1.5 text-[11px] opacity-60 lg:hidden">
                <MoveHorizontal size={13} />
                <span>Geser tabel ke samping untuk melihat seluruh TP</span>
              </div>

              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-separate border-spacing-y-2 border-spacing-x-1 sm:border-spacing-x-1.5 whitespace-nowrap">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 bg-[var(--ref-card-solid)] py-2.5 px-2 sm:px-3 text-xs sm:text-sm font-semibold opacity-75 min-w-[116px] min-[375px]:min-w-[138px] sm:min-w-[170px]">
                        Nama Siswa
                      </th>
                      {classTpStats.map((tp, idx) => {
                        const classAvg =
                          heatmapExamMode === "post" ? tp.postPct : tp.prePct;
                        const hasData =
                          heatmapExamMode === "post"
                            ? tp.postTotal > 0
                            : tp.preTotal > 0;
                        const palette =
                          TP_COLOR_PALETTE[idx % TP_COLOR_PALETTE.length];
                        const isColFocused = selectedTpCode === tp.code;
                        return (
                          <th
                            key={tp.code}
                            title={`${tp.code}: ${tp.desc}`}
                            className="py-2.5 px-1.5 sm:px-2.5 text-center min-w-[78px] sm:min-w-[92px]"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedTpCode(isColFocused ? null : tp.code)
                              }
                              className={`inline-block px-2 sm:px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs font-semibold cursor-pointer transition-all ${
                                palette.badgeClass
                              } ${isColFocused ? "ring-2 ring-current" : ""}`}
                            >
                              {tp.code}
                            </button>
                            <span className="text-[11px] sm:text-xs edufit-tabular opacity-65 block mt-1">
                              {hasData ? `Rata ${classAvg}%` : "—"}
                            </span>
                          </th>
                        );
                      })}
                      <th className="py-2.5 px-2 sm:px-3 text-center text-xs sm:text-sm font-semibold opacity-75 min-w-[70px] sm:min-w-[84px]">
                        Skor
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-xs sm:text-sm">
                    {filteredStudents.map((st) => {
                      const overallScore =
                        heatmapExamMode === "post"
                          ? st.posttestScore
                          : st.pretestScore;
                      return (
                        <tr key={st.studentId}>
                          <td className="sticky left-0 z-10 bg-[var(--ref-card-solid)] py-2.5 px-2 sm:px-3 rounded-l-xl border-y border-l border-hairline">
                            <button
                              type="button"
                              onClick={() => openStudentDetail(st, "tp")}
                              className="text-left hover:text-role-accent transition-colors cursor-pointer max-w-[110px] min-[375px]:max-w-[130px] sm:max-w-[185px] block"
                            >
                              <span className="font-semibold block truncate">
                                {st.fullName}
                              </span>
                              <span className="text-[11px] sm:text-xs opacity-60 block truncate">
                                {isMultiClassMode ? `${st.className} · ` : ""}
                                {st.gender === "P" ? "Putri" : "Putra"}
                              </span>
                            </button>
                          </td>

                          {classTpStats.map((tp) => {
                            const cell = st.tpMap[tp.code];
                            const total = cell
                              ? heatmapExamMode === "post"
                                ? cell.postTotal
                                : cell.preTotal
                              : 0;
                            const pct = cell
                              ? heatmapExamMode === "post"
                                ? cell.postPct
                                : cell.prePct
                              : 0;
                            const heatClass =
                              total === 0
                                ? "edufit-heat-empty"
                                : pct >= kkm
                                ? "edufit-heat-high"
                                : pct >= midThreshold
                                ? "edufit-heat-mid"
                                : "edufit-heat-low";
                            const isColFocused = selectedTpCode === tp.code;

                            return (
                              <td key={tp.code} className="p-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openStudentDetail(st, "tp", tp.code)
                                  }
                                  title={`${st.fullName} · TP ${tp.code}: ${
                                    total > 0 ? `${pct}%` : "Belum diuji"
                                  }`}
                                  className={`w-full h-11 edufit-heat-cell !text-xs sm:!text-sm cursor-pointer ${heatClass} ${
                                    isColFocused
                                      ? "ring-2 ring-[var(--role-accent-solid)]"
                                      : selectedTpCode
                                      ? "opacity-55 hover:opacity-100"
                                      : ""
                                  }`}
                                >
                                  {total > 0 ? `${pct}%` : "—"}
                                </button>
                              </td>
                            );
                          })}

                          <td className="py-2.5 px-2 sm:px-3 text-center rounded-r-xl border-y border-r border-hairline edufit-tabular font-semibold">
                            {overallScore !== null ? `${overallScore}` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ====================================================================
          MODAL DETAIL ANALISIS TP & JAWABAN BUTIR SOAL
         ==================================================================== */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="edufit-guru-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSelectedStudent(null)}
            />
            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-4xl max-h-[92vh] overflow-hidden flex flex-col relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mt-3 shrink-0" />

              <div className="p-5 sm:p-7 border-b border-hairline flex flex-col gap-4 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-semibold text-role-accent block mb-1">
                      {selectedStudent.className} · Standar KKM: {kkm}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight break-words">
                      {selectedStudent.fullName}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                    aria-label="Tutup Rincian"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:inline-grid p-1.5 rounded-full edufit-surface-subtle w-full sm:w-auto self-start">
                  {(
                    [
                      { k: "tp", l: "Peta TP" },
                      {
                        k: "post_ans",
                        l: `Post (${selectedStudent.postAnswers.length})`,
                      },
                      {
                        k: "pre_ans",
                        l: `Pre (${selectedStudent.preAnswers.length})`,
                      },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.k}
                      type="button"
                      onClick={() => setModalTab(t.k)}
                      className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                        modalTab === t.k
                          ? "seg-btn-active font-semibold"
                          : "seg-btn-idle"
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-y-auto no-scrollbar flex-1 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 edufit-tabular">
                  <div className="p-4 rounded-[20px] badge-tint-sky">
                    <span className="text-xs opacity-80 block mb-1">
                      Pre-Test
                    </span>
                    <strong className="text-2xl sm:text-3xl">
                      {selectedStudent.pretestScore ?? "—"}
                    </strong>
                  </div>
                  <div className="p-4 rounded-[20px] badge-tint-role">
                    <span className="text-xs opacity-80 block mb-1">
                      Post-Test
                    </span>
                    <strong className="text-2xl sm:text-3xl">
                      {selectedStudent.posttestScore ?? "—"}
                    </strong>
                  </div>
                  <div className="p-4 rounded-[20px] badge-tint-violet">
                    <span className="text-xs opacity-80 block mb-1">
                      Selisih
                    </span>
                    <strong className="text-2xl sm:text-3xl">
                      {selectedStudent.gain !== null
                        ? selectedStudent.gain > 0
                          ? `+${selectedStudent.gain}`
                          : `${selectedStudent.gain}`
                        : "—"}
                    </strong>
                  </div>
                  <div
                    className={`p-4 rounded-[20px] ${
                      selectedStudent.isKkmPassed
                        ? "badge-tint-emerald"
                        : "badge-tint-rose"
                    }`}
                  >
                    <span className="text-xs opacity-80 block mb-1">
                      KKM {kkm}
                    </span>
                    <strong className="text-lg sm:text-xl">
                      {selectedStudent.posttestScore === null
                        ? "Belum"
                        : selectedStudent.isKkmPassed
                        ? "Tuntas"
                        : "Remedial"}
                    </strong>
                  </div>
                </div>

                {modalTab === "tp" ? (
                  selectedStudent.tpBreakdown.length === 0 ? (
                    <div className="p-10 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                      Belum ada rekaman jawaban soal untuk pemetaan TP siswa
                      ini.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedStudent.tpBreakdown.map((tp, idx) => {
                        const passed = tp.postPct >= kkm;
                        const isFocused = focusedModalTp === tp.code;
                        const palette =
                          TP_COLOR_PALETTE[idx % TP_COLOR_PALETTE.length];
                        return (
                          <div
                            key={tp.code}
                            className={`p-4 sm:p-5 rounded-[20px] edufit-surface-subtle space-y-2 ${
                              isFocused
                                ? "ring-2 ring-[var(--role-accent-solid)]"
                                : ""
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`px-3 py-1 rounded-lg text-xs sm:text-sm edufit-tabular font-semibold ${palette.badgeClass}`}
                              >
                                TP {tp.code}
                              </span>
                              <span className="edufit-tabular text-xs sm:text-sm font-semibold">
                                <span className="text-sky-accent">
                                  Pre: {tp.prePct}% ({tp.preCorrect}/
                                  {tp.preTotal})
                                </span>{" "}
                                &rarr;{" "}
                                <span
                                  className={
                                    passed
                                      ? "text-emerald-accent"
                                      : "text-rose-accent"
                                  }
                                >
                                  Post: {tp.postPct}% ({tp.postCorrect}/
                                  {tp.postTotal})
                                </span>
                              </span>
                            </div>
                            <p className="text-sm opacity-80 leading-relaxed">
                              {tp.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  (() => {
                    const list =
                      modalTab === "post_ans"
                        ? selectedStudent.postAnswers
                        : selectedStudent.preAnswers;
                    if (list.length === 0) {
                      return (
                        <div className="p-10 text-center text-sm opacity-65 rounded-[20px] edufit-surface-subtle">
                          Belum ada rincian jawaban butir soal untuk sesi ini.
                        </div>
                      );
                    }
                    return (
                      <div className="space-y-3">
                        {list.map((ans, idx) => (
                          <div
                            key={`${ans.questionId}-${idx}`}
                            className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle flex items-start justify-between gap-3.5"
                          >
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs edufit-tabular font-semibold px-2.5 py-0.5 rounded-lg badge-tint-sky">
                                  #{idx + 1} · TP {ans.tpCode}
                                </span>
                                <span className="text-xs sm:text-sm edufit-tabular opacity-85">
                                  Jawaban:{" "}
                                  <strong>{ans.selectedOption}</strong> · Kunci:{" "}
                                  <strong className="text-emerald-accent">
                                    {ans.correctOption}
                                  </strong>
                                </span>
                              </div>
                              <p className="text-sm sm:text-[15px] leading-relaxed">
                                {ans.questionText}
                              </p>
                            </div>
                            <div className="shrink-0 mt-0.5">
                              {ans.isCorrect ? (
                                <CheckCircle2
                                  size={20}
                                  className="text-emerald-accent"
                                />
                              ) : (
                                <XCircle
                                  size={20}
                                  className="text-rose-accent"
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}