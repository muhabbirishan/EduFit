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
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Database,
  Download,
  Edit3,
  FileText,
  LayoutTemplate,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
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

interface ObjectiveItem {
  code: string;
  text: string;
}

interface MappingItem {
  code: string;
  desc: string;
}

interface MasterInstrumentRow {
  id: string;
  grade_level: number;
  fase: string;
  focus_unit?: string | null;
  base_rationale?: string | null;
  instrument_description?: string | null;
  objectives?: ObjectiveItem[] | string | null;
  mappings?: MappingItem[] | string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface EvaluationWithQuestionsRow {
  id: string;
  grade_level: number;
  type?: string | null;
  question_bank?: Array<{
    id: string;
    learning_objective_code?: string | null;
  }> | null;
}

interface GradeQuestionItem {
  id: string;
  learning_objective_code?: string | null;
  eval_type: string;
}

type DeleteTarget =
  | { kind: "document"; item: MasterInstrumentRow }
  | { kind: "objective"; index: number; item: ObjectiveItem }
  | { kind: "mapping"; index: number; item: MappingItem }
  | null;

interface QuickItemModalState {
  kind: "objective" | "mapping";
  index: number | null;
  code: string;
  text: string;
}

function getRomanGrade(grade: number): string {
  if (grade === 11) return "XI";
  if (grade === 12) return "XII";
  return "X";
}

function parseJsonArray<T>(raw: unknown): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseBulkPairLines(
  rawText: string,
  prefix: string,
  startIndex: number
): Array<{ code: string; value: string }> {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: Array<{ code: string; value: string }> = [];

  lines.forEach((line, idx) => {
    const low = line.toLowerCase();
    if (low.startsWith("kode\t") || low.startsWith("kode |")) return;

    const delimiter = line.includes("\t")
      ? "\t"
      : line.includes("|")
      ? "|"
      : null;

    if (delimiter) {
      const parts = line
        .split(delimiter)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        out.push({
          code: parts[0].toUpperCase(),
          value: parts.slice(1).join(" "),
        });
        return;
      }
    }

    const colonMatch = line.match(/^([A-Za-z0-9.\-_]{2,14})\s*[:\-–]\s*(.+)$/);
    if (colonMatch) {
      out.push({
        code: colonMatch[1].trim().toUpperCase(),
        value: colonMatch[2].trim(),
      });
      return;
    }

    const cleaned = line.replace(/^(\d+[\.\)]\s*|[•\-*]\s*)/, "").trim();
    if (cleaned) {
      out.push({
        code: `${prefix}${startIndex + idx + 1}`,
        value: cleaned,
      });
    }
  });

  return out;
}

