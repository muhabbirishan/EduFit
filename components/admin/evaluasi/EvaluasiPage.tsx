"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import {
  classifyEvaluationType,
  downloadCsvFile,
  fetchAllRows,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Database,
  Download,
  Edit3,
  FileCheck2,
  FolderInput,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BENTO_SHOWCASE_CLASSES } from "../adminShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const SWOOSH_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='520' height='420' viewBox='0 0 520 420' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M-24 236C52 130 144 48 214 96C278 140 166 268 232 304C308 346 404 182 478 240C510 265 538 308 552 340' stroke='white' stroke-opacity='0.14' stroke-width='34' stroke-linecap='round'/%3E%3C/svg%3E\")",
  backgroundRepeat: "no-repeat",
  backgroundSize: "cover",
  backgroundPosition: "center",
};

const DEFAULT_TP_CATALOG: Record<string, string> = {
  "X-1": "Komponen Kebugaran Jasmani",
  "X-2": "Tafsir IMT & Komposisi Tubuh",
  "X-3": "Analisis Bentuk Latihan",
  "X-4": "Refleksi Respons Tubuh",
  "XI-1": "Analisis Gerak & Kecepatan",
  "XI-2": "Daya Tahan Kardiorespirasi",
  "XI-3": "Kekuatan & Daya Tahan Otot",
  "XI-4": "Evaluasi Mandiri Kebugaran",
  "XII-1": "Evaluasi TKJI & Norma",
  "XII-2": "Perancangan Program FITT",
  "XII-3": "Periodisasi & Intensitas Latihan",
  "XII-4": "Pemeliharaan Kebugaran Jangka Panjang",
};

interface EvaluationRow {
  id: string;
  grade_level: number;
  type: string;
  title: string;
  created_at?: string | null;
  question_bank?: Array<{ count: number }>;
}

interface QuestionRow {
  id: string;
  evaluation_id: string;
  learning_objective_code?: string | null;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  created_at?: string | null;
}

interface StudentAnswerRow {
  question_id: string;
  selected_option?: string | null;
  is_correct: boolean;
  student_evaluation_id?: string | null;
}

type DeleteTarget =
  | { kind: "eval"; item: EvaluationRow }
  | { kind: "question"; item: QuestionRow }
  | { kind: "bulk_questions"; ids: string[] }
  | null;

function getDifficultyMeta(accuracyPct: number, attempts: number) {
  if (attempts === 0) {
    return {
      label: "Belum Dijawab",
      badgeClass: "edufit-surface-subtle",
      barClass: "bg-black/15 dark:bg-white/15",
    };
  }
  if (accuracyPct >= 80) {
    return {
      label: "Mudah",
      badgeClass: "badge-tint-emerald",
      barClass: "chart-fill-emerald",
    };
  }
  if (accuracyPct >= 45) {
    return {
      label: "Sedang",
      badgeClass: "badge-tint-sky",
      barClass: "chart-fill-sky",
    };
  }
  return {
    label: "Sulit",
    badgeClass: "badge-tint-rose",
    barClass: "bg-[#be3a34]",
  };
}

