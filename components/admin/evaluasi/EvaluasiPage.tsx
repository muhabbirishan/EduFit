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
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Database,
  Download,
  Edit3,
  FileCheck2,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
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
    barClass: "bg-rose-500",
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

  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [tpCatalog, setTpCatalog] =
    useState<Record<string, string>>(DEFAULT_TP_CATALOG);
  const [tpByGradeMap, setTpByGradeMap] = useState<Record<number, string[]>>({
    10: ["X-1", "X-2", "X-3", "X-4"],
    11: ["XI-1", "XI-2", "XI-3", "XI-4"],
    12: ["XII-1", "XII-2", "XII-3", "XII-4"],
  });
  const [submissionStats, setSubmissionStats] = useState<
    Record<string, { count: number; avg: number }>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Filter Daftar Evaluasi
  const [selectedGrade, setSelectedGrade] = useState<number | "all">("all");
  const [selectedType, setSelectedType] = useState<
    "all" | "pretest" | "posttest"
  >("all");
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const typeDropdownRef = useRef<HTMLDivElement>(null);

  // State Bank Soal Aktif + Analisis Butir Soal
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

  // State Modal Paket Evaluasi
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [editingEvalId, setEditingEvalId] = useState<string | null>(null);
  const [isSubmittingEval, setIsSubmittingEval] = useState(false);
  const [evalFormData, setEvalFormData] = useState({
    grade_level: 10,
    type: "pretest" as "pretest" | "posttest",
    title: "",
  });

  // State Modal Butir Soal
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

  // State Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "eval"; item: EvaluationRow }
    | { kind: "question"; item: QuestionRow }
    | null
  >(null);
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
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchEvaluations = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const [evalRes, scoreRes, instRes] = await Promise.all([
          supabase
            .from("master_evaluations")
            .select("*, question_bank(count)")
            .order("grade_level", { ascending: true })
            .order("type", { ascending: false })
            .order("created_at", { ascending: true }),
          supabase
            .from("student_evaluation_scores")
            .select("evaluation_id, score"),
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

          instRes.data.forEach((inst: any) => {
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
              objs.forEach((o: any) => {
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

        const statMap: Record<string, { sum: number; count: number }> = {};
        (scoreRes.data || []).forEach((s: any) => {
          const evId = String(s.evaluation_id || "");
          if (!evId) return;
          if (!statMap[evId]) statMap[evId] = { sum: 0, count: 0 };
          statMap[evId].sum += Number(s.score) || 0;
          statMap[evId].count += 1;
        });

        const finalStats: Record<string, { count: number; avg: number }> = {};
        Object.entries(statMap).forEach(([k, v]) => {
          finalStats[k] = {
            count: v.count,
            avg: v.count > 0 ? Math.round(v.sum / v.count) : 0,
          };
        });
        setSubmissionStats(finalStats);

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

  // Paginasi >1.000 baris untuk `student_answers` agar analisis butir 100% utuh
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
      const scoreRows = sesRes.data || [];
      if (totalQ === 0 || scoreRows.length === 0) return;

      const sesIds = scoreRows.map((s: any) => String(s.id));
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
        scoreRows.map((s: any) => {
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
    let totalMeasuredQuestions = 0;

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
        totalMeasuredQuestions += 1;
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
      totalMeasuredQuestions,
      totalAnswersRecorded: questionAnswers.length,
    };
  }, [questions, questionAnswers]);

  const handleOpenBank = (ev: EvaluationRow) => {
    setActiveEval(ev);
    setBankSubTab("questions");
    setQuestionSearch("");
    setSelectedTpFilter("ALL");
    fetchQuestions(ev.id);
  };

  const handleCloseBank = () => {
    setActiveEval(null);
    setQuestions([]);
    setQuestionAnswers([]);
    fetchEvaluations(false);
  };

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
          `TP ${payload.learning_objective_code} · Kunci ${validAnswer} (nilai siswa otomatis disesuaikan).`,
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

        const qIds = (qRes.data || []).map((q: any) => q.id);
        const scoreIds = (scoreRes.data || []).map((s: any) => s.id);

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
      } else {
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
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Butir Soal Dihapus",
          "Soal berhasil dihapus dan skor siswa disesuaikan.",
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

  const gradeScopedEvaluations = useMemo(() => {
    return evaluations.filter(
      (ev) =>
        selectedGrade === "all" ||
        Number(ev.grade_level) === Number(selectedGrade)
    );
  }, [evaluations, selectedGrade]);

  const filteredEvaluations = useMemo(() => {
    return gradeScopedEvaluations.filter((ev) => {
      if (selectedType === "all") return true;
      return classifyEvaluationType(ev.type, ev.title) === selectedType;
    });
  }, [gradeScopedEvaluations, selectedType]);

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
        String(item.question_text || "")
          .toLowerCase()
          .includes(q) ||
        String(item.learning_objective_code || "")
          .toLowerCase()
          .includes(q) ||
        String(item.option_a || "")
          .toLowerCase()
          .includes(q) ||
        String(item.option_b || "")
          .toLowerCase()
          .includes(q) ||
        String(item.option_c || "")
          .toLowerCase()
          .includes(q) ||
        String(item.option_d || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [questions, selectedTpFilter, questionSearch]);

  const totalQuestionsFiltered = useMemo(() => {
    return filteredEvaluations.reduce(
      (acc, ev) => acc + (Number(ev.question_bank?.[0]?.count) || 0),
      0
    );
  }, [filteredEvaluations]);

  const totalSubmissionsFiltered = useMemo(() => {
    return filteredEvaluations.reduce(
      (acc, ev) => acc + (submissionStats[ev.id]?.count || 0),
      0
    );
  }, [filteredEvaluations, submissionStats]);

  const { avgPretestScoped, avgPosttestScoped } = useMemo(() => {
    let preSum = 0;
    let preCnt = 0;
    let postSum = 0;
    let postCnt = 0;
    gradeScopedEvaluations.forEach((ev) => {
      const st = submissionStats[ev.id];
      if (st && st.count > 0) {
        const kind = classifyEvaluationType(ev.type, ev.title);
        if (kind === "pretest") {
          preSum += st.avg * st.count;
          preCnt += st.count;
        } else if (kind === "posttest") {
          postSum += st.avg * st.count;
          postCnt += st.count;
        }
      }
    });
    return {
      avgPretestScoped: preCnt > 0 ? Math.round(preSum / preCnt) : 0,
      avgPosttestScoped: postCnt > 0 ? Math.round(postSum / postCnt) : 0,
    };
  }, [gradeScopedEvaluations, submissionStats]);

  const filteredPretestCount = useMemo(
    () =>
      filteredEvaluations.filter(
        (e) => classifyEvaluationType(e.type, e.title) === "pretest"
      ).length,
    [filteredEvaluations]
  );

  const filteredPosttestCount = useMemo(
    () =>
      filteredEvaluations.filter(
        (e) => classifyEvaluationType(e.type, e.title) === "posttest"
      ).length,
    [filteredEvaluations]
  );

  const bankReadinessPct = useMemo(() => {
    if (filteredEvaluations.length === 0) return 0;
    const idealTotal = filteredEvaluations.length * 25;
    return Math.min(
      100,
      Math.round((totalQuestionsFiltered / idealTotal) * 100)
    );
  }, [filteredEvaluations.length, totalQuestionsFiltered]);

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
        `Analisis_Bank_Soal_${String(activeEval.title || "Ujian").replace(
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
        "Analisis Soal Diunduh",
        `${questions.length} butir soal & persentase benarnya siap dibuka di Excel.`,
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
      `Rekap_Ujian_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        [
          "Judul Paket Ujian",
          "Jenjang Kelas",
          "Jenis Ujian",
          "Jumlah Soal",
          "Siswa Mengerjakan",
          "Rata-Rata Nilai",
        ],
        ...filteredEvaluations.map((ev) => {
          const qCount = ev.question_bank?.[0]?.count || 0;
          const st = submissionStats[ev.id] || { count: 0, avg: 0 };
          const isPost =
            classifyEvaluationType(ev.type, ev.title) === "posttest";
          return [
            ev.title || "",
            `Kelas ${ev.grade_level}`,
            isPost ? "Post-Test" : "Pre-Test",
            qCount,
            st.count,
            `${st.avg}%`,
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
  // VIEW 1: DETAIL BANK SOAL & ANALISIS BUTIR SOAL
  // ==========================================================================
  if (activeEval) {
    const gradeNum = Number(activeEval.grade_level) || 10;
    const tpSuggestions = tpByGradeMap[gradeNum] || [
      "X-1",
      "X-2",
      "X-3",
      "X-4",
    ];
    const activeEvalStat = submissionStats[activeEval.id] || {
      count: 0,
      avg: 0,
    };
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
                className="h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                <ArrowLeft size={14} /> Daftar Ujian
              </button>

              <button
                type="button"
                onClick={() => setIsBulkModalOpen(true)}
                className="h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <ClipboardPaste size={14} /> Tempel Banyak Soal
              </button>

              <button
                type="button"
                onClick={handleExportEvaluasiCSV}
                className="h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer badge-tint-role edufit-tactile"
              >
                <Download size={14} /> Unduh Analisis
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium mb-2 opacity-75">
              <span className="font-semibold text-role-accent">Bank Soal</span>
              <span className="opacity-40">/</span>
              <span className="inline-flex items-center gap-1.5 edufit-tabular">
                <Database size={13} className="text-role-accent shrink-0" />
                <span>
                  Kelas {activeEval.grade_level} ·{" "}
                  {isActivePost ? "Post-Test" : "Pre-Test"}
                </span>
              </span>
            </div>

            <h1 className="text-2xl min-[375px]:text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] break-words">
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
                <span>Analisis Hasil &amp; TP</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
            <div className="min-w-0">
              <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
                {isLoadingQuestions ? "—" : questions.length}
              </div>
              <div className="text-xs font-medium opacity-60 mt-2">
                Butir Soal
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
                {uniqueTpCodesInBank.length}
              </div>
              <div className="text-xs font-medium opacity-65 mt-2">
                Tujuan (TP)
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
                {activeEvalStat.avg}%
              </div>
              <div className="text-xs font-medium opacity-60 mt-2">
                Rata ({activeEvalStat.count})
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
                    : "Belum ada jawaban masuk",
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
                  sub: "Sudah dikuasai siswa",
                  tint: "badge-tint-emerald",
                },
              ].map((card, idx) => (
                <motion.div
                  key={card.label}
                  {...staggerReveal(idx + 1)}
                  className="rounded-[22px] p-4 sm:p-5 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-2"
                >
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-[10.5px] font-semibold ${card.tint}`}
                  >
                    {card.label}
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold edufit-tabular tracking-tight">
                    {card.val}
                  </div>
                  <p className="text-[11px] opacity-65 truncate">{card.sub}</p>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-3.5">
                <div>
                  <span className="text-xs font-semibold text-role-accent block">
                    Pemetaan Kompetensi
                  </span>
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight">
                    Penguasaan per Kode TP
                  </h3>
                  <p className="text-xs opacity-65 mt-0.5">
                    Diurutkan dari persentase benar terendah agar mudah melihat
                    materi yang perlu diperkuat.
                  </p>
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
                              className={`px-2 py-0.5 rounded-lg text-[10.5px] edufit-tabular font-semibold ${diff.badgeClass}`}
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

              <div className="lg:col-span-7 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] space-y-3.5">
                <div>
                  <span className="text-xs font-semibold text-role-accent block">
                    Inspeksi Butir Soal
                  </span>
                  <h3 className="text-lg sm:text-xl font-semibold tracking-tight">
                    Urutan Soal Tersulit ke Termudah
                  </h3>
                  <p className="text-xs opacity-65 mt-0.5">
                    Periksa sebaran pilihan A–D untuk memastikan kunci jawaban
                    dan pengecoh sudah tepat.
                  </p>
                </div>

                {itemAnalytics.hardestQuestions.length === 0 ? (
                  <div className="py-12 text-center text-xs sm:text-sm opacity-60">
                    Belum ada riwayat jawaban siswa pada paket ujian ini.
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
                              <span className="px-2 py-0.5 rounded-lg text-[11px] edufit-tabular font-semibold bg-[var(--role-nav-active-bg)] text-white">
                                #{item.number}
                              </span>
                              <span className="text-xs font-semibold edufit-tabular text-role-accent">
                                TP {item.learning_objective_code || "UMUM"}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${diff.badgeClass}`}
                              >
                                {diff.label} · {item.stat.accuracyPct}% Benar
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(item)}
                              className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer bg-[var(--ref-card-bg)] border border-[var(--ref-border)] edufit-tactile"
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
                                      : "bg-[var(--ref-card-bg)] opacity-80"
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
          <>
            <div className="rounded-[22px] p-4 sm:p-5 mb-5 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3 relative z-10">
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
                <div className="relative flex-1 sm:w-64">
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
                  onClick={openAddQuestionModal}
                  className="h-10 px-5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary shrink-0 edufit-tactile"
                >
                  <Plus size={15} strokeWidth={2.5} /> Tambah Soal
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 relative z-10">
              {isLoadingQuestions ? (
                [1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-60 rounded-[22px] animate-pulse edufit-surface-subtle"
                  />
                ))
              ) : filteredQuestions.length === 0 ? (
                <div className="col-span-full p-10 text-center rounded-[22px] border border-dashed border-hairline opacity-65">
                  <Database className="w-9 h-9 mx-auto mb-2.5 opacity-50" />
                  <p className="text-sm sm:text-base">
                    Belum ada butir soal pada pilihan pencarian ini.
                  </p>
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

                  return (
                    <motion.div
                      key={q.id}
                      {...staggerReveal(index % 6)}
                      className="rounded-[22px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4 min-w-0"
                    >
                      <div className="min-w-0">
                        <div className="flex justify-between items-start gap-2 mb-3.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-xl text-xs font-semibold edufit-tabular flex items-center justify-center shrink-0 bg-[var(--role-nav-active-bg)] text-white">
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

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditQuestionModal(q)}
                              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer edufit-surface-subtle edufit-tactile"
                              title="Ubah Soal"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ kind: "question", item: q })
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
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
                          className={`px-2.5 py-1 rounded-lg edufit-tabular font-semibold ${diff.badgeClass}`}
                        >
                          {qStat && qStat.attempts > 0
                            ? `${qStat.accuracyPct}% Benar (${qStat.attempts} siswa)`
                            : "Belum dijawab siswa"}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg badge-tint-role edufit-tabular font-semibold flex items-center gap-1">
                          <CheckCircle2 size={12} /> Kunci: {normalizedCorrect}
                        </span>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </>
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
                initial={{ y: 36, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 28, opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
                className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 relative z-10 edufit-sheet-modal"
              >
                <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

                <button
                  type="button"
                  onClick={() => setIsQuestionModalOpen(false)}
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={17} />
                </button>

                <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                  Kelas {activeEval.grade_level} · {activeEval.title}
                </span>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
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
                    className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                  >
                    {isSubmittingQuestion
                      ? "Menyimpan..."
                      : "Simpan Butir Soal"}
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
                initial={{ y: 36, opacity: 0, scale: 0.98 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 28, opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
                className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto no-scrollbar p-5 sm:p-7 md:p-8 relative z-10 edufit-sheet-modal space-y-4"
              >
                <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />

                <button
                  type="button"
                  disabled={isSavingBulk}
                  onClick={() => setIsBulkModalOpen(false)}
                  className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={17} />
                </button>

                <div>
                  <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                    Impor Cepat dari Excel / Spreadsheet
                  </span>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight pr-8">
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
                  <span className="px-2.5 py-1 rounded-lg edufit-tabular font-semibold badge-tint-role">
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

        {/* MODAL KONFIRMASI HAPUS BUTIR SOAL */}
        <AnimatePresence>
          {deleteTarget && deleteTarget.kind === "question" && (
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
                  <h3 className="text-xl font-semibold tracking-tight">
                    Hapus Butir Soal?
                  </h3>
                  <p className="text-xs sm:text-sm opacity-70 leading-relaxed line-clamp-3">
                    &quot;{deleteTarget.item.question_text}&quot; akan dihapus
                    dan nilai siswa pada paket ini dihitung ulang secara
                    otomatis.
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

  // ==========================================================================
  // VIEW 2: DAFTAR PAKET UJIAN UTAMA (EXAM LEDGER CARD)
  // ==========================================================================
  const kognitifGain = avgPosttestScoped - avgPretestScoped;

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
              Ujian Pemahaman Siswa
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 size={13.5} className="text-role-accent shrink-0" />
              <span>
                {selectedGrade === "all"
                  ? "Paket Pre-Test & Post-Test Kelas 10, 11 & 12"
                  : `Fokus Ujian Kelas ${selectedGrade}`}
              </span>
            </span>
            <span className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => fetchEvaluations(true)}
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
            Ujian &amp; <span className="font-semibold">Bank Soal</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : filteredEvaluations.length}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Paket Ujian
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : totalQuestionsFiltered}
            </div>
            <div className="text-xs font-medium opacity-65 mt-2">
              Butir Soal
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : totalSubmissionsFiltered}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Dikerjakan
            </div>
          </div>
        </div>
      </motion.div>

      {/* ZONA 2: FILTER BAR TERPADU + ANALITIK PRE->POST (ASIMETRIS 8:4) */}
      <div
        className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-7 relative z-20 items-stretch"
        ref={typeDropdownRef}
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

              <div className="grid grid-cols-4 gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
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
                    className={`py-1.5 px-3 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      selectedGrade === g.val
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-xs min-w-0">
                <button
                  type="button"
                  onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                  className="w-full h-9 px-3.5 rounded-full text-xs font-semibold flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                >
                  <span className="truncate">
                    {selectedType === "all"
                      ? "Semua Jenis Ujian"
                      : selectedType === "pretest"
                      ? "Pre-Test (Ujian Awal)"
                      : "Post-Test (Ujian Akhir)"}
                  </span>
                  <ChevronDown
                    size={15}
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
                        <div
                          key={opt.k}
                          onClick={() => {
                            setSelectedType(opt.k);
                            setIsTypeDropdownOpen(false);
                          }}
                          className={`px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                            selectedType === opt.k
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          {opt.l}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openCreateEvalModal}
                className="h-9 px-4 rounded-full text-xs font-semibold btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Plus size={14} strokeWidth={2.5} /> Buat Paket Ujian
              </button>
              <button
                type="button"
                onClick={handleExportEvaluasiCSV}
                className="h-9 px-3.5 rounded-full text-xs font-semibold edufit-surface-subtle inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Download size={13.5} /> CSV
              </button>
            </div>
          </div>

          {/* Perbandingan Visual Pre-Test vs Post-Test */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 edufit-tabular">
            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
              <span className="text-[11px] opacity-65 block">
                Rata-Rata Pre-Test
              </span>
              <div className="text-2xl font-semibold mt-1">
                {avgPretestScoped}%
              </div>
              <span className="text-[11px] opacity-60">
                {filteredPretestCount} paket ujian awal
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
              <span className="text-[11px] opacity-65 block">
                Rata-Rata Post-Test
              </span>
              <div className="text-2xl font-semibold text-role-accent mt-1">
                {avgPosttestScoped}%
              </div>
              <span className="text-[11px] opacity-60">
                {filteredPosttestCount} paket ujian akhir
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)]">
              <span className="text-[11px] opacity-65 block">
                Tren Kenaikan (Gain)
              </span>
              <div
                className={`text-2xl font-semibold mt-1 inline-flex items-center gap-1.5 ${
                  kognitifGain > 0
                    ? "text-emerald-accent"
                    : kognitifGain < 0
                    ? "text-rose-500"
                    : ""
                }`}
              >
                <TrendingUp size={18} />
                <span>
                  {kognitifGain > 0 ? `+${kognitifGain}` : kognitifGain} pt
                </span>
              </div>
              <span className="text-[11px] opacity-60 block">
                Selisih Post-Test − Pre-Test
              </span>
            </div>
          </div>
        </motion.section>

        {/* Kanan (4 Kolom): Kesiapan Bank Soal */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-role-accent mb-1">
              <BrainCircuit size={14} />
              <span>Kesiapan Bank Soal</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              Rasio Kelengkapan Butir
            </h2>
            <p className="text-xs opacity-65 mt-0.5 leading-relaxed">
              Target ideal 25 butir soal per paket ujian agar pemetaan tiap Kode
              TP akurat.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 edufit-tabular">
              <span className="text-3xl font-semibold text-role-accent">
                {bankReadinessPct}%
              </span>
              <span className="text-xs font-semibold opacity-70">
                {totalQuestionsFiltered} / {filteredEvaluations.length * 25}{" "}
                Soal
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full chart-fill-role rounded-full transition-all duration-500"
                style={{ width: `${bankReadinessPct}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs opacity-75 edufit-tabular">
            <span className="inline-flex items-center gap-1.5">
              <Activity size={13} className="text-role-accent" />
              Pre: {filteredPretestCount} · Post: {filteredPosttestCount}
            </span>
            <span>{totalSubmissionsFiltered} Sesi</span>
          </div>
        </motion.section>
      </div>

      {/* ZONA 3: DAFTAR PAKET UJIAN — ANATOMI KARTU #5: EXAM LEDGER CARD */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-3 relative z-10">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-role-accent mb-0.5">
            Lembar Paket Ujian
          </div>
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
            Paket Ujian ({filteredEvaluations.length})
          </h3>
          <p className="text-xs opacity-65 mt-0.5">
            Ketuk paket untuk mengelola butir soal, impor massal Excel, atau
            melihat analisis per TP.
          </p>
        </div>

        {(selectedGrade !== "all" || selectedType !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSelectedGrade("all");
              setSelectedType("all");
            }}
            className="h-9 px-4 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shrink-0 edufit-tactile"
          >
            Tampilkan Semua Paket
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 relative z-10">
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[235px] rounded-[20px] animate-pulse edufit-surface-subtle"
            />
          ))
        ) : filteredEvaluations.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 p-10 text-center rounded-[22px] border border-dashed border-hairline opacity-65 text-sm">
            Tidak ada paket ujian pada pilihan filter ini.
          </div>
        ) : (
          filteredEvaluations.map((ev, index) => {
            const isPosttest =
              classifyEvaluationType(ev.type, ev.title) === "posttest";
            const qCount = Number(ev.question_bank?.[0]?.count) || 0;
            const readinessRatio = Math.min(
              100,
              Math.round((qCount / 25) * 100)
            );
            const subStat = submissionStats[ev.id] || { count: 0, avg: 0 };

            return (
              <motion.article
                key={ev.id}
                {...staggerReveal(index % 6)}
                onClick={() => handleOpenBank(ev)}
                className="edufit-exam-ledger group cursor-pointer justify-between min-h-[225px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold edufit-tabular ${
                        isPosttest ? "badge-tint-role" : "badge-tint-sky"
                      }`}
                    >
                      Kelas {ev.grade_level} ·{" "}
                      {isPosttest ? "Post-Test" : "Pre-Test"}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditEvalModal(ev, e)}
                        className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--ref-card-subtle)] hover:opacity-80 transition-opacity cursor-pointer"
                        title="Ubah Paket Ujian"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget({ kind: "eval", item: ev });
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center badge-tint-rose hover:opacity-80 transition-opacity cursor-pointer"
                        title="Hapus Paket Ujian"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <h4 className="text-lg font-semibold tracking-tight leading-snug mb-1.5 line-clamp-2">
                    {ev.title}
                  </h4>

                  {/* Bar Kesiapan Jumlah Soal */}
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] edufit-tabular">
                      <span className="opacity-65">Kesiapan Soal</span>
                      <span className="font-semibold">
                        {qCount} / 25 Soal
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--ref-card-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          qCount >= 20
                            ? "chart-fill-emerald"
                            : isPosttest
                            ? "chart-fill-role"
                            : "chart-fill-sky"
                        }`}
                        style={{ width: `${readinessRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Exam Ledger */}
                <div className="grid grid-cols-3 gap-2 pt-3.5 border-t border-hairline items-end edufit-tabular">
                  <div>
                    <span className="text-[10.5px] opacity-60 block">
                      Peserta
                    </span>
                    <span className="text-base font-semibold">
                      {subStat.count}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] opacity-60 block">
                      Rata Nilai
                    </span>
                    <span className="text-base font-semibold text-role-accent">
                      {subStat.avg}%
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-role-accent group-hover:translate-x-0.5 transition-transform">
                      Kelola <ArrowUpRight size={13.5} />
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>

      {/* MODAL BUAT / UBAH PAKET UJIAN */}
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
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-lg p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsEvalModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Pengaturan Ujian Pemahaman
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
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
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingEval}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  {isSubmittingEval ? "Menyimpan..." : "Simpan Paket Ujian"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL KONFIRMASI HAPUS PAKET UJIAN */}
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
                  Kelas {deleteTarget.item.grade_level}
                </span>
                <h3 className="text-xl font-semibold tracking-tight">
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