export default function InstrumenPage() {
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

  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [allInstruments, setAllInstruments] = useState<MasterInstrumentRow[]>(
    []
  );
  const [gradeQuestions, setGradeQuestions] = useState<GradeQuestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [viewMode, setViewMode] = useState<"view" | "form">("view");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedTpCode, setSelectedTpCode] = useState<string | null>(null);
  const [gaugeMode, setGaugeMode] = useState<"completeness" | "tp" | "bank">(
    "completeness"
  );
  const [bottomGridTab, setBottomGridTab] = useState<"objectives" | "mappings">(
    "objectives"
  );
  const [itemSearch, setItemSearch] = useState<string>("");
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const quickMenuRef = useRef<HTMLDivElement>(null);

  // Form penuh dokumen kisi-kisi
  const [formData, setFormData] = useState({
    id: "",
    fase: "E",
    focus_unit: "",
    base_rationale: "",
    instrument_description: "",
  });
  const [objectives, setObjectives] = useState<ObjectiveItem[]>([]);
  const [mappings, setMappings] = useState<MappingItem[]>([]);

  // Modal Quick CRUD (Tambah/Ubah 1 TP atau 1 Indikator langsung dari view mode)
  const [quickItemModal, setQuickItemModal] =
    useState<QuickItemModalState | null>(null);
  const [isSavingQuickItem, setIsSavingQuickItem] = useState(false);

  // Modal Tempel Massal TP / Indikator
  const [bulkModal, setBulkModal] = useState<{
    kind: "objective" | "mapping";
    rawText: string;
  } | null>(null);
  const [isSavingBulk, setIsSavingBulk] = useState(false);

  // Modal Duplikat Kisi-Kisi dari Jenjang Lain
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [isCopyingGrade, setIsCopyingGrade] = useState(false);

  // Modal Konfirmasi Hapus Universal
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        quickMenuRef.current &&
        !quickMenuRef.current.contains(e.target as Node)
      ) {
        setIsQuickMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsQuickMenuOpen(false);
        if (!isSavingQuickItem) setQuickItemModal(null);
        if (!isSavingBulk) setBulkModal(null);
        if (!isCopyingGrade) setIsCopyModalOpen(false);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSavingQuickItem, isSavingBulk, isCopyingGrade, isDeleting]);

  const fetchInstrumentData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [instRes, evalRes] = await Promise.all([
          supabase
            .from("master_instruments")
            .select("*")
            .order("grade_level", { ascending: true }),
          supabase
            .from("master_evaluations")
            .select(
              "id, grade_level, type, question_bank(id, learning_objective_code)"
            )
            .eq("grade_level", activeGrade),
        ]);

        if (instRes.error) throw instRes.error;
        setAllInstruments((instRes.data as MasterInstrumentRow[]) || []);

        const qList: GradeQuestionItem[] = [];
        ((evalRes.data as EvaluationWithQuestionsRow[]) || []).forEach((ev) => {
          if (Array.isArray(ev.question_bank)) {
            ev.question_bank.forEach((q) => {
              qList.push({
                id: q.id,
                learning_objective_code: q.learning_objective_code,
                eval_type: String(ev.type || "").toLowerCase(),
              });
            });
          }
        });
        setGradeQuestions(qList);

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Kisi-Kisi Diperbarui",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu tekan Muat Ulang.";
        setFetchError(msg);
        triggerDynamicIsland("Gagal Memuat Kisi-Kisi", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [activeGrade, triggerDynamicIsland]
  );

  useEffect(() => {
    setSelectedTpCode(null);
    setItemSearch("");
    if (viewMode === "view") fetchInstrumentData(false);
  }, [activeGrade, viewMode, fetchInstrumentData]);

  const instrument = useMemo(() => {
    return (
      allInstruments.find(
        (inst) => Number(inst.grade_level) === Number(activeGrade)
      ) || null
    );
  }, [allInstruments, activeGrade]);

  const otherAvailableInstruments = useMemo(() => {
    return allInstruments.filter(
      (inst) => Number(inst.grade_level) !== Number(activeGrade)
    );
  }, [allInstruments, activeGrade]);

  const parsedObjectives = useMemo<ObjectiveItem[]>(() => {
    return parseJsonArray<ObjectiveItem>(instrument?.objectives).map((o) => ({
      code: String(o?.code || "").trim(),
      text: String(o?.text || "").trim(),
    }));
  }, [instrument]);

  const parsedMappings = useMemo<MappingItem[]>(() => {
    return parseJsonArray<MappingItem>(instrument?.mappings).map((m) => ({
      code: String(m?.code || "").trim(),
      desc: String(m?.desc || "").trim(),
    }));
  }, [instrument]);

  const filteredObjectives = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return parsedObjectives
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.text.toLowerCase().includes(q)
        );
      });
  }, [parsedObjectives, itemSearch]);

  const filteredMappings = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return parsedMappings
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q)
        );
      });
  }, [parsedMappings, itemSearch]);

  const questionStatsByTpCode = useMemo(() => {
    const map: Record<string, { total: number; pre: number; post: number }> =
      {};
    gradeQuestions.forEach((q) => {
      const code = String(q.learning_objective_code || "")
        .trim()
        .toUpperCase();
      if (!code) return;
      if (!map[code]) map[code] = { total: 0, pre: 0, post: 0 };
      map[code].total += 1;
      if (q.eval_type.includes("post")) map[code].post += 1;
      else map[code].pre += 1;
    });
    return map;
  }, [gradeQuestions]);

  const documentCompletenessPct = useMemo(() => {
    if (!instrument) return 0;
    let score = 0;
    if (String(instrument.focus_unit || "").trim()) score += 25;
    if (String(instrument.base_rationale || "").trim()) score += 25;
    if (String(instrument.instrument_description || "").trim()) score += 25;
    if (parsedObjectives.length > 0 && parsedMappings.length > 0) score += 25;
    else if (parsedObjectives.length > 0 || parsedMappings.length > 0) {
      score += 15;
    }
    return score;
  }, [instrument, parsedObjectives.length, parsedMappings.length]);

  // Helper simpan perubahan array TP/Indikator langsung ke Supabase
  const persistListsUpdate = useCallback(
    async (
      nextObjectives: ObjectiveItem[],
      nextMappings: MappingItem[],
      successTitle: string,
      successMsg: string
    ) => {
      const nowIso = new Date().toISOString();
      if (instrument?.id) {
        const { error } = await supabase
          .from("master_instruments")
          .update({
            objectives: nextObjectives,
            mappings: nextMappings,
            updated_at: nowIso,
          })
          .eq("id", instrument.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("master_instruments").upsert(
          [
            {
              grade_level: activeGrade,
              fase: activeGrade === 10 ? "E" : "F",
              focus_unit: `Kebugaran Jasmani Kelas ${activeGrade}`,
              base_rationale: "",
              instrument_description: "",
              objectives: nextObjectives,
              mappings: nextMappings,
              updated_at: nowIso,
            },
          ],
          { onConflict: "grade_level" }
        );
        if (error) throw error;
      }

      triggerDynamicIsland(successTitle, successMsg, "success");
      await fetchInstrumentData(false);
    },
    [instrument, activeGrade, triggerDynamicIsland, fetchInstrumentData]
  );

  const openForm = () => {
    const roman = getRomanGrade(activeGrade);
    if (instrument) {
      setFormData({
        id: instrument.id,
        fase: instrument.fase || (activeGrade === 10 ? "E" : "F"),
        focus_unit: instrument.focus_unit || "",
        base_rationale: instrument.base_rationale || "",
        instrument_description: instrument.instrument_description || "",
      });
      setObjectives(
        parsedObjectives.length > 0
          ? parsedObjectives.map((o) => ({ code: o.code, text: o.text }))
          : [{ code: `${roman}-1`, text: "" }]
      );
      setMappings(
        parsedMappings.length > 0
          ? parsedMappings.map((m) => ({ code: m.code, desc: m.desc }))
          : [{ code: `IND-${activeGrade}.1`, desc: "" }]
      );
    } else {
      setFormData({
        id: "",
        fase: activeGrade === 10 ? "E" : "F",
        focus_unit: "",
        base_rationale: "",
        instrument_description: "",
      });
      setObjectives([{ code: `${roman}-1`, text: "" }]);
      setMappings([{ code: `IND-${activeGrade}.1`, desc: "" }]);
    }
    setViewMode("form");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const cleanObjectives = objectives
      .map((o) => ({
        code: o.code.trim().toUpperCase(),
        text: o.text.trim(),
      }))
      .filter((o) => o.code || o.text);

    const cleanMappings = mappings
      .map((m) => ({
        code: m.code.trim().toUpperCase(),
        desc: m.desc.trim(),
      }))
      .filter((m) => m.code || m.desc);

    const payload = {
      grade_level: activeGrade,
      fase: formData.fase.trim() || (activeGrade === 10 ? "E" : "F"),
      focus_unit: formData.focus_unit.trim(),
      base_rationale: formData.base_rationale.trim(),
      instrument_description: formData.instrument_description.trim(),
      objectives: cleanObjectives,
      mappings: cleanMappings,
      updated_at: new Date().toISOString(),
    };

    try {
      if (formData.id) {
        const { data, error } = await supabase
          .from("master_instruments")
          .update(payload)
          .eq("id", formData.id)
          .select();
        if (error) throw error;
        if (!data || data.length === 0) {
          const upsertRes = await supabase
            .from("master_instruments")
            .upsert([{ id: formData.id, ...payload }], {
              onConflict: "grade_level",
            })
            .select();
          if (upsertRes.error) throw upsertRes.error;
        }
      } else {
        const { error } = await supabase
          .from("master_instruments")
          .upsert([payload], { onConflict: "grade_level" });
        if (error) throw error;
      }

      triggerDynamicIsland(
        "Kisi-Kisi Tersimpan",
        `Kelas ${activeGrade} (Fase ${payload.fase}) · ${cleanObjectives.length} Tujuan & ${cleanMappings.length} Indikator berhasil disimpan.`,
        "success"
      );
      setViewMode("view");
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Kisi-Kisi", msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick CRUD: Tambah / Ubah 1 TP atau Indikator
  const openQuickAddModal = (kind: "objective" | "mapping") => {
    const roman = getRomanGrade(activeGrade);
    const defaultCode =
      kind === "objective"
        ? `${roman}-${parsedObjectives.length + 1}`
        : `IND-${activeGrade}.${parsedMappings.length + 1}`;
    setQuickItemModal({
      kind,
      index: null,
      code: defaultCode,
      text: "",
    });
  };

  const openQuickEditModal = (
    kind: "objective" | "mapping",
    index: number,
    code: string,
    text: string
  ) => {
    setQuickItemModal({ kind, index, code, text });
  };

  const handleSaveQuickItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickItemModal || isSavingQuickItem) return;

    const cleanCode = quickItemModal.code.trim().toUpperCase();
    const cleanText = quickItemModal.text.trim();
    if (!cleanCode || !cleanText) {
      triggerDynamicIsland(
        "Isian Belum Lengkap",
        "Kode dan uraian wajib diisi.",
        "error"
      );
      return;
    }

    setIsSavingQuickItem(true);
    try {
      if (quickItemModal.kind === "objective") {
        const nextObj = [...parsedObjectives];
        if (quickItemModal.index !== null) {
          nextObj[quickItemModal.index] = { code: cleanCode, text: cleanText };
        } else {
          nextObj.push({ code: cleanCode, text: cleanText });
        }
        await persistListsUpdate(
          nextObj,
          parsedMappings,
          quickItemModal.index !== null ? "TP Diperbarui" : "TP Ditambahkan",
          `Kode TP ${cleanCode} berhasil disimpan ke Kelas ${activeGrade}.`
        );
      } else {
        const nextMap = [...parsedMappings];
        if (quickItemModal.index !== null) {
          nextMap[quickItemModal.index] = { code: cleanCode, desc: cleanText };
        } else {
          nextMap.push({ code: cleanCode, desc: cleanText });
        }
        await persistListsUpdate(
          parsedObjectives,
          nextMap,
          quickItemModal.index !== null
            ? "Indikator Diperbarui"
            : "Indikator Ditambahkan",
          `Indikator ${cleanCode} berhasil disimpan ke Kelas ${activeGrade}.`
        );
      }
      setQuickItemModal(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Butir", msg, "error");
    } finally {
      setIsSavingQuickItem(false);
    }
  };

  // Reorder Naik/Turun untuk TP & Indikator
  const handleMoveItem = async (
    kind: "objective" | "mapping",
    index: number,
    direction: "up" | "down"
  ) => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    try {
      if (kind === "objective") {
        if (targetIdx < 0 || targetIdx >= parsedObjectives.length) return;
        const nextObj = [...parsedObjectives];
        [nextObj[index], nextObj[targetIdx]] = [
          nextObj[targetIdx],
          nextObj[index],
        ];
        await persistListsUpdate(
          nextObj,
          parsedMappings,
          "Urutan TP Diperbarui",
          `Posisi TP ${nextObj[targetIdx].code} berhasil digeser.`
        );
      } else {
        if (targetIdx < 0 || targetIdx >= parsedMappings.length) return;
        const nextMap = [...parsedMappings];
        [nextMap[index], nextMap[targetIdx]] = [
          nextMap[targetIdx],
          nextMap[index],
        ];
        await persistListsUpdate(
          parsedObjectives,
          nextMap,
          "Urutan Indikator Diperbarui",
          `Posisi Indikator ${nextMap[targetIdx].code} berhasil digeser.`
        );
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengubah urutan.";
      triggerDynamicIsland("Gagal Memindahkan Urutan", msg, "error");
    }
  };

  // Bulk Import TP / Indikator
  const bulkPreviewItems = useMemo(() => {
    if (!bulkModal) return [];
    const roman = getRomanGrade(activeGrade);
    const prefix =
      bulkModal.kind === "objective" ? `${roman}-` : `IND-${activeGrade}.`;
    const startIdx =
      bulkModal.kind === "objective"
        ? parsedObjectives.length
        : parsedMappings.length;
    return parseBulkPairLines(bulkModal.rawText, prefix, startIdx);
  }, [bulkModal, activeGrade, parsedObjectives.length, parsedMappings.length]);

  const handleSaveBulkItems = async () => {
    if (!bulkModal || bulkPreviewItems.length === 0 || isSavingBulk) return;
    setIsSavingBulk(true);
    try {
      if (bulkModal.kind === "objective") {
        const added: ObjectiveItem[] = bulkPreviewItems.map((p) => ({
          code: p.code,
          text: p.value,
        }));
        await persistListsUpdate(
          [...parsedObjectives, ...added],
          parsedMappings,
          "TP Massal Ditambahkan",
          `${added.length} Tujuan Pembelajaran masuk ke Kelas ${activeGrade}.`
        );
      } else {
        const added: MappingItem[] = bulkPreviewItems.map((p) => ({
          code: p.code,
          desc: p.value,
        }));
        await persistListsUpdate(
          parsedObjectives,
          [...parsedMappings, ...added],
          "Indikator Massal Ditambahkan",
          `${added.length} Indikator Penilaian masuk ke Kelas ${activeGrade}.`
        );
      }
      setBulkModal(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengimpor data massal.";
      triggerDynamicIsland("Gagal Mengimpor Data", msg, "error");
    } finally {
      setIsSavingBulk(false);
    }
  };

  // Duplikat Kisi-Kisi dari Jenjang Lain
  const handleCopyFromGrade = async (source: MasterInstrumentRow) => {
    if (isCopyingGrade) return;
    setIsCopyingGrade(true);
    try {
      const targetRoman = getRomanGrade(activeGrade);
      const srcObjectives = parseJsonArray<ObjectiveItem>(source.objectives);
      const srcMappings = parseJsonArray<MappingItem>(source.mappings);

      const remappedObjectives: ObjectiveItem[] = srcObjectives.map((o, i) => ({
        code: `${targetRoman}-${i + 1}`,
        text: String(o.text || "").trim(),
      }));
      const remappedMappings: MappingItem[] = srcMappings.map((m, i) => ({
        code: `IND-${activeGrade}.${i + 1}`,
        desc: String(m.desc || "").trim(),
      }));

      const payload = {
        grade_level: activeGrade,
        fase: activeGrade === 10 ? "E" : "F",
        focus_unit: String(source.focus_unit || "").trim(),
        base_rationale: String(source.base_rationale || "").trim(),
        instrument_description: String(
          source.instrument_description || ""
        ).trim(),
        objectives: remappedObjectives,
        mappings: remappedMappings,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("master_instruments")
        .upsert([payload], { onConflict: "grade_level" });
      if (error) throw error;

      setIsCopyModalOpen(false);
      triggerDynamicIsland(
        "Struktur Kisi-Kisi Disalin",
        `Menyalin dari Kelas ${source.grade_level} ke Kelas ${activeGrade} dengan kode TP ${targetRoman}-1..${remappedObjectives.length}.`,
        "success"
      );
      await fetchInstrumentData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyalin kisi-kisi.";
      triggerDynamicIsland("Gagal Menyalin Kisi-Kisi", msg, "error");
    } finally {
      setIsCopyingGrade(false);
    }
  };

  // Konfirmasi Hapus Universal (Dokumen Jenjang / 1 TP / 1 Indikator)
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "document") {
        const { error } = await supabase
          .from("master_instruments")
          .delete()
          .eq("id", deleteTarget.item.id);
        if (error) throw error;
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Dokumen Kisi-Kisi Dihapus",
          `Kisi-kisi Kelas ${deleteTarget.item.grade_level} telah dikosongkan.`,
          "info"
        );
        await fetchInstrumentData(false);
      } else if (deleteTarget.kind === "objective") {
        const nextObj = parsedObjectives.filter(
          (_, idx) => idx !== deleteTarget.index
        );
        await persistListsUpdate(
          nextObj,
          parsedMappings,
          "Tujuan Pembelajaran Dihapus",
          `Kode TP ${deleteTarget.item.code} dihapus dari Kelas ${activeGrade}.`
        );
        if (selectedTpCode === deleteTarget.item.code.toUpperCase()) {
          setSelectedTpCode(null);
        }
        setDeleteTarget(null);
      } else if (deleteTarget.kind === "mapping") {
        const nextMap = parsedMappings.filter(
          (_, idx) => idx !== deleteTarget.index
        );
        await persistListsUpdate(
          parsedObjectives,
          nextMap,
          "Indikator Penilaian Dihapus",
          `Indikator ${deleteTarget.item.code} dihapus dari Kelas ${activeGrade}.`
        );
        setDeleteTarget(null);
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

  const handleExportDocumentTxt = () => {
    if (!instrument) {
      triggerDynamicIsland(
        "Dokumen Belum Tersedia",
        `Belum ada kisi-kisi pembelajaran untuk Kelas ${activeGrade}.`,
        "error"
      );
      return;
    }
    const lines = [
      `CAPAIAN & KISI-KISI PEMBELAJARAN PJOK KELAS ${activeGrade} (FASE ${instrument.fase})`,
      `====================================================================`,
      `Fokus Unit: ${instrument.focus_unit || "-"}`,
      ``,
      `1. LANDASAN RASIONAL PEMBELAJARAN:`,
      `${instrument.base_rationale || "-"}`,
      ``,
      `2. DESKRIPSI KISI-KISI PENILAIAN:`,
      `${instrument.instrument_description || "-"}`,
      ``,
      `3. DAFTAR TUJUAN PEMBELAJARAN (TP):`,
      ...parsedObjectives.map(
        (o, idx) => `   ${idx + 1}. [${o.code}] ${o.text}`
      ),
      ``,
      `4. PEMETAAN INDIKATOR PENILAIAN:`,
      ...parsedMappings.map(
        (m, idx) => `   ${idx + 1}. [${m.code}] ${m.desc}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Kisi_Kisi_Kurikulum_Kelas_${activeGrade}_Fase_${instrument.fase}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerDynamicIsland(
      "Dokumen TXT Diunduh",
      `Kisi-kisi Kelas ${activeGrade} (Fase ${instrument.fase}) siap dicetak.`,
      "success"
    );
  };

  const handleExportCsv = () => {
    if (!instrument) {
      triggerDynamicIsland(
        "Dokumen Belum Tersedia",
        `Belum ada kisi-kisi untuk Kelas ${activeGrade}.`,
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Kisi_Kisi_Kelas_${activeGrade}_Fase_${instrument.fase}.csv`,
      [
        ["Jenis", "Kode", "Uraian", "Soal Pre-Test", "Soal Post-Test", "Total Soal"],
        ...parsedObjectives.map((o) => {
          const st = questionStatsByTpCode[o.code.toUpperCase()] || {
            pre: 0,
            post: 0,
            total: 0,
          };
          return ["Tujuan Pembelajaran (TP)", o.code, o.text, st.pre, st.post, st.total];
        }),
        ...parsedMappings.map((m) => [
          "Indikator Penilaian",
          m.code,
          m.desc,
          "-",
          "-",
          "-",
        ]),
      ]
    );
    triggerDynamicIsland(
      "Kisi-Kisi CSV Diunduh",
      `Tabel TP & Indikator Kelas ${activeGrade} siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const romanActive = getRomanGrade(activeGrade);

  // ==========================================================================
  // MODE FORM: SUNTING DOKUMEN PENUH KISI-KISI & TUJUAN PEMBELAJARAN
  // ==========================================================================
  if (viewMode === "form") {
    return (
      <div className="edufit-admin-theme w-full pt-1 pb-6 sm:pb-8 relative">
        <DynamicIsland
          alert={islandAlert}
          onDismiss={dismissDynamicIsland}
          onPause={pauseDynamicIsland}
          onResume={resumeDynamicIsland}
          role="admin"
        />

        <motion.div
          {...staggerReveal(0)}
          className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 pb-6 sm:pb-8 mb-5 sm:mb-7 border-b border-hairline relative z-20"
        >
          <div className="max-w-3xl min-w-0">
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setViewMode("view")}
                className="h-10 px-4 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                <ArrowLeft size={14} /> Kembali ke Kisi-Kisi
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-2.5">
              <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px]">
                Penyusunan Kisi-Kisi
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] edufit-tabular">
                <LayoutTemplate size={12.5} className="text-role-accent" />
                <span>
                  Kelas {activeGrade} (Fase {formData.fase})
                </span>
              </span>
            </div>
            <h1 className="text-2xl min-[375px]:text-3xl sm:text-4xl md:text-5xl font-medium tracking-[-0.035em] leading-tight break-words">
              {formData.id ? "Perbarui" : "Susun"}{" "}
              <span className="text-role-accent">
                Kisi-Kisi Kelas {activeGrade}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6 w-full xl:w-auto shrink-0">
            <div className="flex items-baseline gap-6">
              <div>
                <div className="text-2xl sm:text-4xl font-medium edufit-tabular leading-none">
                  {objectives.length}
                </div>
                <div className="text-[11px] opacity-60 mt-1">Tujuan (TP)</div>
              </div>
              <div>
                <div className="text-2xl sm:text-4xl font-medium edufit-tabular leading-none text-[#c76d45] dark:text-[#df865e]">
                  {mappings.length}
                </div>
                <div className="text-[11px] opacity-60 mt-1">Indikator</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-11 px-6 font-medium text-xs shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
            >
              <Save size={14} />
              {isSubmitting ? "Menyimpan..." : "Simpan Kisi-Kisi"}
            </button>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="p-4 min-[375px]:p-5 sm:p-7 space-y-5 edufit-card-primary">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div>
                <span className="text-xs font-semibold text-role-accent block">
                  Identitas Pembelajaran
                </span>
                <h3 className="text-lg sm:text-xl font-medium tracking-tight">
                  Fase &amp; Landasan Kurikulum
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-medium edufit-tabular badge-tint-role">
                Kelas {activeGrade}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="text-xs font-medium opacity-70 block mb-2">
                  Fase Kurikulum
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-full edufit-surface-subtle">
                  {["E", "F"].map((f) => {
                    const active = formData.fase === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFormData({ ...formData, fase: f })}
                        className={`py-2.5 rounded-full text-xs font-semibold edufit-tabular transition-all cursor-pointer ${
                          active ? "seg-btn-active shadow-sm" : "seg-btn-idle"
                        }`}
                      >
                        Fase {f}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-9">
                <label className="text-xs font-medium opacity-70 block mb-1.5">
                  Fokus Utama Pembelajaran Kelas {activeGrade}
                </label>
                <input
                  required
                  type="text"
                  value={formData.focus_unit}
                  onChange={(e) =>
                    setFormData({ ...formData, focus_unit: e.target.value })
                  }
                  placeholder="Contoh: Menganalisis konsep kebugaran jasmani terkait kesehatan..."
                  className="w-full px-4 py-3 rounded-[16px] text-sm font-medium outline-none edufit-surface-subtle"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium opacity-70 block mb-1.5">
                  Landasan Rasional Pembelajaran
                </label>
                <textarea
                  required
                  rows={5}
                  value={formData.base_rationale}
                  onChange={(e) =>
                    setFormData({ ...formData, base_rationale: e.target.value })
                  }
                  placeholder="Tuliskan alasan dan tujuan ilmiah pembelajaran pada jenjang ini..."
                  className="w-full p-3.5 rounded-[18px] text-xs sm:text-sm outline-none resize-y leading-relaxed edufit-surface-subtle"
                />
              </div>
              <div>
                <label className="text-xs font-medium opacity-70 block mb-1.5">
                  Deskripsi Kisi-Kisi Penilaian
                </label>
                <textarea
                  required
                  rows={5}
                  value={formData.instrument_description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      instrument_description: e.target.value,
                    })
                  }
                  placeholder="Tuliskan struktur penilaian pemahaman, refleksi, dan praktik..."
                  className="w-full p-3.5 rounded-[18px] text-xs sm:text-sm outline-none resize-y leading-relaxed edufit-surface-subtle"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {/* DAFTAR TUJUAN PEMBELAJARAN */}
            <div className="p-4 min-[375px]:p-5 sm:p-6 space-y-4 edufit-card-primary">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
                <div>
                  <span className="text-[11px] font-semibold text-role-accent block">
                    Kompetensi Inti
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-tight">
                    Tujuan Pembelajaran (TP)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setObjectives([
                      ...objectives,
                      {
                        code: `${romanActive}-${objectives.length + 1}`,
                        text: "",
                      },
                    ])
                  }
                  className="h-9 px-4 text-xs font-medium cursor-pointer btn-role-primary edufit-tactile"
                >
                  + Tambah TP
                </button>
              </div>

              <div className="space-y-2.5">
                {objectives.map((obj, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
                  >
                    <div className="flex items-center gap-2 sm:w-24 shrink-0">
                      <input
                        required
                        type="text"
                        value={obj.code}
                        onChange={(e) => {
                          const next = [...objectives];
                          next[i] = { ...next[i], code: e.target.value };
                          setObjectives(next);
                        }}
                        placeholder={`${romanActive}-1`}
                        className="flex-1 sm:w-full px-3 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular text-center outline-none edufit-surface-subtle"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setObjectives(
                            objectives.filter((_, idx) => idx !== i)
                          )
                        }
                        className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose shrink-0"
                        title="Hapus TP"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      required
                      type="text"
                      value={obj.text}
                      onChange={(e) => {
                        const next = [...objectives];
                        next[i] = { ...next[i], text: e.target.value };
                        setObjectives(next);
                      }}
                      placeholder="Tuliskan rumusan Tujuan Pembelajaran..."
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm font-medium outline-none edufit-surface-subtle"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setObjectives(objectives.filter((_, idx) => idx !== i))
                      }
                      className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80 shrink-0 edufit-tactile"
                      title="Hapus TP"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* PEMETAAN INDIKATOR */}
            <div className="p-4 min-[375px]:p-5 sm:p-6 space-y-4 edufit-card-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
                <div>
                  <span className="text-[11px] font-semibold text-[#c76d45] dark:text-[#df865e] block">
                    Acuan Penilaian
                  </span>
                  <h3 className="text-lg sm:text-xl font-medium tracking-tight">
                    Pemetaan Indikator
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMappings([
                      ...mappings,
                      {
                        code: `IND-${activeGrade}.${mappings.length + 1}`,
                        desc: "",
                      },
                    ])
                  }
                  className="h-9 px-4 text-xs font-medium cursor-pointer btn-forest-contrast edufit-tactile"
                >
                  + Tambah Indikator
                </button>
              </div>

              <div className="space-y-2.5">
                {mappings.map((mp, i) => (
                  <div
                    key={i}
                    className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
                  >
                    <div className="flex items-center gap-2 sm:w-28 shrink-0">
                      <input
                        required
                        type="text"
                        value={mp.code}
                        onChange={(e) => {
                          const next = [...mappings];
                          next[i] = { ...next[i], code: e.target.value };
                          setMappings(next);
                        }}
                        placeholder="Kode"
                        className="flex-1 sm:w-full px-3 py-2.5 rounded-[14px] text-xs font-semibold edufit-tabular text-center outline-none edufit-card-primary !rounded-[14px]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMappings(mappings.filter((_, idx) => idx !== i))
                        }
                        className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose shrink-0"
                        title="Hapus Indikator"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      required
                      type="text"
                      value={mp.desc}
                      onChange={(e) => {
                        const next = [...mappings];
                        next[i] = { ...next[i], desc: e.target.value };
                        setMappings(next);
                      }}
                      placeholder="Uraian indikator pencapaian..."
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[14px] text-xs sm:text-sm font-medium outline-none edufit-card-primary !rounded-[14px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMappings(mappings.filter((_, idx) => idx !== i))
                      }
                      className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80 shrink-0 edufit-tactile"
                      title="Hapus Indikator"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setViewMode("view")}
              className="h-12 px-6 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 px-7 font-semibold text-xs shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
            >
              <Save size={15} />
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan Kisi-Kisi"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==========================================================================
  // MODE VIEW: TAMPILAN UTAMA KISI-KISI & TUJUAN BELAJAR (RALLYO CLUB + CRUD)
  // ==========================================================================
  const tpListForChart: ObjectiveItem[] =
    parsedObjectives.length > 0
      ? parsedObjectives
      : [
          { code: `${romanActive}-1`, text: "" },
          { code: `${romanActive}-2`, text: "" },
          { code: `${romanActive}-3`, text: "" },
          { code: `${romanActive}-4`, text: "" },
        ];

  const maxQChart = Math.max(
    1,
    ...tpListForChart.map(
      (o) =>
        questionStatsByTpCode[String(o.code || "").trim().toUpperCase()]
          ?.total || 0
    )
  );

  const gaugeValue =
    gaugeMode === "completeness"
      ? `${documentCompletenessPct}%`
      : gaugeMode === "tp"
      ? `${parsedObjectives.length}`
      : `${gradeQuestions.length}`;

  const gaugePct =
    gaugeMode === "completeness"
      ? documentCompletenessPct
      : gaugeMode === "tp"
      ? Math.min(100, parsedObjectives.length * 25)
      : Math.min(100, Math.round((gradeQuestions.length / 50) * 100));

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    gaugePct <= 0
      ? circumference
      : circumference - (gaugePct / 100) * circumference;

  const selectedTpInfo = selectedTpCode
    ? questionStatsByTpCode[selectedTpCode] || { total: 0, pre: 0, post: 0 }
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

      {/* ====================================================================
          ZONA 1: HEADER & 3 KPI UTAMA
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Capaian &amp; Tujuan Belajar
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)]">
              <Target size={12.5} className="text-role-accent shrink-0" />
              <span>
                Kelas {activeGrade} (Fase{" "}
                {instrument?.fase || (activeGrade === 10 ? "E" : "F")})
              </span>
            </span>
            <button
              type="button"
              onClick={() => fetchInstrumentData(true)}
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
            Kisi-Kisi &amp;{" "}
            <span className="text-role-accent">Tujuan Belajar</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : parsedObjectives.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Kode TP
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : parsedMappings.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Indikator
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : gradeQuestions.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Soal Kls {activeGrade}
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
                Data Kisi-Kisi Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchInstrumentData(true)}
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
            <span className="truncate">Fase Kurikulum</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Kelas {activeGrade}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              Fase {instrument?.fase || (activeGrade === 10 ? "E" : "F")}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0">
              SMA / SMK
            </span>
          </div>
        </div>

        <Link
          href="/admin/evaluasi"
          className="lg:col-span-3 space-y-1.5 block group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Keterhubungan Soal</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Bank Soal
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {Object.keys(questionStatsByTpCode).length}/
              {Math.max(1, parsedObjectives.length)} TP
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0">
              Terpetakan
            </span>
          </div>
        </Link>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Kelengkapan Dokumen</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Kelas {activeGrade}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${documentCompletenessPct}%`}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-medium relative z-10 whitespace-nowrap ${
                instrument
                  ? "bg-[#2c705c] text-white"
                  : "badge-tint-amber"
              }`}
            >
              {instrument ? "Dokumen Siap" : "Belum Diisi"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCopyModalOpen(true)}
          disabled={otherAvailableInstruments.length === 0}
          className="lg:col-span-2 space-y-1.5 text-left cursor-pointer group min-w-0 disabled:opacity-60 disabled:cursor-not-allowed edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Jenjang Terisi</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Salin
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading ? "—" : `${allInstruments.length}/3`}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <Copy size={13.5} />
            </span>
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO UTAMA
         ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 relative z-20 mb-6 sm:mb-8 items-stretch">
        {/* BENTO 1: PILIH JENJANG & AKSI */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 p-5 sm:p-6 relative overflow-visible flex flex-col justify-between gap-5 edufit-card-primary min-w-0"
          ref={quickMenuRef}
        >
          <div className="space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                <SlidersHorizontal size={12.5} className="text-role-accent" />
                <span>Pilih Jenjang</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!instrument}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
                  title="Unduh CSV Excel"
                >
                  <Download size={11.5} /> CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportDocumentTxt}
                  disabled={!instrument}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium edufit-surface-subtle inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
                  title="Unduh Dokumen TXT"
                >
                  TXT
                </button>
              </div>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                Kelola Kisi-Kisi
              </h2>
              <p className="text-xs sm:text-[13px] mt-1 leading-relaxed opacity-65">
                Pilih jenjang untuk menyusun Capaian Pembelajaran, mengelola
                butir TP, atau menyalin kerangka antar kelas.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle">
              {[10, 11, 12].map((g) => {
                const active = activeGrade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setActiveGrade(g)}
                    className={`py-2 px-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    Kelas {g}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full">
              <button
                type="button"
                aria-expanded={isQuickMenuOpen}
                onClick={() => setIsQuickMenuOpen(!isQuickMenuOpen)}
                className={`w-full py-2.5 text-sm sm:text-base font-medium tracking-tight cursor-pointer flex justify-between items-center gap-2 text-left edufit-underline-select ${
                  isQuickMenuOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {bottomGridTab === "objectives"
                    ? `Tujuan Belajar (${parsedObjectives.length})`
                    : `Indikator Penilaian (${parsedMappings.length})`}
                </span>
                <ChevronDown
                  size={17}
                  className={`transition-transform duration-200 opacity-60 shrink-0 ${
                    isQuickMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isQuickMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden edufit-dropdown-menu"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBottomGridTab("objectives");
                        setIsQuickMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                        bottomGridTab === "objectives"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Daftar Tujuan Pembelajaran ({parsedObjectives.length} TP)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBottomGridTab("mappings");
                        setIsQuickMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                        bottomGridTab === "mappings"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Pemetaan Indikator ({parsedMappings.length})
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                openQuickAddModal(
                  bottomGridTab === "objectives" ? "objective" : "mapping"
                )
              }
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Plus size={14} strokeWidth={2.3} className="shrink-0" />
                <span className="truncate">
                  {bottomGridTab === "objectives" ? "Tambah TP" : "Indikator"}
                </span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>

            <button
              type="button"
              onClick={openForm}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Edit3 size={13.5} className="shrink-0" />
                <span className="truncate">
                  {instrument ? "Ubah Penuh" : "Buat Baru"}
                </span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>
          </div>
        </motion.section>

        {/* BENTO 2: SEBARAN SOAL PER KODE TP */}
        <motion.section
          {...staggerReveal(3)}
          className="xl:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-5 edufit-card-secondary min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
              <Database size={13} className="text-[#c76d45] shrink-0" />
              <span className="truncate">Sebaran Soal per TP</span>
            </div>
            <Link
              href="/admin/evaluasi"
              className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 shrink-0 edufit-tactile"
            >
              Bank Soal <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <div className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
                {isLoading
                  ? "—"
                  : selectedTpInfo
                  ? selectedTpInfo.total
                  : gradeQuestions.length}
              </div>
              <div className="text-xs sm:text-sm font-medium opacity-65 truncate">
                {selectedTpCode && selectedTpInfo
                  ? `TP ${selectedTpCode} (${selectedTpInfo.pre} Pre · ${selectedTpInfo.post} Post)`
                  : `Total Soal Kelas ${activeGrade}`}
              </div>
            </div>
            {selectedTpCode && (
              <button
                type="button"
                onClick={() => setSelectedTpCode(null)}
                className="text-[11px] font-semibold text-[#c76d45] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="edufit-card-primary !rounded-[20px] p-4 h-44 overflow-x-auto no-scrollbar">
            <div
              className="grid gap-3 items-end h-full"
              style={{
                gridTemplateColumns: `repeat(${Math.max(
                  1,
                  tpListForChart.length
                )}, minmax(44px, 1fr))`,
              }}
            >
              {tpListForChart.map((obj, idx) => {
                const cleanCode = String(obj.code || "")
                  .trim()
                  .toUpperCase();
                const st = questionStatsByTpCode[cleanCode] || {
                  total: 0,
                  pre: 0,
                  post: 0,
                };
                const qCnt = st.total;
                const heightPct =
                  qCnt <= 0
                    ? 8
                    : Math.max(18, Math.round((qCnt / maxQChart) * 100));
                const isSel = selectedTpCode === cleanCode;
                const isDimmed = Boolean(selectedTpCode) && !isSel;

                return (
                  <button
                    key={cleanCode || idx}
                    type="button"
                    onClick={() => {
                      setSelectedTpCode(isSel ? null : cleanCode);
                      setBottomGridTab("objectives");
                    }}
                    className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0 cursor-pointer group focus:outline-none"
                    title={`TP ${cleanCode}: ${qCnt} soal (${st.pre} Pre-Test, ${st.post} Post-Test)`}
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
                      {qCnt}
                    </span>
                    <div className="w-7 flex-1 rounded-full flex items-end overflow-hidden p-0.5 chart-track-pill">
                      <motion.div
                        initial={false}
                        animate={{
                          height: `${heightPct}%`,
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
                      className={`text-[10.5px] edufit-tabular font-medium truncate max-w-full ${
                        isSel
                          ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                          : "opacity-70"
                      }`}
                    >
                      {cleanCode || `${romanActive}-${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* BENTO 3: RINGKASAN KESIAPAN KISI-KISI (WARM RADIAL DIAL) */}
        <motion.section
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-4 edufit-card-primary min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium min-w-0">
              <Activity size={13} className="text-role-accent shrink-0" />
              <span className="truncate">Kesiapan</span>
            </div>
            <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "completeness", label: "Isi" },
                  { key: "tp", label: "TP" },
                  { key: "bank", label: "Soal" },
                ] as const
              ).map((m) => {
                const active = gaugeMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setGaugeMode(m.key)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold"
                        : "seg-btn-idle"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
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
                    id="instrumenDialWarm"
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
                    id="instrumenDialTeal"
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
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  className="gauge-circle-track"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  stroke={
                    gaugeMode === "bank"
                      ? "url(#instrumenDialTeal)"
                      : "url(#instrumenDialWarm)"
                  }
                  strokeDasharray={circumference}
                  initial={false}
                  animate={{
                    strokeDashoffset: isLoading ? circumference : dashOffset,
                  }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.65,
                    ease: MOBILE_FLUID_EASE,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight leading-none">
                  {isLoading ? "—" : gaugeValue}
                </span>
                <span className="text-[10px] opacity-60 mt-1">
                  {gaugeMode === "completeness"
                    ? "Dokumen"
                    : gaugeMode === "tp"
                    ? "Kode TP"
                    : "Butir Soal"}
                </span>
              </div>
            </div>
            <p className="text-xs opacity-65 mt-2 text-center">
              {gaugeMode === "completeness"
                ? `Kelengkapan dokumen kisi-kisi Kelas ${activeGrade}`
                : gaugeMode === "tp"
                ? `Total Tujuan Pembelajaran aktif Kelas ${activeGrade}`
                : `Total butir soal terhubung ke Kelas ${activeGrade}`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs edufit-tabular pt-3 border-t border-hairline text-center">
            <div>
              <span className="font-semibold block">
                Fase {instrument?.fase || (activeGrade === 10 ? "E" : "F")}
              </span>
              <span className="text-[11px] opacity-60">Kurikulum</span>
            </div>
            <div>
              <span className="font-semibold block text-role-accent">
                {parsedObjectives.length}
              </span>
              <span className="text-[11px] opacity-60">Kode TP</span>
            </div>
            <div>
              <span className="font-semibold block">
                {parsedMappings.length}
              </span>
              <span className="text-[11px] opacity-60">Indikator</span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 4: FOKUS UNIT & LANDASAN RASIONAL + PANEL KISI-KISI
         ==================================================================== */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
          <div className="lg:col-span-7 h-60 rounded-[24px] animate-pulse edufit-surface-subtle" />
          <div className="lg:col-span-5 h-60 rounded-[24px] animate-pulse edufit-surface-subtle" />
        </div>
      ) : !instrument ? (
        <div className="p-10 text-center rounded-[24px] border border-dashed border-hairline mb-8 space-y-3">
          <Target className="w-10 h-10 mx-auto opacity-45" />
          <h3 className="text-lg sm:text-xl font-medium">
            Belum Ada Kisi-Kisi untuk Kelas {activeGrade}
          </h3>
          <p className="text-xs opacity-65 max-w-md mx-auto leading-relaxed">
            Buat dokumen kisi-kisi baru untuk Kelas {activeGrade}, atau salin
            struktur dari jenjang lain agar lebih cepat.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={openForm}
              className="h-11 px-6 text-xs font-medium inline-flex items-center gap-2 cursor-pointer shadow-sm btn-role-primary edufit-tactile"
            >
              <Plus size={15} strokeWidth={2.3} /> Buat Kisi-Kisi Kelas{" "}
              {activeGrade}
            </button>
            {otherAvailableInstruments.length > 0 && (
              <button
                type="button"
                onClick={() => setIsCopyModalOpen(true)}
                className="h-11 px-5 rounded-full text-xs font-medium inline-flex items-center gap-2 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <Copy size={14} /> Salin dari Jenjang Lain
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch mb-8 relative z-10">
            <motion.section
              {...staggerReveal(5)}
              className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4 edufit-card-primary min-w-0"
            >
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] font-medium edufit-tabular">
                    Fokus Pembelajaran · Kelas {activeGrade} (Fase{" "}
                    {instrument.fase})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openForm}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] hover:bg-[#2c705c] hover:text-white transition-colors edufit-tactile"
                    >
                      Ubah Teks
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({ kind: "document", item: instrument })
                      }
                      className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                      title={`Hapus Dokumen Kelas ${activeGrade}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <h2 className="text-lg sm:text-2xl font-medium tracking-[-0.025em] leading-snug break-words">
                  {instrument.focus_unit}
                </h2>

                {instrument.base_rationale && (
                  <div className="p-4 rounded-[18px] edufit-surface-subtle">
                    <span className="text-[11px] font-semibold text-role-accent block mb-1.5">
                      Landasan Rasional Pembelajaran
                    </span>
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line opacity-85 break-words">
                      {instrument.base_rationale}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs opacity-60">
                <span>Tampil di menu Kisi-Kisi aplikasi siswa</span>
                <span className="edufit-tabular">
                  Diperbarui:{" "}
                  {instrument.updated_at
                    ? new Date(instrument.updated_at).toLocaleDateString(
                        "id-ID"
                      )
                    : "Aktif"}
                </span>
              </div>
            </motion.section>

            <motion.section
              {...staggerReveal(6)}
              className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-4 edufit-card-secondary min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-2">
                    Acuan Penilaian
                  </span>
                  <h3 className="text-xl font-medium tracking-[-0.025em]">
                    Kisi-Kisi Instrumen
                  </h3>
                  <p className="text-xs opacity-65 mt-0.5">
                    Pedoman penyusunan soal pemahaman, refleksi bacaan, dan
                    pengukuran fisik.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-medium badge-tint-role edufit-tabular shrink-0">
                  Fase {instrument.fase}
                </span>
              </div>

              <div
                style={SWOOSH_BG_STYLE}
                className="flex-1 p-5 flex flex-col justify-between edufit-panel-forest"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-medium text-[#f6c8a8]">
                      Struktur Penilaian Kelas {activeGrade}
                    </span>
                    <FileText size={16} className="text-[#f6c8a8] shrink-0" />
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed whitespace-pre-line break-words">
                    {instrument.instrument_description ||
                      "Belum ada uraian kisi-kisi penilaian."}
                  </p>
                </div>

                <div className="pt-3.5 mt-4 border-t border-white/12 flex items-center justify-between gap-2 text-xs edufit-tabular">
                  <span className="text-white/60">Indikator Terpetakan</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 font-medium text-white">
                    {parsedMappings.length} Indikator
                  </span>
                </div>
              </div>
            </motion.section>
          </div>

          {/* ====================================================================
              ZONA 5: DAFTAR TP & INDIKATOR (QUICK CRUD + REORDER + BULK IMPORT)
             ==================================================================== */}
          <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-end mb-4 sm:mb-5 gap-3.5 relative z-10">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1.5">
                Rincian Kompetensi Kelas {activeGrade}
              </span>
              <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                {bottomGridTab === "objectives"
                  ? `Tujuan Pembelajaran (${parsedObjectives.length})`
                  : `Pemetaan Indikator (${parsedMappings.length})`}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => setBottomGridTab("objectives")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    bottomGridTab === "objectives"
                      ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                      : "edufit-surface-subtle opacity-75 hover:opacity-100"
                  }`}
                >
                  Tujuan Pembelajaran ({parsedObjectives.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBottomGridTab("mappings")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    bottomGridTab === "mappings"
                      ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                      : "edufit-surface-subtle opacity-75 hover:opacity-100"
                  }`}
                >
                  Pemetaan Indikator ({parsedMappings.length})
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              <div className="relative flex-1 sm:w-56">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-50" />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Cari kode atau uraian..."
                  className="w-full h-10 pl-9 pr-8 rounded-full text-xs font-medium outline-none edufit-card-primary !rounded-full"
                />
                {itemSearch && (
                  <button
                    type="button"
                    onClick={() => setItemSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setBulkModal({
                    kind:
                      bottomGridTab === "objectives" ? "objective" : "mapping",
                    rawText: "",
                  })
                }
                className="h-10 px-4 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                <ClipboardPaste size={13.5} /> Tempel Banyak
              </button>

              <button
                type="button"
                onClick={() =>
                  openQuickAddModal(
                    bottomGridTab === "objectives" ? "objective" : "mapping"
                  )
                }
                className="h-10 px-5 text-xs font-medium flex items-center justify-center gap-1.5 shadow-sm cursor-pointer btn-role-primary shrink-0 edufit-tactile"
              >
                <Plus size={14} strokeWidth={2.4} />{" "}
                {bottomGridTab === "objectives"
                  ? "Tambah TP"
                  : "Tambah Indikator"}
              </button>
            </div>
          </div>

          {bottomGridTab === "objectives" ? (
            filteredObjectives.length === 0 ? (
              <div className="p-10 text-center rounded-[24px] border border-dashed border-hairline space-y-3">
                <p className="text-sm opacity-65">
                  Belum ada Tujuan Pembelajaran yang cocok dengan pencarian ini.
                </p>
                <button
                  type="button"
                  onClick={() => openQuickAddModal("objective")}
                  className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
                >
                  <Plus size={14} /> Tambah TP Pertama
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
                {filteredObjectives.map(({ item: obj, originalIndex }, idx) => {
                  const showcaseClass =
                    BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];
                  const cleanCode = obj.code.toUpperCase();
                  const linkedStat = questionStatsByTpCode[cleanCode] || {
                    total: 0,
                    pre: 0,
                    post: 0,
                  };
                  const isHighlighted = selectedTpCode === cleanCode;

                  return (
                    <motion.article
                      key={`${obj.code}-${originalIndex}`}
                      {...staggerReveal(idx % 6)}
                      onClick={() =>
                        setSelectedTpCode(isHighlighted ? null : cleanCode)
                      }
                      className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[220px] transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer ${showcaseClass} ${
                        isHighlighted ? "bento-showcase-selected" : ""
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-3.5">
                          <span className="px-3 py-1 rounded-full text-[11px] font-medium edufit-tabular badge-tint-role">
                            TP · {obj.code}
                          </span>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={originalIndex === 0}
                              onClick={() =>
                                handleMoveItem("objective", originalIndex, "up")
                              }
                              className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 disabled:opacity-30 cursor-pointer"
                              title="Geser Naik"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={
                                originalIndex === parsedObjectives.length - 1
                              }
                              onClick={() =>
                                handleMoveItem(
                                  "objective",
                                  originalIndex,
                                  "down"
                                )
                              }
                              className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 disabled:opacity-30 cursor-pointer"
                              title="Geser Turun"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openQuickEditModal(
                                  "objective",
                                  originalIndex,
                                  obj.code,
                                  obj.text
                                )
                              }
                              className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-[var(--role-panel-bg)] hover:text-white transition-colors cursor-pointer"
                              title="Ubah TP"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: "objective",
                                  index: originalIndex,
                                  item: obj,
                                })
                              }
                              className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer"
                              title="Hapus TP"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm sm:text-base font-normal tracking-tight leading-relaxed break-words">
                          {obj.text}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-2 border-t border-black/8 dark:border-white/10 pt-3.5 mt-4 edufit-tabular">
                        <div>
                          <div className="text-[11px] opacity-60">
                            Rincian Ujian
                          </div>
                          <div className="text-xs font-medium opacity-85 mt-0.5">
                            {linkedStat.pre} Pre · {linkedStat.post} Post
                          </div>
                        </div>

                        <Link
                          href="/admin/evaluasi"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 text-right group"
                          title="Buka Bank Soal Terkait"
                        >
                          <div>
                            <div className="text-[11px] opacity-60">
                              Soal Terhubung
                            </div>
                            <div className="text-lg font-medium leading-none text-role-accent">
                              {linkedStat.total} Soal
                            </div>
                          </div>
                          <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#c76d45] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <ArrowUpRight size={13.5} />
                          </span>
                        </Link>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )
          ) : filteredMappings.length === 0 ? (
            <div className="p-10 text-center rounded-[24px] border border-dashed border-hairline space-y-3">
              <p className="text-sm opacity-65">
                Belum ada Indikator Penilaian yang cocok dengan pencarian ini.
              </p>
              <button
                type="button"
                onClick={() => openQuickAddModal("mapping")}
                className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Plus size={14} /> Tambah Indikator Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 relative z-10">
              {filteredMappings.map(({ item: mp, originalIndex }, idx) => {
                const showcaseClass =
                  BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];

                return (
                  <motion.article
                    key={`${mp.code}-${originalIndex}`}
                    {...staggerReveal(idx % 6)}
                    className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[210px] transition-transform duration-200 hover:-translate-y-0.5 ${showcaseClass}`}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-3.5">
                        <span className="px-3 py-1 rounded-full text-[11px] font-medium edufit-tabular badge-tint-amber">
                          Indikator · {mp.code}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={originalIndex === 0}
                            onClick={() =>
                              handleMoveItem("mapping", originalIndex, "up")
                            }
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 disabled:opacity-30 cursor-pointer"
                            title="Geser Naik"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={
                              originalIndex === parsedMappings.length - 1
                            }
                            onClick={() =>
                              handleMoveItem("mapping", originalIndex, "down")
                            }
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 disabled:opacity-30 cursor-pointer"
                            title="Geser Turun"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openQuickEditModal(
                                "mapping",
                                originalIndex,
                                mp.code,
                                mp.desc
                              )
                            }
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-[var(--role-panel-bg)] hover:text-white transition-colors cursor-pointer"
                            title="Ubah Indikator"
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                kind: "mapping",
                                index: originalIndex,
                                item: mp,
                              })
                            }
                            className="w-7.5 h-7.5 rounded-full flex items-center justify-center badge-tint-rose cursor-pointer"
                            title="Hapus Indikator"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm sm:text-base font-normal tracking-tight leading-relaxed break-words">
                        {mp.desc}
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-black/8 dark:border-white/10 pt-3.5 mt-4 edufit-tabular">
                      <div>
                        <div className="text-[11px] opacity-60">
                          Kode Indikator
                        </div>
                        <div className="text-base font-medium text-role-accent">
                          {mp.code}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] opacity-60">Jenjang</div>
                        <div className="text-sm font-medium">
                          Kelas {activeGrade}
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ====================================================================
          MODAL 1: QUICK CRUD 1 TP ATAU 1 INDIKATOR
         ==================================================================== */}
      <AnimatePresence>
        {quickItemModal && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingQuickItem && setQuickItemModal(null)}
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
              className="w-full sm:max-w-lg p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />
              <button
                type="button"
                disabled={isSavingQuickItem}
                onClick={() => setQuickItemModal(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Kelas {activeGrade} (Fase {activeGrade === 10 ? "E" : "F"})
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {quickItemModal.index !== null ? "Ubah" : "Tambah"}{" "}
                {quickItemModal.kind === "objective"
                  ? "Tujuan Pembelajaran (TP)"
                  : "Indikator Penilaian"}
              </h2>

              <form onSubmit={handleSaveQuickItem} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    {quickItemModal.kind === "objective"
                      ? "Kode TP"
                      : "Kode Indikator"}
                  </label>
                  <input
                    required
                    type="text"
                    value={quickItemModal.code}
                    onChange={(e) =>
                      setQuickItemModal({
                        ...quickItemModal,
                        code: e.target.value,
                      })
                    }
                    placeholder={
                      quickItemModal.kind === "objective"
                        ? `${romanActive}-1`
                        : `IND-${activeGrade}.1`
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold edufit-tabular uppercase outline-none edufit-surface-subtle"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 block mb-1.5">
                    {quickItemModal.kind === "objective"
                      ? "Rumusan Tujuan Pembelajaran"
                      : "Uraian Indikator Pencapaian"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={quickItemModal.text}
                    onChange={(e) =>
                      setQuickItemModal({
                        ...quickItemModal,
                        text: e.target.value,
                      })
                    }
                    placeholder="Tuliskan uraian yang jelas dan terukur..."
                    className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm leading-relaxed outline-none resize-y edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingQuickItem}
                  className="w-full h-12 font-semibold text-xs shadow-md cursor-pointer disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                >
                  <Save size={14} />
                  <span>
                    {isSavingQuickItem ? "Menyimpan..." : "Simpan Butir"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: TEMPEL MASSAL TP / INDIKATOR
         ==================================================================== */}
      <AnimatePresence>
        {bulkModal && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isSavingBulk && setBulkModal(null)}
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
                disabled={isSavingBulk}
                onClick={() => setBulkModal(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Impor Cepat dari Word / Excel · Kelas {activeGrade}
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  Tempel Banyak{" "}
                  {bulkModal.kind === "objective"
                    ? "Tujuan Pembelajaran (TP)"
                    : "Indikator Penilaian"}
                </h2>
                <p className="text-xs opacity-70 mt-1 leading-relaxed">
                  1 baris = 1 butir. Pisahkan kode &amp; uraian memakai tanda{" "}
                  <strong>|</strong> atau Tab, atau langsung tempel teks biasa
                  (kode dibuat otomatis).
                </p>
              </div>

              <textarea
                rows={7}
                value={bulkModal.rawText}
                onChange={(e) =>
                  setBulkModal({ ...bulkModal, rawText: e.target.value })
                }
                placeholder={
                  bulkModal.kind === "objective"
                    ? `${romanActive}-1 | Menjelaskan konsep dasar kebugaran jasmani\n${romanActive}-2 | Menafsirkan hasil IMT dan komposisi tubuh`
                    : `IND-${activeGrade}.1 | Ketepatan membedakan komponen kesehatan & keterampilan\nIND-${activeGrade}.2 | Kemampuan menghitung IMT dengan benar`
                }
                className="w-full p-3.5 rounded-[18px] text-xs leading-relaxed outline-none edufit-surface-subtle"
              />

              <div className="p-3.5 rounded-[18px] edufit-surface-subtle flex items-center justify-between gap-2 text-xs">
                <span>Butir terdeteksi siap ditambahkan:</span>
                <span className="px-3 py-1 rounded-full edufit-tabular font-semibold badge-tint-role">
                  {bulkPreviewItems.length} Butir
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSavingBulk}
                  onClick={() => setBulkModal(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={bulkPreviewItems.length === 0 || isSavingBulk}
                  onClick={handleSaveBulkItems}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shadow-md disabled:opacity-45 edufit-tactile"
                >
                  {isSavingBulk
                    ? "Menyimpan..."
                    : `Tambahkan ${bulkPreviewItems.length} Butir`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: SALIN STRUKTUR KISI-KISI DARI JENJANG LAIN
         ==================================================================== */}
      <AnimatePresence>
        {isCopyModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isCopyingGrade && setIsCopyModalOpen(false)}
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
              className="w-full sm:max-w-lg p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal space-y-4"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto" />
              <button
                type="button"
                disabled={isCopyingGrade}
                onClick={() => setIsCopyModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <div>
                <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                  Duplikasi Cepat ke Kelas {activeGrade}
                </span>
                <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] pr-10">
                  Salin dari Jenjang Lain
                </h2>
                <p className="text-xs opacity-70 mt-1 leading-relaxed">
                  Kode TP dan Indikator otomatis disesuaikan menjadi{" "}
                  <strong>{romanActive}-1..n</strong> dan{" "}
                  <strong>IND-{activeGrade}.1..n</strong>.{" "}
                  {instrument
                    ? "Catatan: isi kisi-kisi Kelas " +
                      activeGrade +
                      " saat ini akan ditimpa."
                    : ""}
                </p>
              </div>

              <div className="space-y-2.5">
                {otherAvailableInstruments.map((src) => {
                  const objCount = parseJsonArray<ObjectiveItem>(
                    src.objectives
                  ).length;
                  const mapCount = parseJsonArray<MappingItem>(
                    src.mappings
                  ).length;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      disabled={isCopyingGrade}
                      onClick={() => handleCopyFromGrade(src)}
                      className="w-full p-4 rounded-[18px] edufit-surface-subtle hover:border-[var(--role-accent-solid)] text-left flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 transition-colors edufit-tactile"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">
                          Kelas {src.grade_level} (Fase {src.fase})
                        </div>
                        <p className="text-xs opacity-65 truncate mt-0.5">
                          {src.focus_unit || "Tanpa fokus unit"}
                        </p>
                        <div className="text-[11px] edufit-tabular text-role-accent font-medium mt-1">
                          {objCount} TP · {mapCount} Indikator
                        </div>
                      </div>
                      <span className="px-3.5 py-1.5 rounded-full text-xs font-medium btn-role-primary shrink-0">
                        Salin
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: KONFIRMASI HAPUS UNIVERSAL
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
                  {deleteTarget.kind === "document"
                    ? `Dokumen Kelas ${deleteTarget.item.grade_level}`
                    : deleteTarget.kind === "objective"
                    ? `TP ${deleteTarget.item.code}`
                    : `Indikator ${deleteTarget.item.code}`}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  {deleteTarget.kind === "document"
                    ? `Hapus Kisi-Kisi Kelas ${deleteTarget.item.grade_level}?`
                    : deleteTarget.kind === "objective"
                    ? "Hapus Tujuan Pembelajaran?"
                    : "Hapus Indikator Penilaian?"}
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed break-words">
                  {deleteTarget.kind === "document"
                    ? "Seluruh rumusan fokus, landasan, TP, dan indikator jenjang ini akan dihapus permanen."
                    : deleteTarget.kind === "objective"
                    ? `"${deleteTarget.item.text}" akan dihapus dari daftar TP Kelas ${activeGrade}.`
                    : `"${deleteTarget.item.desc}" akan dihapus dari daftar indikator Kelas ${activeGrade}.`}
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