function parseBulkQuestionsText(rawText: string, defaultTp: string) {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Array<{
    learning_objective_code: string;
    question_text: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_answer: string;
  }> = [];

  lines.forEach((line) => {
    const low = line.toLowerCase();
    if (
      low.startsWith("kode tp") ||
      low.startsWith("pertanyaan") ||
      low.startsWith("no\t")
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

    if (cols.length >= 7) {
      const ans = String(cols[6] || "A")
        .trim()
        .toUpperCase()
        .charAt(0);
      parsed.push({
        learning_objective_code:
          String(cols[0] || defaultTp)
            .trim()
            .toUpperCase() || defaultTp,
        question_text: cols[1],
        option_a: cols[2],
        option_b: cols[3],
        option_c: cols[4],
        option_d: cols[5],
        correct_answer: ["A", "B", "C", "D"].includes(ans) ? ans : "A",
      });
    } else if (cols.length === 6) {
      const ans = String(cols[5] || "A")
        .trim()
        .toUpperCase()
        .charAt(0);
      parsed.push({
        learning_objective_code: defaultTp,
        question_text: cols[0],
        option_a: cols[1],
        option_b: cols[2],
        option_c: cols[3],
        option_d: cols[4],
        correct_answer: ["A", "B", "C", "D"].includes(ans) ? ans : "A",
      });
    }
  });

  return parsed.filter(
    (q) =>
      q.question_text && q.option_a && q.option_b && q.option_c && q.option_d
  );
}

export default function EvaluasiPage() {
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

  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [tpCatalog, setTpCatalog] =
    useState<Record<string, string>>(DEFAULT_TP_CATALOG);
  const [tpByGradeMap, setTpByGradeMap] = useState<Record<number, string[]>>({
    10: ["X-1", "X-2", "X-3", "X-4"],
    11: ["XI-1", "XI-2", "XI-3", "XI-4"],
    12: ["XII-1", "XII-2", "XII-3", "XII-4"],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Filter Daftar Paket Evaluasi & Gauge Mode
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [selectedType, setSelectedType] = useState<
    "all" | "pretest" | "posttest"
  >("all");
  const [readinessFilter, setReadinessFilter] = useState<
    "all" | "ready" | "needs_more"
  >("all");
  const [evalSearch, setEvalSearch] = useState<string>("");
  const [gaugeMode, setGaugeMode] = useState<"total" | "pre" | "post">("total");
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  // State Bank Soal Aktif + Analisis Butir Soal + Multi-Select Bulk Actions
  const [activeEval, setActiveEval] = useState<EvaluationRow | null>(null);
  const [bankSubTab, setBankSubTab] = useState<"questions" | "analysis">(
    "questions"
  );
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [questionAnswers, setQuestionAnswers] = useState<StudentAnswerRow[]>(
    []
  );
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionSearch, setQuestionSearch] = useState("");
  const [selectedTpFilter, setSelectedTpFilter] = useState<string>("ALL");

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [bulkActionDropdown, setBulkActionDropdown] = useState<
    "tp" | "copy" | "move" | null
  >(null);
  const [isBulkMutating, setIsBulkMutating] = useState(false);

  // State Modal Paket Evaluasi (Create / Edit)
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [editingEvalId, setEditingEvalId] = useState<string | null>(null);
  const [isSubmittingEval, setIsSubmittingEval] = useState(false);
  const [evalFormData, setEvalFormData] = useState({
    grade_level: 10,
    type: "pretest" as "pretest" | "posttest",
    title: "",
  });

  // State Modal Duplikat Paket Ujian (Clone Paket + Seluruh Soalnya)
  const [cloneSourceEval, setCloneSourceEval] = useState<EvaluationRow | null>(
    null
  );
  const [cloneFormData, setCloneFormData] = useState({
    grade_level: 10,
    type: "posttest" as "pretest" | "posttest",
    title: "",
  });
  const [isCloningEval, setIsCloningEval] = useState(false);

  // State Modal Butir Soal (Create / Edit / Duplicate)
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [isSubmittingQuestion, setIsSubmittingQuestion] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [formData, setFormData] = useState({
    learning_objective_code: "X-1",
    question_text: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_answer: "A",
  });

  // State Modal Impor Banyak Soal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState("");
  const [isSavingBulk, setIsSavingBulk] = useState(false);

  // State Modal Konfirmasi Hapus Universal
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        typeDropdownRef.current &&
        !typeDropdownRef.current.contains(e.target as Node)
      ) {
        setIsTypeDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsTypeDropdownOpen(false);
        setBulkActionDropdown(null);
        setIsEvalModalOpen(false);
        if (!isCloningEval) setCloneSourceEval(null);
        setIsQuestionModalOpen(false);
        if (!isSavingBulk) setIsBulkModalOpen(false);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDeleting, isCloningEval, isSavingBulk]);

  const fetchEvaluations = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [evalRes, instRes] = await Promise.all([
          supabase
            .from("master_evaluations")
            .select("*, question_bank(count)")
            .order("grade_level", { ascending: true })
            .order("type", { ascending: false })
            .order("created_at", { ascending: true }),
          supabase
            .from("master_instruments")
            .select("grade_level, objectives")
            .order("grade_level", { ascending: true }),
        ]);

        if (evalRes.error) throw evalRes.error;
        const evalList = (evalRes.data as EvaluationRow[]) || [];
        setEvaluations(evalList);

        setActiveEval((prev) => {
          if (!prev?.id) return prev;
          return evalList.find((item) => item.id === prev.id) || prev;
        });

        if (instRes.data && instRes.data.length > 0) {
          const mergedCatalog = { ...DEFAULT_TP_CATALOG };
          const gradeMap: Record<number, string[]> = {
            10: ["X-1", "X-2", "X-3", "X-4"],
            11: ["XI-1", "XI-2", "XI-3", "XI-4"],
            12: ["XII-1", "XII-2", "XII-3", "XII-4"],
          };

          instRes.data.forEach((inst: Record<string, unknown>) => {
            const g = Number(inst.grade_level) || 10;
            let objs = inst.objectives;
            if (typeof objs === "string") {
              try {
                objs = JSON.parse(objs);
              } catch {
                objs = [];
              }
            }
            if (Array.isArray(objs) && objs.length > 0) {
              const codes: string[] = [];
              objs.forEach((o: Record<string, unknown>) => {
                const c = String(o?.code || "")
                  .trim()
                  .toUpperCase();
                const t = String(o?.text || "").trim();
                if (c) {
                  codes.push(c);
                  if (t) mergedCatalog[c] = t;
                }
              });
              if (codes.length > 0) gradeMap[g] = codes;
            }
          });

          setTpCatalog(mergedCatalog);
          setTpByGradeMap(gradeMap);
        }

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Ujian Diperbarui",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (error: unknown) {
        const msg =
          error instanceof Error
            ? error.message
            : "Periksa koneksi internet lalu muat ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Daftar Ujian", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchEvaluations(false);
  }, [fetchEvaluations]);

  const fetchQuestions = async (evalId: string) => {
    if (!evalId) return;
    setIsLoadingQuestions(true);
    try {
      const { data: qData, error: qErr } = await supabase
        .from("question_bank")
        .select("*")
        .eq("evaluation_id", evalId)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (qErr) throw qErr;
      const list = (qData as QuestionRow[]) || [];
      setQuestions(list);

      if (list.length > 0) {
        const qIds = list.map((q) => q.id);
        const allAnswers = await fetchAllRows<StudentAnswerRow>(
          async (from, to) => {
            const { data, error } = await supabase
              .from("student_answers")
              .select("question_id, selected_option, is_correct")
              .in("question_id", qIds)
              .range(from, to);
            return { data: (data as StudentAnswerRow[] | null) ?? null, error };
          }
        );
        setQuestionAnswers(allAnswers);
      } else {
        setQuestionAnswers([]);
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Memuat Bank Soal", msg, "error");
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const recalculateStudentScoresForEvaluation = async (evalId: string) => {
    try {
      const [qRes, sesRes] = await Promise.all([
        supabase
          .from("question_bank")
          .select("id")
          .eq("evaluation_id", evalId),
        supabase
          .from("student_evaluation_scores")
          .select("id")
          .eq("evaluation_id", evalId),
      ]);

      const totalQ = (qRes.data || []).length;
      const scoreRows = (sesRes.data as Array<{ id: string }> | null) || [];
      if (totalQ === 0 || scoreRows.length === 0) return;

      const sesIds = scoreRows.map((s) => String(s.id));
      const allAns = await fetchAllRows<{
        student_evaluation_id: string;
        is_correct: boolean;
      }>(async (from, to) => {
        const { data, error } = await supabase
          .from("student_answers")
          .select("student_evaluation_id, is_correct")
          .in("student_evaluation_id", sesIds)
          .range(from, to);
        return {
          data:
            (data as Array<{
              student_evaluation_id: string;
              is_correct: boolean;
            }> | null) ?? null,
          error,
        };
      });

      const correctBySes: Record<string, number> = {};
      allAns.forEach((a) => {
        if (a.is_correct && a.student_evaluation_id) {
          correctBySes[a.student_evaluation_id] =
            (correctBySes[a.student_evaluation_id] || 0) + 1;
        }
      });

      await Promise.all(
        scoreRows.map((s) => {
          const correctCnt = correctBySes[String(s.id)] || 0;
          const newScore = Math.round((correctCnt / totalQ) * 100);
          return supabase
            .from("student_evaluation_scores")
            .update({ score: newScore })
            .eq("id", s.id);
        })
      );
    } catch {
      // Abaikan jika tidak ada sesi yang perlu direkalkulasi
    }
  };

  const itemAnalytics = useMemo(() => {
    const byQuestionId: Record<
      string,
      {
        attempts: number;
        correct: number;
        accuracyPct: number;
        options: Record<string, number>;
      }
    > = {};

    questionAnswers.forEach((ans) => {
      const qId = ans.question_id;
      if (!qId) return;
      if (!byQuestionId[qId]) {
        byQuestionId[qId] = {
          attempts: 0,
          correct: 0,
          accuracyPct: 0,
          options: { A: 0, B: 0, C: 0, D: 0 },
        };
      }
      const stat = byQuestionId[qId];
      stat.attempts += 1;
      if (ans.is_correct) stat.correct += 1;
      const opt = String(ans.selected_option || "")
        .trim()
        .toUpperCase();
      if (["A", "B", "C", "D"].includes(opt)) {
        stat.options[opt] += 1;
      }
    });

    Object.values(byQuestionId).forEach((s) => {
      s.accuracyPct =
        s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0;
    });

    const tpAgg: Record<
      string,
      { code: string; questionCount: number; attempts: number; correct: number }
    > = {};

    let easyCount = 0;
    let mediumCount = 0;
    let hardCount = 0;

    questions.forEach((q) => {
      const tpCode =
        String(q.learning_objective_code || "UMUM")
          .trim()
          .toUpperCase() || "UMUM";
      if (!tpAgg[tpCode]) {
        tpAgg[tpCode] = {
          code: tpCode,
          questionCount: 0,
          attempts: 0,
          correct: 0,
        };
      }
      tpAgg[tpCode].questionCount += 1;

      const qs = byQuestionId[q.id];
      if (qs && qs.attempts > 0) {
        tpAgg[tpCode].attempts += qs.attempts;
        tpAgg[tpCode].correct += qs.correct;
        if (qs.accuracyPct >= 80) easyCount += 1;
        else if (qs.accuracyPct >= 45) mediumCount += 1;
        else hardCount += 1;
      }
    });

    const tpBreakdown = Object.values(tpAgg)
      .map((tp) => ({
        ...tp,
        accuracyPct:
          tp.attempts > 0 ? Math.round((tp.correct / tp.attempts) * 100) : 0,
      }))
      .sort((a, b) => {
        if (a.attempts === 0 && b.attempts === 0) {
          return a.code.localeCompare(b.code);
        }
        if (a.attempts === 0) return 1;
        if (b.attempts === 0) return -1;
        return a.accuracyPct - b.accuracyPct;
      });

    const weakestTp = tpBreakdown.find((t) => t.attempts > 0) || null;

    const hardestQuestions = questions
      .map((q, idx) => ({
        ...q,
        number: idx + 1,
        stat: byQuestionId[q.id] || {
          attempts: 0,
          correct: 0,
          accuracyPct: 0,
          options: { A: 0, B: 0, C: 0, D: 0 },
        },
      }))
      .filter((item) => item.stat.attempts > 0)
      .sort((a, b) => a.stat.accuracyPct - b.stat.accuracyPct);

    return {
      byQuestionId,
      tpBreakdown,
      weakestTp,
      hardestQuestions,
      easyCount,
      mediumCount,
      hardCount,
    };
  }, [questions, questionAnswers]);

  const handleOpenBank = (ev: EvaluationRow) => {
    setActiveEval(ev);
    setBankSubTab("questions");
    setQuestionSearch("");
    setSelectedTpFilter("ALL");
    setIsSelectMode(false);
    setSelectedQuestionIds([]);
    setBulkActionDropdown(null);
    fetchQuestions(ev.id);
  };

  const handleCloseBank = () => {
    setActiveEval(null);
    setQuestions([]);
    setQuestionAnswers([]);
    setIsSelectMode(false);
    setSelectedQuestionIds([]);
    setBulkActionDropdown(null);
    fetchEvaluations(false);
  };

  // ========================================================================
  // CRUD PAKET EVALUASI (CREATE, EDIT, CLONE + SOAL, DELETE)
  // ========================================================================
  const openCreateEvalModal = () => {
    setEditingEvalId(null);
    setEvalFormData({
      grade_level: selectedGrade === "all" ? 10 : Number(selectedGrade),
      type: selectedType === "all" ? "pretest" : selectedType,
      title: "",
    });
    setIsEvalModalOpen(true);
  };

  const openEditEvalModal = (ev: EvaluationRow, e: React.MouseEvent) => {
    e.stopPropagation();
    const kind = classifyEvaluationType(ev.type, ev.title);
    setEditingEvalId(ev.id);
    setEvalFormData({
      grade_level: Number(ev.grade_level) || 10,
      type: kind === "posttest" ? "posttest" : "pretest",
      title: ev.title || "",
    });
    setIsEvalModalOpen(true);
  };

  const openCloneEvalModal = (ev: EvaluationRow, e: React.MouseEvent) => {
    e.stopPropagation();
    const isPre = classifyEvaluationType(ev.type, ev.title) === "pretest";
    const suggestedType = isPre ? "posttest" : "pretest";
    const suggestedTitle = isPre
      ? ev.title.replace(/pre[\s-]*test/i, "Post-Test") !== ev.title
        ? ev.title.replace(/pre[\s-]*test/i, "Post-Test")
        : `Post-Test ${ev.title}`
      : `${ev.title} (Salinan)`;

    setCloneSourceEval(ev);
    setCloneFormData({
      grade_level: Number(ev.grade_level) || 10,
      type: suggestedType,
      title: suggestedTitle,
    });
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingEval) return;
    if (!evalFormData.title.trim()) {
      triggerDynamicIsland(
        "Judul Ujian Kosong",
        "Isi judul paket ujian terlebih dahulu.",
        "error"
      );
      return;
    }

    setIsSubmittingEval(true);
    try {
      const payload = {
        grade_level: Number(evalFormData.grade_level),
        type: evalFormData.type === "posttest" ? "posttest" : "pretest",
        title: evalFormData.title.trim(),
      };

      if (editingEvalId) {
        const { data, error } = await supabase
          .from("master_evaluations")
          .update(payload)
          .eq("id", editingEvalId)
          .select("*, question_bank(count)");

        if (error) throw error;

        if (data?.[0]) {
          const updatedRow = data[0] as EvaluationRow;
          setEvaluations((prev) =>
            prev.map((item) => (item.id === editingEvalId ? updatedRow : item))
          );
          if (activeEval?.id === editingEvalId) setActiveEval(updatedRow);
        }

        triggerDynamicIsland(
          "Paket Ujian Diperbarui",
          `${payload.title} (Kelas ${payload.grade_level}) berhasil disimpan.`,
          "success"
        );
      } else {
        const { data, error } = await supabase
          .from("master_evaluations")
          .insert([payload])
          .select("*, question_bank(count)");

        if (error) throw error;
        if (data?.[0]) {
          setEvaluations((prev) => [...prev, data[0] as EvaluationRow]);
        }
        triggerDynamicIsland(
          "Paket Ujian Dibuat",
          `${payload.title} siap diisi butir soal.`,
          "success"
        );
      }

      setIsEvalModalOpen(false);
      await fetchEvaluations(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Paket", msg, "error");
    } finally {
      setIsSubmittingEval(false);
    }
  };

  const handleCloneEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneSourceEval || isCloningEval) return;
    if (!cloneFormData.title.trim()) {
      triggerDynamicIsland(
        "Judul Paket Kosong",
        "Isi judul paket ujian baru terlebih dahulu.",
        "error"
      );
      return;
    }

    setIsCloningEval(true);
    try {
      const { data: newEval, error: insertEvalErr } = await supabase
        .from("master_evaluations")
        .insert([
          {
            grade_level: Number(cloneFormData.grade_level),
            type: cloneFormData.type === "posttest" ? "posttest" : "pretest",
            title: cloneFormData.title.trim(),
          },
        ])
        .select("id")
        .single();

      if (insertEvalErr || !newEval?.id) {
        throw new Error(
          insertEvalErr?.message || "Gagal membuat paket ujian baru."
        );
      }

      const sourceQuestions = await fetchAllRows<QuestionRow>(
        async (from, to) => {
          const { data, error } = await supabase
            .from("question_bank")
            .select("*")
            .eq("evaluation_id", cloneSourceEval.id)
            .order("created_at", { ascending: true })
            .range(from, to);
          return { data: (data as QuestionRow[] | null) ?? null, error };
        }
      );

      if (sourceQuestions.length > 0) {
        const clonedRows = sourceQuestions.map((q) => ({
          evaluation_id: newEval.id,
          learning_objective_code: q.learning_objective_code || null,
          question_text: q.question_text,
          option_a: q.option_a,
          option_b: q.option_b,
          option_c: q.option_c,
          option_d: q.option_d,
          correct_answer: q.correct_answer,
        }));

        const { error: cloneQErr } = await supabase
          .from("question_bank")
          .insert(clonedRows);
        if (cloneQErr) throw cloneQErr;
      }

      const targetTitle = cloneFormData.title.trim();
      setCloneSourceEval(null);
      triggerDynamicIsland(
        "Paket Ujian Diduplikat",
        `"${targetTitle}" berhasil dibuat bersama ${sourceQuestions.length} butir soal.`,
        "success"
      );
      await fetchEvaluations(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menyalin paket ujian. Coba lagi.";
      triggerDynamicIsland("Gagal Menduplikat Paket", msg, "error");
    } finally {
      setIsCloningEval(false);
    }
  };

  // ========================================================================
  // CRUD BUTIR SOAL (CREATE, EDIT, DUPLICATE, BULK PASTE, BULK ACTIONS)
  // ========================================================================
  const getDefaultTpCode = useCallback(
    (grade: number) => {
      const list = tpByGradeMap[grade];
      if (list && list.length > 0) return list[0];
      if (grade === 11) return "XI-1";
      if (grade === 12) return "XII-1";
      return "X-1";
    },
    [tpByGradeMap]
  );

  const openAddQuestionModal = () => {
    setEditingQuestionId(null);
    setFormData({
      learning_objective_code: getDefaultTpCode(
        Number(activeEval?.grade_level || 10)
      ),
      question_text: "",
      option_a: "",
      option_b: "",
      option_c: "",
      option_d: "",
      correct_answer: "A",
    });
    setIsQuestionModalOpen(true);
  };

  const openEditQuestionModal = (q: QuestionRow) => {
    const cleanAns = String(q.correct_answer || "A")
      .trim()
      .toUpperCase();
    setEditingQuestionId(q.id);
    setFormData({
      learning_objective_code:
        String(q.learning_objective_code || "").trim() ||
        getDefaultTpCode(Number(activeEval?.grade_level || 10)),
      question_text: q.question_text || "",
      option_a: q.option_a || "",
      option_b: q.option_b || "",
      option_c: q.option_c || "",
      option_d: q.option_d || "",
      correct_answer: ["A", "B", "C", "D"].includes(cleanAns) ? cleanAns : "A",
    });
    setIsQuestionModalOpen(true);
  };

  const openDuplicateQuestionModal = (q: QuestionRow) => {
    const cleanAns = String(q.correct_answer || "A")
      .trim()
      .toUpperCase();
    setEditingQuestionId(null);
    setFormData({
      learning_objective_code:
        String(q.learning_objective_code || "").trim() ||
        getDefaultTpCode(Number(activeEval?.grade_level || 10)),
      question_text: `${q.question_text || ""} (Salinan)`,
      option_a: q.option_a || "",
      option_b: q.option_b || "",
      option_c: q.option_c || "",
      option_d: q.option_d || "",
      correct_answer: ["A", "B", "C", "D"].includes(cleanAns) ? cleanAns : "A",
    });
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingQuestion) return;
    if (!activeEval?.id) {
      triggerDynamicIsland(
        "Paket Ujian Tidak Ditemukan",
        "Buka ulang paket ujian terlebih dahulu.",
        "error"
      );
      return;
    }
    if (!formData.question_text.trim()) {
      triggerDynamicIsland(
        "Pertanyaan Masih Kosong",
        "Tuliskan rumusan pertanyaan terlebih dahulu.",
        "error"
      );
      return;
    }

    setIsSubmittingQuestion(true);
    try {
      const cleanAnswer = String(formData.correct_answer || "A")
        .trim()
        .toUpperCase();
      const validAnswer = ["A", "B", "C", "D"].includes(cleanAnswer)
        ? cleanAnswer
        : "A";

      const payload = {
        evaluation_id: activeEval.id,
        learning_objective_code:
          String(formData.learning_objective_code || "")
            .trim()
            .toUpperCase() ||
          getDefaultTpCode(Number(activeEval?.grade_level || 10)),
        question_text: formData.question_text.trim(),
        option_a: formData.option_a.trim() || "Pilihan A",
        option_b: formData.option_b.trim() || "Pilihan B",
        option_c: formData.option_c.trim() || "Pilihan C",
        option_d: formData.option_d.trim() || "Pilihan D",
        correct_answer: validAnswer,
      };

      if (editingQuestionId) {
        const { error } = await supabase
          .from("question_bank")
          .update(payload)
          .eq("id", editingQuestionId);

        if (error) throw error;

        await supabase
          .from("student_answers")
          .update({ is_correct: true })
          .eq("question_id", editingQuestionId)
          .eq("selected_option", validAnswer);

        await supabase
          .from("student_answers")
          .update({ is_correct: false })
          .eq("question_id", editingQuestionId)
          .neq("selected_option", validAnswer);

        await recalculateStudentScoresForEvaluation(activeEval.id);
        triggerDynamicIsland(
          "Butir Soal Diperbarui",
          `TP ${payload.learning_objective_code} · Kunci ${validAnswer} berhasil disimpan.`,
          "success"
        );
      } else {
        const { error } = await supabase
          .from("question_bank")
          .insert([payload]);

        if (error) throw error;
        await recalculateStudentScoresForEvaluation(activeEval.id);
        triggerDynamicIsland(
          "Butir Soal Ditambahkan",
          `TP ${payload.learning_objective_code} berhasil disimpan ke Bank Soal.`,
          "success"
        );
      }

      setIsQuestionModalOpen(false);
      await fetchQuestions(activeEval.id);
      fetchEvaluations(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Soal", msg, "error");
    } finally {
      setIsSubmittingQuestion(false);
    }
  };

  const bulkPreviewList = useMemo(() => {
    if (!activeEval) return [];
    const defTp = getDefaultTpCode(Number(activeEval.grade_level || 10));
    return parseBulkQuestionsText(bulkRawText, defTp);
  }, [bulkRawText, activeEval, getDefaultTpCode]);

  const handleSaveBulkQuestions = async () => {
    if (!activeEval?.id || bulkPreviewList.length === 0 || isSavingBulk) return;
    setIsSavingBulk(true);
    try {
      const rows = bulkPreviewList.map((item) => ({
        evaluation_id: activeEval.id,
        ...item,
      }));
      const { error } = await supabase.from("question_bank").insert(rows);
      if (error) throw error;

      await recalculateStudentScoresForEvaluation(activeEval.id);
      setBulkRawText("");
      setIsBulkModalOpen(false);
      triggerDynamicIsland(
        "Soal Massal Ditambahkan",
        `${rows.length} butir soal berhasil masuk ke ${activeEval.title}.`,
        "success"
      );
      await fetchQuestions(activeEval.id);
      fetchEvaluations(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa format tempelan lalu coba lagi.";
      triggerDynamicIsland("Gagal Mengimpor Soal", msg, "error");
    } finally {
      setIsSavingBulk(false);
    }
  };

  // Multi-Select Bulk Handlers di Bank Soal
  const toggleQuestionSelect = (id: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAssignTp = async (targetTp: string) => {
    if (!activeEval?.id || selectedQuestionIds.length === 0 || isBulkMutating) {
      return;
    }
    setIsBulkMutating(true);
    try {
      const { error } = await supabase
        .from("question_bank")
        .update({ learning_objective_code: targetTp })
        .in("id", selectedQuestionIds);
      if (error) throw error;

      setBulkActionDropdown(null);
      triggerDynamicIsland(
        "Kode TP Massal Diperbarui",
        `${selectedQuestionIds.length} soal kini terpetakan ke TP ${targetTp}.`,
        "success"
      );
      await fetchQuestions(activeEval.id);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui kode TP.";
      triggerDynamicIsland("Gagal Memperbarui TP", msg, "error");
    } finally {
      setIsBulkMutating(false);
    }
  };

  const handleBulkTransferQuestions = async (
    targetEval: EvaluationRow,
    mode: "copy" | "move"
  ) => {
    if (!activeEval?.id || selectedQuestionIds.length === 0 || isBulkMutating) {
      return;
    }
    setIsBulkMutating(true);
    try {
      const picked = questions.filter((q) =>
        selectedQuestionIds.includes(q.id)
      );
      if (picked.length === 0) return;

      if (mode === "copy") {
        const copies = picked.map((q) => ({
          evaluation_id: targetEval.id,
          learning_objective_code: q.learning_objective_code || null,
          question_text: q.question_text,
          option_a: q.option_a,
          option_b: q.option_b,
          option_c: q.option_c,
          option_d: q.option_d,
          correct_answer: q.correct_answer,
        }));
        const { error } = await supabase.from("question_bank").insert(copies);
        if (error) throw error;
        await recalculateStudentScoresForEvaluation(targetEval.id);
        triggerDynamicIsland(
          `${copies.length} Soal Disalin`,
          `Berhasil disalin ke "${targetEval.title}".`,
          "success"
        );
      } else {
        await supabase
          .from("student_answers")
          .delete()
          .in("question_id", selectedQuestionIds);

        const { error } = await supabase
          .from("question_bank")
          .update({ evaluation_id: targetEval.id })
          .in("id", selectedQuestionIds);
        if (error) throw error;

        await Promise.all([
          recalculateStudentScoresForEvaluation(activeEval.id),
          recalculateStudentScoresForEvaluation(targetEval.id),
        ]);

        setSelectedQuestionIds([]);
        triggerDynamicIsland(
          `${picked.length} Soal Dipindahkan`,
          `Berhasil dipindahkan ke "${targetEval.title}".`,
          "success"
        );
      }

      setBulkActionDropdown(null);
      await fetchQuestions(activeEval.id);
      fetchEvaluations(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memproses pemindahan soal.";
      triggerDynamicIsland("Gagal Memproses Soal", msg, "error");
    } finally {
      setIsBulkMutating(false);
    }
  };

  // Konfirmasi Hapus Universal
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "eval") {
        const ev = deleteTarget.item;
        const [qRes, scoreRes] = await Promise.all([
          supabase.from("question_bank").select("id").eq("evaluation_id", ev.id),
          supabase
            .from("student_evaluation_scores")
            .select("id")
            .eq("evaluation_id", ev.id),
        ]);

        const qIds = ((qRes.data as Array<{ id: string }> | null) || []).map(
          (q) => q.id
        );
        const scoreIds = (
          (scoreRes.data as Array<{ id: string }> | null) || []
        ).map((s) => s.id);

        if (qIds.length > 0) {
          await supabase
            .from("student_answers")
            .delete()
            .in("question_id", qIds);
        }
        if (scoreIds.length > 0) {
          await supabase
            .from("student_answers")
            .delete()
            .in("student_evaluation_id", scoreIds);
          await supabase
            .from("student_evaluation_scores")
            .delete()
            .in("id", scoreIds);
        }

        await supabase
          .from("question_bank")
          .delete()
          .eq("evaluation_id", ev.id);

        const { error } = await supabase
          .from("master_evaluations")
          .delete()
          .eq("id", ev.id);

        if (error) throw error;

        setEvaluations((prev) => prev.filter((item) => item.id !== ev.id));
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Paket Ujian Dihapus",
          `"${ev.title}" beserta seluruh soalnya telah dihapus.`,
          "info"
        );
        fetchEvaluations(false);
      } else if (deleteTarget.kind === "question") {
        const q = deleteTarget.item;
        await supabase.from("student_answers").delete().eq("question_id", q.id);
        const { error } = await supabase
          .from("question_bank")
          .delete()
          .eq("id", q.id);
        if (error) throw error;

        if (activeEval?.id) {
          await recalculateStudentScoresForEvaluation(activeEval.id);
        }
        setSelectedQuestionIds((prev) => prev.filter((id) => id !== q.id));
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Butir Soal Dihapus",
          "Soal berhasil dihapus dari Bank Soal.",
          "info"
        );
        if (activeEval?.id) {
          await fetchQuestions(activeEval.id);
        }
        fetchEvaluations(false);
      } else if (deleteTarget.kind === "bulk_questions") {
        const ids = deleteTarget.ids;
        await supabase.from("student_answers").delete().in("question_id", ids);
        const { error } = await supabase
          .from("question_bank")
          .delete()
          .in("id", ids);
        if (error) throw error;

        if (activeEval?.id) {
          await recalculateStudentScoresForEvaluation(activeEval.id);
        }
        setSelectedQuestionIds([]);
        setIsSelectMode(false);
        setDeleteTarget(null);
        triggerDynamicIsland(
          `${ids.length} Butir Soal Dihapus`,
          "Seluruh soal terpilih telah dihapus dan skor dihitung ulang.",
          "info"
        );
        if (activeEval?.id) {
          await fetchQuestions(activeEval.id);
        }
        fetchEvaluations(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menghapus Data", msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // ========================================================================
  // AGREGASI MASTER BANK SOAL
  // ========================================================================
  const gradeScopedEvaluations = useMemo(() => {
    return evaluations.filter(
      (ev) =>
        selectedGrade === "all" ||
        Number(ev.grade_level) === Number(selectedGrade)
    );
  }, [evaluations, selectedGrade]);

  const filteredEvaluations = useMemo(() => {
    return gradeScopedEvaluations.filter((ev) => {
      if (
        selectedType !== "all" &&
        classifyEvaluationType(ev.type, ev.title) !== selectedType
      ) {
        return false;
      }

      const qCount = Number(ev.question_bank?.[0]?.count) || 0;
      if (readinessFilter === "ready" && qCount < 20) return false;
      if (readinessFilter === "needs_more" && qCount >= 20) return false;

      if (!evalSearch.trim()) return true;
      const q = evalSearch.toLowerCase();
      return (
        String(ev.title || "").toLowerCase().includes(q) ||
        `kelas ${ev.grade_level}`.includes(q)
      );
    });
  }, [gradeScopedEvaluations, selectedType, readinessFilter, evalSearch]);

  const overviewStats = useMemo(() => {
    const preList = filteredEvaluations.filter(
      (e) => classifyEvaluationType(e.type, e.title) === "pretest"
    );
    const postList = filteredEvaluations.filter(
      (e) => classifyEvaluationType(e.type, e.title) === "posttest"
    );

    const sumQ = (arr: EvaluationRow[]) =>
      arr.reduce(
        (acc, ev) => acc + (Number(ev.question_bank?.[0]?.count) || 0),
        0
      );

    const totalQuestions = sumQ(filteredEvaluations);
    const preQuestions = sumQ(preList);
    const postQuestions = sumQ(postList);

    const targetTotal = filteredEvaluations.length * 30;
    const targetPre = preList.length * 30;
    const targetPost = postList.length * 30;

    const calcPct = (count: number, target: number) =>
      target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;

    const gradeBars = ([10, 11, 12] as const).map((g) => {
      const gList = evaluations.filter(
        (ev) =>
          Number(ev.grade_level) === g &&
          (selectedType === "all" ||
            classifyEvaluationType(ev.type, ev.title) === selectedType)
      );
      return {
        grade: g,
        shortLabel: `Kls ${g}`,
        packageCount: gList.length,
        questionCount: sumQ(gList),
      };
    });

    const tpCountScoped =
      selectedGrade === "all"
        ? (tpByGradeMap[10]?.length || 0) +
          (tpByGradeMap[11]?.length || 0) +
          (tpByGradeMap[12]?.length || 0)
        : tpByGradeMap[selectedGrade]?.length || 0;

    const readyPackages = filteredEvaluations.filter(
      (ev) => (Number(ev.question_bank?.[0]?.count) || 0) >= 20
    ).length;

    return {
      totalPackages: filteredEvaluations.length,
      preCount: preList.length,
      postCount: postList.length,
      totalQuestions,
      preQuestions,
      postQuestions,
      targetTotal,
      readinessTotalPct: calcPct(totalQuestions, targetTotal),
      readinessPrePct: calcPct(preQuestions, targetPre),
      readinessPostPct: calcPct(postQuestions, targetPost),
      gradeBars,
      tpCountScoped,
      readyPackages,
    };
  }, [
    evaluations,
    filteredEvaluations,
    selectedType,
    selectedGrade,
    tpByGradeMap,
  ]);

  const uniqueTpCodesInBank = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => {
      const code = String(q.learning_objective_code || "").trim();
      if (code) set.add(code);
    });
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((item) => {
      const matchTp =
        selectedTpFilter === "ALL" ||
        String(item.learning_objective_code || "").trim() === selectedTpFilter;
      if (!matchTp) return false;
      if (!questionSearch.trim()) return true;
      const q = questionSearch.toLowerCase();
      return (
        String(item.question_text || "").toLowerCase().includes(q) ||
        String(item.learning_objective_code || "").toLowerCase().includes(q) ||
        String(item.option_a || "").toLowerCase().includes(q) ||
        String(item.option_b || "").toLowerCase().includes(q) ||
        String(item.option_c || "").toLowerCase().includes(q) ||
        String(item.option_d || "").toLowerCase().includes(q)
      );
    });
  }, [questions, selectedTpFilter, questionSearch]);

  const otherEvaluationsForTransfer = useMemo(() => {
    if (!activeEval) return [];
    return evaluations.filter((ev) => ev.id !== activeEval.id);
  }, [evaluations, activeEval]);

  const handleToggleSelectAllQuestions = () => {
    const visibleIds = filteredQuestions.map((q) => q.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedQuestionIds.includes(id));
    setSelectedQuestionIds(allSelected ? [] : visibleIds);
  };

  const handleExportEvaluasiCSV = () => {
    if (activeEval) {
      if (questions.length === 0) {
        triggerDynamicIsland(
          "Bank Soal Masih Kosong",
          "Belum ada butir soal untuk diunduh.",
          "error"
        );
        return;
      }
      downloadCsvFile(
        `Bank_Soal_${String(activeEval.title || "Ujian").replace(
          /[^a-zA-Z0-9]/g,
          "_"
        )}.csv`,
        [
          [
            "No",
            "Kode TP",
            "Pertanyaan",
            "Pilihan A",
            "Pilihan B",
            "Pilihan C",
            "Pilihan D",
            "Kunci",
            "Jumlah Dijawab",
            "Persentase Benar (%)",
            "Tingkat Kesulitan",
          ],
          ...questions.map((q, idx) => {
            const st = itemAnalytics.byQuestionId[q.id] || {
              attempts: 0,
              accuracyPct: 0,
            };
            const diff = getDifficultyMeta(st.accuracyPct, st.attempts);
            return [
              idx + 1,
              q.learning_objective_code || "",
              q.question_text || "",
              q.option_a || "",
              q.option_b || "",
              q.option_c || "",
              q.option_d || "",
              String(q.correct_answer || "A").trim(),
              st.attempts,
              st.attempts > 0 ? `${st.accuracyPct}%` : "-",
              diff.label,
            ];
          }),
        ]
      );
      triggerDynamicIsland(
        "Bank Soal Diunduh",
        `${questions.length} butir soal siap dibuka di Excel.`,
        "success"
      );
      return;
    }

    if (filteredEvaluations.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada paket ujian untuk diunduh.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Rekap_Paket_Ujian_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ["Judul Paket Ujian", "Jenjang Kelas", "Jenis Ujian", "Jumlah Soal"],
        ...filteredEvaluations.map((ev) => {
          const qCount = ev.question_bank?.[0]?.count || 0;
          const isPost =
            classifyEvaluationType(ev.type, ev.title) === "posttest";
          return [
            ev.title || "",
            `Kelas ${ev.grade_level}`,
            isPost ? "Post-Test" : "Pre-Test",
            qCount,
          ];
        }),
      ]
    );
    triggerDynamicIsland(
      "Rekap Ujian Diunduh",
      `Laporan ${filteredEvaluations.length} paket ujian siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  // ==========================================================================
  // VIEW 1: DETAIL BANK SOAL & ANALISIS BUTIR SOAL (FULL CRUD + BULK ACTIONS)
  // ==========================================================================
  if (activeEval) {
    const gradeNum = Number(activeEval.grade_level) || 10;
    const tpSuggestions = tpByGradeMap[gradeNum] || [
      "X-1",
      "X-2",
      "X-3",
      "X-4",
    ];
    const isActivePost =
      classifyEvaluationType(activeEval.type, activeEval.title) === "posttest";

    return (
      <div className="edufit-admin-theme w-full pt-1 pb-8 relative">
        <DynamicIsland
          alert={islandAlert}
          onDismiss={dismissDynamicIsland}
          onPause={pauseDynamicIsland}
          onResume={resumeDynamicIsland}
          role="admin"
        />

        {/* HEADER DETAIL BANK SOAL */}
        <motion.div
          {...staggerReveal(0)}
          className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
        >
          <div className="max-w-3xl min-w-0 w-full">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <button
                type="button"
                onClick={handleCloseBank}
                className="h-9 px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                <ArrowLeft size={14} /> Daftar Ujian
              </button>

              <button
                type="button"
                onClick={() => setIsBulkModalOpen(true)}
                className="h-9 px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <ClipboardPaste size={14} /> Tempel Banyak Soal
              </button>

              <button
                type="button"
                onClick={handleExportEvaluasiCSV}
                className="h-9 px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer badge-tint-role edufit-tactile"
              >
                <Download size={14} /> Unduh CSV
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-2">
              <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px]">
                Bank Soal
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] edufit-tabular">
                <Database size={12.5} className="text-role-accent shrink-0" />
                <span>
                  Kelas {activeEval.grade_level} ·{" "}
                  {isActivePost ? "Post-Test" : "Pre-Test"}
                </span>
              </span>
            </div>

            <h1 className="text-2xl min-[375px]:text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.12] break-words">
              {activeEval.title}
            </h1>

            <div className="inline-grid grid-cols-2 gap-1 p-1 rounded-full mt-4 edufit-surface-subtle w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setBankSubTab("questions")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  bankSubTab === "questions"
                    ? "seg-btn-active font-semibold shadow-sm"
                    : "seg-btn-idle"
                }`}
              >
                <Database size={13} />
                <span>Butir Soal ({questions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setBankSubTab("analysis")}
                className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  bankSubTab === "analysis"
                    ? "seg-btn-active font-semibold shadow-sm"
                    : "seg-btn-idle"
                }`}
              >
                <BarChart3 size={13} />
                <span>Analisis Butir &amp; TP</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
            <div className="min-w-0">
              <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
                {isLoadingQuestions ? "—" : questions.length}
              </div>
              <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2">
                Butir Soal
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
                {uniqueTpCodesInBank.length}
              </div>
              <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2">
                Kode TP
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
                30
              </div>
              <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2">
                Target Ideal
              </div>
            </div>
          </div>
        </motion.div>

        {bankSubTab === "analysis" ? (
          <div className="space-y-5 relative z-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[
                {
                  label: "TP Terlemah",
                  val: itemAnalytics.weakestTp
                    ? itemAnalytics.weakestTp.code
                    : "—",
                  sub: itemAnalytics.weakestTp
                    ? `Benar ${itemAnalytics.weakestTp.accuracyPct}% (${itemAnalytics.weakestTp.attempts} jwb)`
                    : "Belum ada data jawaban",
                  tint: "badge-tint-rose",
                },
                {
                  label: "Soal Sulit (<45%)",
                  val: itemAnalytics.hardCount,
                  sub: "Perlu ditinjau / diulas",
                  tint: "badge-tint-amber",
                },
                {
                  label: "Soal Sedang (45–79%)",
                  val: itemAnalytics.mediumCount,
                  sub: "Daya pembeda ideal",
                  tint: "badge-tint-sky",
                },
                {
                  label: "Soal Mudah (≥80%)",
                  val: itemAnalytics.easyCount,
                  sub: "Tingkat ketercapaian tinggi",
                  tint: "badge-tint-emerald",
                },
              ].map((card, idx) => (
                <motion.div
                  key={card.label}
                  {...staggerReveal(idx + 1)}
                  className="edufit-card-primary p-4 sm:p-5 space-y-2"
                >
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-medium ${card.tint}`}
                  >
                    {card.label}
                  </span>
                  <div className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight">
                    {card.val}
                  </div>
                  <p className="text-[11px] opacity-65 truncate">{card.sub}</p>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 edufit-card-primary p-5 sm:p-6 space-y-3.5">
                <div>
                  <span className="text-xs font-semibold text-role-accent block">
                    Pemetaan Kompetensi
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                    Distribusi &amp; Validitas per Kode TP
                  </h3>
                </div>

                {itemAnalytics.tpBreakdown.length === 0 ? (
                  <p className="py-8 text-center text-xs opacity-60">
                    Belum ada pemetaan soal pada paket ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {itemAnalytics.tpBreakdown.map((tp) => {
                      const diff = getDifficultyMeta(
                        tp.accuracyPct,
                        tp.attempts
                      );
                      return (
                        <div
                          key={tp.code}
                          className="p-3.5 rounded-[18px] edufit-surface-subtle space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold edufit-tabular text-role-accent">
                              TP {tp.code} ({tp.questionCount} soal)
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10.5px] edufit-tabular font-medium ${diff.badgeClass}`}
                            >
                              {tp.attempts > 0
                                ? `${tp.accuracyPct}% Benar`
                                : "Belum Diuji"}
                            </span>
                          </div>
                          {tpCatalog[tp.code] && (
                            <p className="text-[11px] opacity-70 line-clamp-1">
                              {tpCatalog[tp.code]}
                            </p>
                          )}
                          <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${diff.barClass}`}
                              style={{
                                width: `${
                                  tp.attempts > 0 ? tp.accuracyPct : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 edufit-card-primary p-5 sm:p-6 space-y-3.5">
                <div>
                  <span className="text-xs font-semibold text-role-accent block">
                    Inspeksi Butir Soal
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                    Urutan Soal Tersulit ke Termudah
                  </h3>
                </div>

                {itemAnalytics.hardestQuestions.length === 0 ? (
                  <div className="py-12 text-center text-xs sm:text-sm opacity-60">
                    Belum ada riwayat jawaban masuk pada paket ujian ini.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto no-scrollbar pr-0.5">
                    {itemAnalytics.hardestQuestions.map((item) => {
                      const diff = getDifficultyMeta(
                        item.stat.accuracyPct,
                        item.stat.attempts
                      );
                      const cleanKey = String(item.correct_answer || "A")
                        .trim()
                        .toUpperCase();
                      return (
                        <div
                          key={item.id}
                          className="p-4 rounded-[18px] bg-[var(--ref-card-subtle)] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] edufit-tabular font-semibold bg-[var(--role-nav-active-bg)] text-white">
                                #{item.number}
                              </span>
                              <span className="text-xs font-semibold edufit-tabular text-role-accent">
                                TP {item.learning_objective_code || "UMUM"}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${diff.badgeClass}`}
                              >
                                {diff.label} · {item.stat.accuracyPct}% Benar
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(item)}
                              className="px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer bg-[var(--ref-card-solid)] border border-[var(--ref-border)] edufit-tactile"
                            >
                              Ubah Soal
                            </button>
                          </div>

                          <p className="text-xs sm:text-sm leading-relaxed line-clamp-2">
                            {item.question_text}
                          </p>

                          <div className="grid grid-cols-4 gap-1.5 text-[11px] edufit-tabular">
                            {["A", "B", "C", "D"].map((opt) => {
                              const cnt = item.stat.options[opt] || 0;
                              const isKey = opt === cleanKey;
                              return (
                                <div
                                  key={opt}
                                  className={`px-2 py-1.5 rounded-xl flex items-center justify-center gap-1 ${
                                    isKey
                                      ? "badge-tint-emerald font-semibold"
                                      : "bg-[var(--ref-card-solid)] opacity-80"
                                  }`}
                                >
                                  <span>
                                    {opt}: {cnt}
                                  </span>
                                  {isKey && (
                                    <Check size={11} strokeWidth={2.6} />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4 relative z-20">
            {/* TOOLBAR FILTER + SEARCH + PILIH MASSAL + TAMBAH SOAL */}
            <div className="edufit-card-primary p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
              <div className="flex items-center gap-1 p-1 rounded-full edufit-surface-subtle overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedTpFilter("ALL")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedTpFilter === "ALL"
                      ? "seg-btn-active font-semibold shadow-2xs"
                      : "seg-btn-idle"
                  }`}
                >
                  Semua ({questions.length})
                </button>
                {uniqueTpCodesInBank.map((tp) => {
                  const active = selectedTpFilter === tp;
                  const cnt = questions.filter(
                    (q) => String(q.learning_objective_code || "").trim() === tp
                  ).length;
                  return (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setSelectedTpFilter(tp)}
                      className={`px-3 py-1.5 rounded-full text-xs edufit-tabular font-medium whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? "seg-btn-active font-semibold shadow-2xs"
                          : "seg-btn-idle"
                      }`}
                    >
                      {tp} ({cnt})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <div className="relative flex-1 sm:w-56">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                  <input
                    type="text"
                    value={questionSearch}
                    onChange={(e) => setQuestionSearch(e.target.value)}
                    placeholder="Cari pertanyaan atau pilihan..."
                    className="w-full pl-10 pr-8 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
                  />
                  {questionSearch && (
                    <button
                      type="button"
                      onClick={() => setQuestionSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsSelectMode((prev) => {
                      const next = !prev;
                      if (!next) {
                        setSelectedQuestionIds([]);
                        setBulkActionDropdown(null);
                      }
                      return next;
                    });
                  }}
                  className={`h-10 px-4 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer edufit-tactile ${
                    isSelectMode
                      ? "bg-[var(--role-panel-bg)] text-[var(--role-panel-text)]"
                      : "edufit-surface-subtle"
                  }`}
                >
                  <CheckSquare size={14} />
                  <span>{isSelectMode ? "Selesai Pilih" : "Pilih Massal"}</span>
                </button>

                <button
                  type="button"
                  onClick={openAddQuestionModal}
                  className="h-10 px-5 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary shrink-0 edufit-tactile"
                >
                  <Plus size={15} strokeWidth={2.4} /> Tambah Soal
                </button>
              </div>
            </div>

            {/* BULK ACTION BAR UNTUK BANK SOAL */}
            <AnimatePresence>
              {isSelectMode && (
                <motion.div
                  initial={
                    prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="p-3.5 sm:p-4 rounded-[20px] telemetry-bar-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-30"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleSelectAllQuestions}
                      className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      {selectedQuestionIds.length ===
                        filteredQuestions.length && filteredQuestions.length > 0
                        ? "Batal Semua"
                        : `Pilih Semua (${filteredQuestions.length})`}
                    </button>
                    <span className="text-xs font-medium text-[#f6c8a8] edufit-tabular">
                      {selectedQuestionIds.length} soal dipilih
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Ubah Kode TP Massal */}
                    <div className="relative">
                      <button
                        type="button"
                        disabled={
                          selectedQuestionIds.length === 0 || isBulkMutating
                        }
                        onClick={() =>
                          setBulkActionDropdown(
                            bulkActionDropdown === "tp" ? null : "tp"
                          )
                        }
                        className="h-9 px-3.5 rounded-full bg-white text-[#111111] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <span>Ubah Kode TP</span>
                        <ChevronDown size={13} />
                      </button>

                      {bulkActionDropdown === "tp" && (
                        <div className="absolute right-0 top-full mt-2 w-44 rounded-[18px] p-1.5 shadow-2xl z-50 edufit-dropdown-menu">
                          {tpSuggestions.map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() => handleBulkAssignTp(code)}
                              className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium edufit-tabular hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                            >
                              TP {code}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Salin ke Paket Lain */}
                    {otherEvaluationsForTransfer.length > 0 && (
                      <>
                        <div className="relative">
                          <button
                            type="button"
                            disabled={
                              selectedQuestionIds.length === 0 || isBulkMutating
                            }
                            onClick={() =>
                              setBulkActionDropdown(
                                bulkActionDropdown === "copy" ? null : "copy"
                              )
                            }
                            className="h-9 px-3.5 rounded-full bg-[#2c705c] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                          >
                            <Copy size={12.5} />
                            <span>Salin ke Paket</span>
                            <ChevronDown size={13} />
                          </button>

                          {bulkActionDropdown === "copy" && (
                            <div className="absolute right-0 top-full mt-2 w-64 max-h-56 overflow-y-auto no-scrollbar rounded-[18px] p-1.5 shadow-2xl z-50 edufit-dropdown-menu">
                              {otherEvaluationsForTransfer.map((ev) => (
                                <button
                                  key={ev.id}
                                  type="button"
                                  onClick={() =>
                                    handleBulkTransferQuestions(ev, "copy")
                                  }
                                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer truncate"
                                >
                                  Kls {ev.grade_level} · {ev.title}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="relative">
                          <button
                            type="button"
                            disabled={
                              selectedQuestionIds.length === 0 || isBulkMutating
                            }
                            onClick={() =>
                              setBulkActionDropdown(
                                bulkActionDropdown === "move" ? null : "move"
                              )
                            }
                            className="h-9 px-3.5 rounded-full bg-[#c76d45] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                          >
                            <FolderInput size={12.5} />
                            <span>Pindah Paket</span>
                            <ChevronDown size={13} />
                          </button>

                          {bulkActionDropdown === "move" && (
                            <div className="absolute right-0 top-full mt-2 w-64 max-h-56 overflow-y-auto no-scrollbar rounded-[18px] p-1.5 shadow-2xl z-50 edufit-dropdown-menu">
                              {otherEvaluationsForTransfer.map((ev) => (
                                <button
                                  key={ev.id}
                                  type="button"
                                  onClick={() =>
                                    handleBulkTransferQuestions(ev, "move")
                                  }
                                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer truncate"
                                >
                                  Kls {ev.grade_level} · {ev.title}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Hapus Massal */}
                    <button
                      type="button"
                      disabled={
                        selectedQuestionIds.length === 0 || isBulkMutating
                      }
                      onClick={() =>
                        setDeleteTarget({
                          kind: "bulk_questions",
                          ids: [...selectedQuestionIds],
                        })
                      }
                      className="h-9 px-3.5 rounded-full bg-[#be3a34] hover:bg-[#9b2822] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Trash2 size={13} />
                      <span>Hapus ({selectedQuestionIds.length})</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* GRID BUTIR SOAL */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 relative z-10">
              {isLoadingQuestions ? (
                [1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-60 rounded-[24px] animate-pulse edufit-surface-subtle"
                  />
                ))
              ) : filteredQuestions.length === 0 ? (
                <div className="col-span-full p-10 text-center rounded-[24px] border border-dashed border-hairline opacity-75 space-y-3">
                  <Database className="w-9 h-9 mx-auto opacity-50" />
                  <p className="text-sm">
                    Belum ada butir soal pada pilihan pencarian ini.
                  </p>
                  <button
                    type="button"
                    onClick={openAddQuestionModal}
                    className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                  >
                    <Plus size={14} /> Tambah Soal Pertama
                  </button>
                </div>
              ) : (
                filteredQuestions.map((q, index) => {
                  const normalizedCorrect = String(q.correct_answer || "A")
                    .trim()
                    .toUpperCase();
                  const tpCode = String(
                    q.learning_objective_code || "UMUM"
                  ).trim();
                  const qStat = itemAnalytics.byQuestionId[q.id];
                  const diff = getDifficultyMeta(
                    qStat?.accuracyPct || 0,
                    qStat?.attempts || 0
                  );
                  const isSelected = selectedQuestionIds.includes(q.id);

                  return (
                    <motion.div
                      key={q.id}
                      {...staggerReveal(index % 6)}
                      onClick={() => {
                        if (isSelectMode) toggleQuestionSelect(q.id);
                      }}
                      className={`edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 ${
                        isSelectMode ? "cursor-pointer" : ""
                      } ${isSelected ? "bento-showcase-selected" : ""}`}
                    >
                      <div className="min-w-0">
                        <div className="flex justify-between items-start gap-2 mb-3.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {isSelectMode && (
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                                  isSelected
                                    ? "bg-[#2c705c] text-white"
                                    : "edufit-surface-subtle opacity-70"
                                }`}
                              >
                                {isSelected ? (
                                  <Check size={14} strokeWidth={2.5} />
                                ) : (
                                  <Square size={13} />
                                )}
                              </span>
                            )}
                            <span className="w-8 h-8 rounded-full text-xs font-semibold edufit-tabular flex items-center justify-center shrink-0 bg-[var(--role-nav-active-bg)] text-white">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold edufit-tabular block text-role-accent">
                                TP {tpCode}
                              </span>
                              {tpCatalog[tpCode] && (
                                <span className="text-[11px] opacity-65 block line-clamp-1">
                                  {tpCatalog[tpCode]}
                                </span>
                              )}
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openDuplicateQuestionModal(q)}
                              className="w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle hover:opacity-85 edufit-tactile"
                              title="Duplikat Soal"
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(q)}
                              className="w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle hover:opacity-85 edufit-tactile"
                              title="Ubah Soal"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ kind: "question", item: q })
                              }
                              className="w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                              title="Hapus Soal"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm sm:text-[15px] font-medium leading-relaxed mb-4 break-words">
                          {q.question_text}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(["A", "B", "C", "D"] as const).map((optKey) => {
                            const isCorrect = normalizedCorrect === optKey;
                            const optVal =
                              optKey === "A"
                                ? q.option_a
                                : optKey === "B"
                                ? q.option_b
                                : optKey === "C"
                                ? q.option_c
                                : q.option_d;
                            return (
                              <div
                                key={optKey}
                                className={`p-3 rounded-[14px] text-xs flex items-start justify-between gap-2 ${
                                  isCorrect
                                    ? "badge-tint-role font-semibold"
                                    : "edufit-surface-subtle"
                                }`}
                              >
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <span className="edufit-tabular font-semibold shrink-0">
                                    {optKey}.
                                  </span>
                                  <span className="leading-relaxed break-words">
                                    {optVal || "—"}
                                  </span>
                                </div>
                                {isCorrect && (
                                  <Check size={14} className="shrink-0 mt-0.5" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
                        <span
                          className={`px-2.5 py-1 rounded-full edufit-tabular font-medium ${diff.badgeClass}`}
                        >
                          {qStat && qStat.attempts > 0
                            ? `${qStat.accuracyPct}% Benar (${qStat.attempts} jwb)`
                            : "Belum dijawab"}
                        </span>
                        <span className="px-2.5 py-1 rounded-full badge-tint-role edufit-tabular font-semibold flex items-center gap-1">
                          <CheckCircle2 size={12} /> Kunci: {normalizedCorrect}
                        </span>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* MODAL TAMBAH / UBAH BUTIR SOAL */}
        <AnimatePresence>
          {isQuestionModalOpen && (
            <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/70 backdrop-blur-xs"
                onClick={() => setIsQuestionModalOpen(false)}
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
                className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
              >
                <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

                <button
                  type="button"
                  onClick={() => setIsQuestionModalOpen(false)}
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                  aria-label="Tutup Form Soal"
                >
                  <X size={17} />
                </button>

                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Kelas {activeEval.grade_level} · {activeEval.title}
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                  {editingQuestionId ? "Ubah Butir Soal" : "Tambah Butir Soal"}
                </h2>

                <form onSubmit={handleSaveQuestion} className="space-y-4">
                  <div>
                    <label className="text-xs font-medium opacity-70 block mb-2">
                      Kode Tujuan Pembelajaran (TP)
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tpSuggestions.map((code) => {
                        const active =
                          formData.learning_objective_code
                            .trim()
                            .toUpperCase() === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                learning_objective_code: code,
                              })
                            }
                            className={`px-3.5 py-2 rounded-full text-xs font-semibold edufit-tabular transition-colors cursor-pointer ${
                              active
                                ? "seg-btn-active"
                                : "edufit-surface-subtle"
                            }`}
                          >
                            {code}
                          </button>
                        );
                      })}
                      <input
                        required
                        type="text"
                        value={formData.learning_objective_code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            learning_objective_code: e.target.value,
                          })
                        }
                        placeholder="Kode TP"
                        className="px-3.5 py-2 rounded-full text-xs font-semibold edufit-tabular w-24 focus:outline-none text-center edufit-surface-subtle"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium opacity-70 block mb-1.5">
                      Rumusan Pertanyaan
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formData.question_text}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          question_text: e.target.value,
                        })
                      }
                      placeholder="Tuliskan pertanyaan ujian dengan jelas..."
                      className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm focus:outline-none resize-y edufit-surface-subtle"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(["a", "b", "c", "d"] as const).map((opt) => (
                      <div key={opt}>
                        <label className="text-[11px] font-medium opacity-70 block mb-1">
                          Pilihan {opt.toUpperCase()}
                        </label>
                        <input
                          required
                          type="text"
                          value={formData[`option_${opt}`]}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              [`option_${opt}`]: e.target.value,
                            })
                          }
                          placeholder={`Isi pilihan ${opt.toUpperCase()}...`}
                          className="w-full px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm focus:outline-none edufit-surface-subtle"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="text-xs font-medium opacity-70 block mb-2">
                      Kunci Jawaban Benar
                    </label>
                    <div className="grid grid-cols-4 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                      {["A", "B", "C", "D"].map((ans) => {
                        const active =
                          String(formData.correct_answer || "A")
                            .trim()
                            .toUpperCase() === ans;
                        return (
                          <button
                            key={ans}
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, correct_answer: ans })
                            }
                            className={`py-2.5 rounded-full text-xs font-semibold edufit-tabular transition-all cursor-pointer ${
                              active
                                ? "seg-btn-active shadow-sm"
                                : "seg-btn-idle"
                            }`}
                          >
                            {ans}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingQuestion}
                    className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                  >
                    <Save size={14} />
                    <span>
                      {isSubmittingQuestion
                        ? "Menyimpan..."
                        : "Simpan Butir Soal"}
                    </span>
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL IMPOR BANYAK SOAL */}
        <AnimatePresence>
          {isBulkModalOpen && (
            <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/70 backdrop-blur-xs"
                onClick={() => !isSavingBulk && setIsBulkModalOpen(false)}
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
                className="w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal space-y-4"
              >
                <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

                <button
                  type="button"
                  disabled={isSavingBulk}
                  onClick={() => setIsBulkModalOpen(false)}
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={17} />
                </button>

                <div>
                  <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                    Impor Cepat dari Excel / Spreadsheet
                  </span>
                  <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                    Tempel Banyak Soal Sekaligus
                  </h2>
                  <p className="text-xs opacity-70 mt-1 leading-relaxed">
                    Salin baris dari Excel (pisahkan dengan Tab atau tanda{" "}
                    <strong>|</strong>) dengan urutan 7 kolom:
                    <br />
                    <span className="font-semibold text-role-accent">
                      Kode TP | Pertanyaan | Opsi A | Opsi B | Opsi C | Opsi D |
                      Kunci (A/B/C/D)
                    </span>
                  </p>
                </div>

                <textarea
                  rows={7}
                  value={bulkRawText}
                  onChange={(e) => setBulkRawText(e.target.value)}
                  placeholder={`X-1 | Komponen utama kebugaran jantung adalah... | Daya tahan | Kelincahan | Kecepatan | Keseimbangan | A`}
                  className="w-full p-3.5 rounded-[18px] text-xs leading-relaxed outline-none edufit-surface-subtle"
                />

                <div className="p-3.5 rounded-[18px] edufit-surface-subtle flex items-center justify-between gap-2 text-xs">
                  <span>Soal terdeteksi siap disimpan:</span>
                  <span className="px-3 py-1 rounded-full edufit-tabular font-semibold badge-tint-role">
                    {bulkPreviewList.length} Soal
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isSavingBulk}
                    onClick={() => setIsBulkModalOpen(false)}
                    className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={bulkPreviewList.length === 0 || isSavingBulk}
                    onClick={handleSaveBulkQuestions}
                    className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-45 edufit-tactile"
                  >
                    {isSavingBulk
                      ? "Menyimpan..."
                      : `Simpan ${bulkPreviewList.length} Soal`}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL KONFIRMASI HAPUS BUTIR SOAL (SATUAN / MASSAL) */}
        <AnimatePresence>
          {deleteTarget &&
            (deleteTarget.kind === "question" ||
              deleteTarget.kind === "bulk_questions") && (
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
                    <h3 className="text-xl font-medium tracking-tight">
                      {deleteTarget.kind === "question"
                        ? "Hapus Butir Soal?"
                        : `Hapus ${deleteTarget.ids.length} Butir Soal?`}
                    </h3>
                    <p className="text-xs sm:text-sm opacity-70 leading-relaxed line-clamp-3">
                      {deleteTarget.kind === "question"
                        ? `"${deleteTarget.item.question_text}" akan dihapus permanen dari Bank Soal.`
                        : `Sebanyak ${deleteTarget.ids.length} soal terpilih akan dihapus permanen dan nilai siswa pada paket ini dihitung ulang.`}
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

  // ==========================================================================
  // VIEW 2: OVERVIEW PAKET UJIAN (RALLYO CLUB + CLONE PAKET)
  // ==========================================================================
  const maxGradeSoal = Math.max(
    1,
    ...overviewStats.gradeBars.map((b) => b.questionCount)
  );

  const activeGaugePct =
    gaugeMode === "total"
      ? overviewStats.readinessTotalPct
      : gaugeMode === "pre"
      ? overviewStats.readinessPrePct
      : overviewStats.readinessPostPct;

  const gaugeRadius = 50;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * gaugeCircumference;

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
              Bank Soal &amp; Evaluasi
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)]">
              <FileCheck2 size={12.5} className="text-role-accent shrink-0" />
              <span>
                {selectedGrade === "all"
                  ? "Paket Pre-Test & Post-Test Kelas X–XII"
                  : `Fokus Evaluasi Kelas ${selectedGrade}`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => fetchEvaluations(true)}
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
            Ujian &amp; <span className="text-role-accent">Bank Soal</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : overviewStats.totalPackages}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Paket Ujian
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : overviewStats.totalQuestions}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Butir Soal
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : overviewStats.tpCountScoped}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Kode TP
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
                Daftar Paket Ujian Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchEvaluations(true)}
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
            <span className="truncate">Cakupan Jenjang</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              SMA / SMK
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium tracking-tight truncate">
              {selectedGrade === "all"
                ? "Kelas X–XII"
                : `Kelas ${selectedGrade}`}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0">
              {selectedGrade === 10
                ? "Fase E"
                : selectedGrade === "all"
                ? "Fase E & F"
                : "Fase F"}
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Komposisi Paket</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Pre &amp; Post
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading
                ? "—"
                : `${overviewStats.preCount} Pre · ${overviewStats.postCount} Post`}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0">
              Aktif
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Kelengkapan Bank Soal</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Target 30 / Paket
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${overviewStats.readinessTotalPct}%`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0 edufit-tabular">
              {isLoading
                ? "—"
                : `${overviewStats.totalQuestions}/${overviewStats.targetTotal} Soal`}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Paket Siap</span>
            <span className="edufit-tabular opacity-65 shrink-0">
              &ge;20 Soal
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading
                ? "—"
                : `${overviewStats.readyPackages}/${overviewStats.totalPackages}`}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] flex items-center justify-center shrink-0">
              <Database size={14} />
            </span>
          </div>
        </div>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO 3 KOLOM SEJAJAR
         ==================================================================== */}
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 mb-8 relative z-20 items-stretch"
        ref={typeDropdownRef}
      >
        {/* BENTO 1: FILTER & BUAT PAKET */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                <SlidersHorizontal size={12.5} className="text-role-accent" />
                <span>Saring Paket</span>
              </span>
              <button
                type="button"
                onClick={handleExportEvaluasiCSV}
                disabled={isLoading || filteredEvaluations.length === 0}
                className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
              >
                <Download size={12} /> Unduh CSV
              </button>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                Kelola Paket Ujian
              </h2>
              <p className="text-xs sm:text-[13px] opacity-65 mt-1 leading-relaxed">
                Buat, ubah, atau duplikat paket Pre-Test &amp; Post-Test lengkap
                beserta seluruh butir soalnya.
              </p>
            </div>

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

            <div className="relative">
              <button
                type="button"
                aria-expanded={isTypeDropdownOpen}
                onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                className={`w-full py-2.5 text-sm sm:text-base font-medium cursor-pointer flex items-center justify-between gap-2 text-left edufit-underline-select ${
                  isTypeDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {selectedType === "all"
                    ? "Semua Jenis Ujian"
                    : selectedType === "pretest"
                    ? "Pre-Test (Ujian Awal)"
                    : "Post-Test (Ujian Akhir)"}
                </span>
                <ChevronDown
                  size={17}
                  className={`transition-transform opacity-60 shrink-0 ${
                    isTypeDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isTypeDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden edufit-dropdown-menu"
                  >
                    {(
                      [
                        { k: "all", l: "Semua Jenis Ujian" },
                        { k: "pretest", l: "Pre-Test (Ujian Awal)" },
                        { k: "posttest", l: "Post-Test (Ujian Akhir)" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.k}
                        type="button"
                        onClick={() => {
                          setSelectedType(opt.k);
                          setIsTypeDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                          selectedType === opt.k
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleExportEvaluasiCSV}
              disabled={isLoading || filteredEvaluations.length === 0}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45 edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Download size={13.5} className="shrink-0" />
                <span className="truncate">Unduh Rekap</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>

            <button
              type="button"
              onClick={openCreateEvalModal}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Plus size={14} strokeWidth={2.4} className="shrink-0" />
                <span className="truncate">Buat Paket</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>
          </div>
        </motion.section>

        {/* BENTO 2: SEBARAN SOAL PER JENJANG */}
        <motion.section
          {...staggerReveal(3)}
          className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
              <BarChart3 size={13} className="text-[#c76d45] shrink-0" />
              <span className="truncate">Sebaran Soal per Jenjang</span>
            </div>
            {selectedGrade !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedGrade("all")}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-rose cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : overviewStats.totalQuestions}
            </span>
            <span className="text-xs sm:text-sm font-medium opacity-65">
              {selectedGrade === "all"
                ? "Total Soal Kelas X–XII"
                : `Total Soal Kelas ${selectedGrade}`}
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
                {overviewStats.gradeBars.map((bar) => {
                  const pct =
                    bar.questionCount <= 0
                      ? 8
                      : Math.max(
                          20,
                          Math.round((bar.questionCount / maxGradeSoal) * 100)
                        );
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
                      title={`Kelas ${bar.grade}: ${bar.questionCount} soal (${bar.packageCount} paket)`}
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
                        {bar.questionCount}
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
                              : "bg-[#2c705c] group-hover:bg-[#c76d45]"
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

        {/* BENTO 3: KESIAPAN BANK SOAL (WARM RADIAL DIAL) */}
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
                  { key: "total", label: "Total" },
                  { key: "pre", label: "Pre" },
                  { key: "post", label: "Post" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setGaugeMode(t.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    gaugeMode === t.key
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
                    id="evalDialWarm"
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
                    id="evalDialTeal"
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
                    gaugeMode === "post"
                      ? "url(#evalDialTeal)"
                      : "url(#evalDialWarm)"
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
                  {gaugeMode === "total"
                    ? "Target 30"
                    : gaugeMode === "pre"
                    ? "Pre-Test"
                    : "Post-Test"}
                </span>
              </div>
            </div>

            <p className="text-xs opacity-65 text-center mt-2">
              {gaugeMode === "total"
                ? `Kelengkapan ${overviewStats.totalQuestions} dari ${overviewStats.targetTotal} target soal ideal`
                : gaugeMode === "pre"
                ? `${overviewStats.preQuestions} butir soal pada ${overviewStats.preCount} paket Pre-Test`
                : `${overviewStats.postQuestions} butir soal pada ${overviewStats.postCount} paket Post-Test`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline text-center text-xs edufit-tabular">
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : overviewStats.preQuestions}
              </span>
              <span className="text-[11px] opacity-60">Soal Pre</span>
            </div>
            <div>
              <span className="font-semibold block text-role-accent">
                {isLoading ? "—" : overviewStats.postQuestions}
              </span>
              <span className="text-[11px] opacity-60">Soal Post</span>
            </div>
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : `${overviewStats.tpCountScoped} TP`}
              </span>
              <span className="text-[11px] opacity-60">Acuan TP</span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 4: DAFTAR PAKET UJIAN + PENCARIAN + FILTER KESIAPAN + CLONE
         ==================================================================== */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-end mb-4 gap-3.5 relative z-10">
        <div className="min-w-0">
          <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1.5">
            Katalog Paket Evaluasi
          </span>
          <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
            Paket Ujian ({filteredEvaluations.length})
          </h3>
          <p className="text-xs opacity-65 mt-0.5">
            Ketuk kartu untuk membuka Bank Soal, impor massal, duplikat paket,
            atau analisis butir per TP.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-card-primary !rounded-full">
            {(
              [
                { k: "all", l: "Semua" },
                { k: "ready", l: "Siap ≥20" },
                { k: "needs_more", l: "Kurang <20" },
              ] as const
            ).map((r) => (
              <button
                key={r.k}
                type="button"
                onClick={() => setReadinessFilter(r.k)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium cursor-pointer transition-all ${
                  readinessFilter === r.k
                    ? "seg-btn-active font-semibold"
                    : "seg-btn-idle"
                }`}
              >
                {r.l}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:w-52">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50" />
            <input
              type="text"
              value={evalSearch}
              onChange={(e) => setEvalSearch(e.target.value)}
              placeholder="Cari nama paket..."
              className="w-full h-10 pl-9 pr-8 rounded-full text-xs font-medium outline-none edufit-card-primary !rounded-full"
            />
            {evalSearch && (
              <button
                type="button"
                onClick={() => setEvalSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openCreateEvalModal}
            className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm edufit-tactile"
          >
            <Plus size={14} strokeWidth={2.4} /> Buat Paket
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 relative z-10">
        {isLoading ? (
          [0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[225px] rounded-[24px] animate-pulse edufit-surface-subtle"
            />
          ))
        ) : filteredEvaluations.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 p-10 text-center rounded-[24px] border border-dashed border-hairline space-y-3">
            <p className="text-sm opacity-65">
              Belum ada paket ujian pada pilihan filter ini.
            </p>
            <button
              type="button"
              onClick={openCreateEvalModal}
              className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Plus size={14} /> Buat Paket Pertama
            </button>
          </div>
        ) : (
          filteredEvaluations.map((ev, index) => {
            const isPosttest =
              classifyEvaluationType(ev.type, ev.title) === "posttest";
            const qCount = Number(ev.question_bank?.[0]?.count) || 0;
            const readinessRatio = Math.min(
              100,
              Math.round((qCount / 30) * 100)
            );
            const bentoClass =
              BENTO_SHOWCASE_CLASSES[index % BENTO_SHOWCASE_CLASSES.length];

            return (
              <motion.article
                key={ev.id}
                {...staggerReveal(index % 6)}
                onClick={() => handleOpenBank(ev)}
                className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[225px] group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 ${bentoClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-medium edufit-tabular ${
                        isPosttest ? "badge-tint-role" : "badge-tint-amber"
                      }`}
                    >
                      Kelas {ev.grade_level} ·{" "}
                      {isPosttest ? "Post-Test" : "Pre-Test"}
                    </span>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => openCloneEvalModal(ev, e)}
                        className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-[#2c705c] hover:text-white transition-colors cursor-pointer"
                        title="Duplikat Paket beserta Seluruh Soalnya"
                      >
                        <Copy size={12.5} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openEditEvalModal(ev, e)}
                        className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-[var(--role-panel-bg)] hover:text-white transition-colors cursor-pointer"
                        title="Ubah Paket Ujian"
                      >
                        <Edit3 size={12.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ kind: "eval", item: ev })
                        }
                        className="w-8 h-8 rounded-full flex items-center justify-center badge-tint-rose hover:opacity-80 transition-opacity cursor-pointer"
                        title="Hapus Paket Ujian"
                      >
                        <Trash2 size={12.5} />
                      </button>
                      <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#c76d45] group-hover:text-white transition-colors">
                        <ArrowUpRight size={14} />
                      </span>
                    </div>
                  </div>

                  <h4 className="text-base sm:text-lg font-medium tracking-[-0.02em] leading-snug mb-3 line-clamp-2">
                    {ev.title}
                  </h4>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] edufit-tabular">
                      <span className="opacity-65">Kesiapan Butir</span>
                      <span className="font-semibold">{qCount} / 30 Soal</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          qCount >= 25
                            ? "bg-[#2c705c]"
                            : isPosttest
                            ? "bg-[#597a32]"
                            : "bg-[#c76d45]"
                        }`}
                        style={{ width: `${readinessRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 pt-4 mt-5 border-t border-black/8 dark:border-white/10 edufit-tabular">
                  <div>
                    <span className="text-[11px] opacity-60 block">
                      Status Paket
                    </span>
                    <span className="text-xs sm:text-sm font-medium mt-0.5 block">
                      {qCount >= 20
                        ? "Siap Digunakan"
                        : qCount > 0
                        ? "Perlu Tambahan"
                        : "Belum Ada Soal"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] opacity-60 block">
                      Jumlah Soal
                    </span>
                    <span className="text-lg sm:text-xl font-medium text-role-accent leading-tight">
                      {qCount} Soal
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>

      {/* ====================================================================
          MODAL 1: BUAT / UBAH PAKET UJIAN
         ==================================================================== */}
      <AnimatePresence>
        {isEvalModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsEvalModalOpen(false)}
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
              className="w-full sm:max-w-lg p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsEvalModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pengaturan Ujian Pemahaman
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {editingEvalId ? "Ubah Paket Ujian" : "Buat Paket Ujian Baru"}
              </h2>

              <form onSubmit={handleSaveEvaluation} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Jenjang Kelas
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          setEvalFormData({ ...evalFormData, grade_level: g })
                        }
                        className={`py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          Number(evalFormData.grade_level) === g
                            ? "seg-btn-active shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        Kelas {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Jenis Ujian
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {(
                      [
                        { key: "pretest", label: "Pre-Test (Awal)" },
                        { key: "posttest", label: "Post-Test (Akhir)" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() =>
                          setEvalFormData({ ...evalFormData, type: t.key })
                        }
                        className={`py-2.5 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          evalFormData.type === t.key
                            ? "seg-btn-active shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Judul Paket Ujian
                  </label>
                  <input
                    required
                    type="text"
                    value={evalFormData.title}
                    onChange={(e) =>
                      setEvalFormData({
                        ...evalFormData,
                        title: e.target.value,
                      })
                    }
                    placeholder="Contoh: Ujian Kebugaran Jasmani Kelas X"
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingEval}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSubmittingEval ? "Menyimpan..." : "Simpan Paket Ujian"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: DUPLIKAT PAKET UJIAN BESERTA SELURUH SOALNYA
         ==================================================================== */}
      <AnimatePresence>
        {cloneSourceEval && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isCloningEval && setCloneSourceEval(null)}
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
              className="w-full sm:max-w-lg p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                disabled={isCloningEval}
                onClick={() => setCloneSourceEval(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Duplikat Paket &amp; Seluruh Bank Soal (
                {Number(cloneSourceEval.question_bank?.[0]?.count) || 0} Soal)
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Salin dari &quot;{cloneSourceEval.title}&quot;
              </h2>
              <p className="text-xs opacity-65 mb-5 leading-relaxed">
                Seluruh butir soal, pilihan A–D, kode TP, dan kunci jawaban akan
                disalin ke paket baru secara otomatis.
              </p>

              <form onSubmit={handleCloneEvaluation} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Jenjang Tujuan
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          setCloneFormData({ ...cloneFormData, grade_level: g })
                        }
                        className={`py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          Number(cloneFormData.grade_level) === g
                            ? "seg-btn-active shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        Kelas {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-2">
                    Jenis Paket Baru
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {(
                      [
                        { key: "pretest", label: "Pre-Test (Awal)" },
                        { key: "posttest", label: "Post-Test (Akhir)" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() =>
                          setCloneFormData({ ...cloneFormData, type: t.key })
                        }
                        className={`py-2.5 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          cloneFormData.type === t.key
                            ? "seg-btn-active shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    Judul Paket Baru
                  </label>
                  <input
                    required
                    type="text"
                    value={cloneFormData.title}
                    onChange={(e) =>
                      setCloneFormData({
                        ...cloneFormData,
                        title: e.target.value,
                      })
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCloningEval}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Copy size={14} />
                  <span>
                    {isCloningEval
                      ? "Menyalin Paket & Soal..."
                      : "Duplikat Paket Sekarang"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: KONFIRMASI HAPUS PAKET UJIAN
         ==================================================================== */}
      <AnimatePresence>
        {deleteTarget && deleteTarget.kind === "eval" && (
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
                  Kelas {deleteTarget.item.grade_level}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  Hapus Paket Ujian?
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
                  Paket &quot;{deleteTarget.item.title}&quot; beserta seluruh
                  butir soal dan riwayat nilainya akan dihapus permanen.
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