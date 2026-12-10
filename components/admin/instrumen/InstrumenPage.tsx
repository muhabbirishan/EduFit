// @ts-nocheck
"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Database,
  Download,
  Edit3,
  FileText,
  LayoutTemplate,
  Plus,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Target,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BENTO_SHOWCASE_CLASSES } from "../adminShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

const staggerReveal = (index: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.44,
    delay: Math.min(index, 10) * 0.052,
    ease: MOBILE_FLUID_EASE,
  },
});

const getRomanGrade = (grade: number) => {
  if (grade === 11) return "XI";
  if (grade === 12) return "XII";
  return "X";
};

export default function InstrumenPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { islandAlert, triggerDynamicIsland, dismissDynamicIsland } =
    useDynamicIsland();

  const [activeGrade, setActiveGrade] = useState<number>(10);
  const [allInstruments, setAllInstruments] = useState<any[]>([]);
  const [gradeQuestions, setGradeQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const quickMenuRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    id: "",
    fase: "E",
    focus_unit: "",
    base_rationale: "",
    instrument_description: "",
  });
  const [objectives, setObjectives] = useState<
    { code: string; text: string }[]
  >([]);
  const [mappings, setMappings] = useState<{ code: string; desc: string }[]>(
    []
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        quickMenuRef.current &&
        !quickMenuRef.current.contains(e.target as Node)
      ) {
        setIsQuickMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchInstrumentData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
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
        setAllInstruments(instRes.data || []);

        const qList: any[] = [];
        (evalRes.data || []).forEach((ev: any) => {
          if (Array.isArray(ev.question_bank)) {
            ev.question_bank.forEach((q: any) => {
              qList.push({
                ...q,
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
      } catch {
        triggerDynamicIsland(
          "Gagal Memuat Kisi-Kisi",
          "Periksa koneksi internet lalu tekan Muat Ulang.",
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [activeGrade, triggerDynamicIsland]
  );

  useEffect(() => {
    setSelectedTpCode(null);
    if (viewMode === "view") fetchInstrumentData(false);
  }, [activeGrade, viewMode, fetchInstrumentData]);

  const instrument = useMemo(() => {
    return (
      allInstruments.find(
        (inst) => Number(inst.grade_level) === Number(activeGrade)
      ) || null
    );
  }, [allInstruments, activeGrade]);

  const parsedObjectives = useMemo(() => {
    if (!instrument?.objectives) return [];
    if (Array.isArray(instrument.objectives)) return instrument.objectives;
    if (typeof instrument.objectives === "string") {
      try {
        return JSON.parse(instrument.objectives);
      } catch {
        return [];
      }
    }
    return [];
  }, [instrument]);

  const parsedMappings = useMemo(() => {
    if (!instrument?.mappings) return [];
    if (Array.isArray(instrument.mappings)) return instrument.mappings;
    if (typeof instrument.mappings === "string") {
      try {
        return JSON.parse(instrument.mappings);
      } catch {
        return [];
      }
    }
    return [];
  }, [instrument]);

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
    else if (parsedObjectives.length > 0 || parsedMappings.length > 0)
      score += 15;
    return score;
  }, [instrument, parsedObjectives.length, parsedMappings.length]);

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
          ? parsedObjectives.map((o: any) => ({
              code: o.code || "",
              text: o.text || "",
            }))
          : [{ code: `${roman}-1`, text: "" }]
      );
      setMappings(
        parsedMappings.length > 0
          ? parsedMappings.map((m: any) => ({
              code: m.code || "",
              desc: m.desc || "",
            }))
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
    const cleanObjectives = objectives.filter(
      (o) => o.code.trim() || o.text.trim()
    );
    const cleanMappings = mappings.filter(
      (m) => m.code.trim() || m.desc.trim()
    );

    const payload = {
      grade_level: activeGrade,
      fase: formData.fase.trim(),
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
    } catch (err: any) {
      triggerDynamicIsland(
        "Gagal Menyimpan Kisi-Kisi",
        err?.message || "Periksa koneksi internet lalu coba lagi.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportDocument = () => {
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
        (o: any, idx: number) => `   ${idx + 1}. [${o.code}] ${o.text}`
      ),
      ``,
      `4. PEMETAAN INDIKATOR PENILAIAN:`,
      ...parsedMappings.map(
        (m: any, idx: number) => `   ${idx + 1}. [${m.code}] ${m.desc}`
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
      "Dokumen Kisi-Kisi Diunduh",
      `Kisi-kisi Kelas ${activeGrade} (Fase ${instrument.fase}) siap dibuka atau dicetak.`,
      "success"
    );
  };

  if (!mounted) return null;

  const romanActive = getRomanGrade(activeGrade);

  // ==========================================================================
  // MODE FORM: SUNTING KISI-KISI & TUJUAN PEMBELAJARAN (RAMAH HP 320PX+)
  // ==========================================================================
  if (viewMode === "form") {
    return (
      <div className="edufit-admin-theme w-full pt-1 pb-6 sm:pb-8 relative">
        <DynamicIsland
          alert={islandAlert}
          onDismiss={dismissDynamicIsland}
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
                className="h-10 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
              >
                <ArrowLeft size={14} /> Kembali ke Kisi-Kisi
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs font-medium mb-2 opacity-75">
              <span className="font-semibold text-role-accent">
                Penyusunan Kisi-Kisi
              </span>
              <span className="opacity-45">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <LayoutTemplate size={13} className="shrink-0" /> Kelas{" "}
                {activeGrade} (Fase {formData.fase})
              </span>
            </div>
            <h1 className="text-2xl min-[375px]:text-3xl sm:text-4xl md:text-5xl font-light tracking-tight leading-tight break-words">
              {formData.id ? "Perbarui" : "Susun"}{" "}
              <span className="font-semibold">
                Kisi-Kisi Kelas {activeGrade}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6 w-full xl:w-auto shrink-0">
            <div className="flex items-baseline gap-6">
              <div>
                <div className="text-2xl sm:text-4xl font-light font-mono leading-none">
                  {objectives.length}
                </div>
                <div className="text-[11px] opacity-60 mt-1">Tujuan (TP)</div>
              </div>
              <div>
                <div className="text-2xl sm:text-4xl font-light font-mono leading-none text-role-accent">
                  {mappings.length}
                </div>
                <div className="text-[11px] opacity-60 mt-1">Indikator</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-11 px-6 font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2 btn-role-primary edufit-tactile"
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
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold font-mono badge-tint-role">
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
                        className={`py-2.5 rounded-full text-xs font-semibold font-mono transition-all cursor-pointer ${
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
                  className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold outline-none edufit-surface-subtle"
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
                  className="h-9 px-4 text-xs font-semibold cursor-pointer btn-role-primary edufit-tactile"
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
                          next[i].code = e.target.value;
                          setObjectives(next);
                        }}
                        placeholder={`${romanActive}-1`}
                        className="flex-1 sm:w-full px-3 py-2.5 rounded-[14px] text-xs font-semibold font-mono text-center outline-none edufit-surface-subtle"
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
                        next[i].text = e.target.value;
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
                  <span className="text-[11px] font-semibold text-role-accent block">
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
                  className="h-9 px-4 text-xs font-semibold cursor-pointer btn-forest-contrast edufit-tactile"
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
                          next[i].code = e.target.value;
                          setMappings(next);
                        }}
                        placeholder="Kode"
                        className="flex-1 sm:w-full px-3 py-2.5 rounded-[14px] text-xs font-semibold font-mono text-center outline-none edufit-card-primary !rounded-[14px]"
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
                        next[i].desc = e.target.value;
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
  // MODE VIEW: TAMPILAN UTAMA CAPAIAN & KISI-KISI PEMBELAJARAN
  // ==========================================================================
  const tpListForChart =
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
      (o: any) =>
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

  const gaugeStrokeClass =
    gaugeMode === "completeness"
      ? "gauge-circle-role"
      : gaugeMode === "tp"
      ? "gauge-circle-sky"
      : "gauge-circle-emerald";

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    gaugePct <= 0
      ? circumference
      : circumference - (gaugePct / 100) * circumference;

  const selectedTpInfo = selectedTpCode
    ? questionStatsByTpCode[selectedTpCode] || { total: 0, pre: 0, post: 0 }
    : null;

  return (
    <div className="edufit-admin-theme w-full pt-1 pb-6 sm:pb-8 relative">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        role="admin"
      />

      {/* ZONA 1: HEADER & 3 KPI UTAMA */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 sm:pb-8 mb-5 sm:mb-7 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] sm:text-xs font-medium mb-2.5 sm:mb-3 opacity-75">
            <span className="font-semibold text-role-accent">
              Capaian &amp; Tujuan Belajar
            </span>
            <span className="opacity-45">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Target size={14} className="text-role-accent shrink-0" />
              <span>
                Kelas {activeGrade} (Fase{" "}
                {instrument?.fase || (activeGrade === 10 ? "E" : "F")})
              </span>
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() => fetchInstrumentData(true)}
              className="font-mono text-role-accent underline decoration-dotted underline-offset-4 hover:opacity-100 cursor-pointer inline-flex items-center gap-1"
            >
              <RefreshCw
                size={12}
                className={isLoading ? "animate-spin" : ""}
              />
              <span>Muat Ulang {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
            </button>
          </div>
          <h1 className="text-3xl min-[375px]:text-4xl sm:text-5xl md:text-6xl font-light tracking-tight leading-[1.08] break-words">
            Kisi-Kisi &amp; <br />
            <span className="font-semibold">Tujuan Belajar</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap sm:gap-10 md:gap-12 xl:gap-14 items-start sm:items-baseline w-full xl:w-auto shrink-0 pt-1 xl:pt-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl md:text-6xl font-light font-mono tracking-tight leading-none">
              {isLoading ? "—" : parsedObjectives.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-1.5 sm:mt-3">
              Kode TP
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl md:text-6xl font-light font-mono tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : parsedMappings.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-1.5 sm:mt-3">
              Indikator
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl md:text-6xl font-light font-mono tracking-tight leading-none">
              {isLoading ? "—" : gradeQuestions.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-1.5 sm:mt-3">
              Soal Kls {activeGrade}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ZONA 2: 4 BAR RINGKASAN */}
      <motion.div
        {...staggerReveal(1)}
        className="grid grid-cols-1 min-[425px]:grid-cols-2 lg:grid-cols-12 gap-3 sm:gap-3.5 items-end mb-5 sm:mb-7 relative z-10"
      >
        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] font-medium opacity-65 px-1">
            <span className="truncate">Fase Kurikulum</span>
            <span className="font-mono font-semibold text-role-accent shrink-0">
              Kelas {activeGrade}
            </span>
          </div>
          <div className="min-h-[52px] py-2.5 px-4 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-light font-mono tracking-tight">
              Fase {instrument?.fase || (activeGrade === 10 ? "E" : "F")}
            </span>
            <span className="text-[11px] font-medium text-emerald-300">
              SMA / SMK
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] font-medium opacity-65 px-1">
            <span className="truncate">Keterhubungan Soal</span>
            <span className="font-mono font-semibold text-role-accent shrink-0">
              Bank Soal
            </span>
          </div>
          <div className="min-h-[52px] py-2.5 px-4 flex items-center justify-between gap-2 telemetry-bar-accent">
            <span className="text-lg sm:text-xl font-semibold font-mono tracking-tight">
              {Object.keys(questionStatsByTpCode).length}/
              {Math.max(1, parsedObjectives.length)} TP
            </span>
            <span className="text-[11px] font-medium opacity-90">
              Terpetakan
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] font-medium opacity-65 px-1">
            <span className="truncate">Kelengkapan Dokumen</span>
            <span className="font-mono font-semibold text-sky-accent shrink-0">
              Kelas {activeGrade}
            </span>
          </div>
          <div className="min-h-[52px] py-2.5 px-4 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-light font-mono tracking-tight relative z-10">
              {isLoading ? "—" : `${documentCompletenessPct}%`}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-semibold relative z-10 whitespace-nowrap ${
                instrument ? "badge-tint-role" : "badge-tint-amber"
              }`}
            >
              {instrument ? "Dokumen Siap" : "Belum Diisi"}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-[11px] font-medium opacity-65 px-1">
            <span className="truncate">Jenjang Terisi</span>
            <span className="font-mono shrink-0">X–XII</span>
          </div>
          <div className="min-h-[52px] py-2.5 px-4 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-light font-mono tracking-tight text-role-accent">
              {isLoading ? "—" : `${allInstruments.length}/3`}
            </span>
            <Target size={16} className="text-role-accent shrink-0" />
          </div>
        </div>
      </motion.div>

      {/* ZONA 3: TRIO BENTO UTAMA */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 sm:gap-5 relative z-20 mb-6 sm:mb-8">
        {/* BENTO 1: PILIH JENJANG & AKSI */}
        <motion.div
          {...staggerReveal(2)}
          className="xl:col-span-4 p-4 min-[375px]:p-5 sm:p-6 relative overflow-visible flex flex-col justify-between gap-4 xl:min-h-[385px] edufit-card-primary min-w-0"
          ref={quickMenuRef}
        >
          <div className="absolute inset-0 pointer-events-none rounded-[inherit] overflow-hidden pattern-polkadot" />

          <div className="relative z-20 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium opacity-75 mb-3">
              <span className="flex items-center gap-1.5 min-w-0">
                <SlidersHorizontal
                  size={14}
                  className="text-role-accent shrink-0"
                />
                <span className="truncate">Pilih Jenjang</span>
              </span>
              <button
                type="button"
                onClick={handleExportDocument}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer badge-tint-role shrink-0 edufit-tactile"
                title="Unduh Dokumen Kisi-Kisi (.TXT)"
              >
                <Download size={12} /> Unduh
              </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-medium tracking-tight mb-1">
              Kelola Kisi-Kisi
            </h2>
            <p className="text-xs sm:text-[13px] mb-4 leading-relaxed opacity-65">
              Pilih kelas untuk melihat atau memperbarui Capaian Pembelajaran,
              TP, dan indikator penilaian.
            </p>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-full mb-4 edufit-surface-subtle">
              {[10, 11, 12].map((g) => {
                const active = activeGrade === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setActiveGrade(g)}
                    className={`py-2 px-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "seg-btn-active font-semibold shadow-sm"
                        : "seg-btn-idle"
                    }`}
                  >
                    Kelas {g}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full pt-0.5">
              <div
                onClick={() => setIsQuickMenuOpen(!isQuickMenuOpen)}
                className={`w-full bg-transparent py-2.5 text-base sm:text-lg font-normal tracking-tight cursor-pointer flex justify-between items-center gap-2 select-none edufit-underline-select ${
                  isQuickMenuOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {bottomGridTab === "objectives"
                    ? `Tujuan Belajar (${parsedObjectives.length})`
                    : `Indikator Penilaian (${parsedMappings.length})`}
                </span>
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-300 opacity-60 shrink-0 ${
                    isQuickMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </div>

              <AnimatePresence>
                {isQuickMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                    className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden edufit-dropdown-menu"
                  >
                    <div
                      onClick={() => {
                        setBottomGridTab("objectives");
                        setIsQuickMenuOpen(false);
                      }}
                      className={`px-4 py-3 text-sm font-medium cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                        bottomGridTab === "objectives"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Daftar Tujuan Pembelajaran ({parsedObjectives.length} TP)
                    </div>
                    <div
                      onClick={() => {
                        setBottomGridTab("mappings");
                        setIsQuickMenuOpen(false);
                      }}
                      className={`px-4 py-3 text-sm font-medium cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                        bottomGridTab === "mappings"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Pemetaan Indikator ({parsedMappings.length})
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[425px]:grid-cols-2 gap-2 relative z-10">
            <button
              type="button"
              onClick={handleExportDocument}
              className="h-11 px-3 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-forest-contrast edufit-tactile"
            >
              <Download size={14} className="shrink-0" />
              <span className="truncate">Unduh Dokumen</span>
            </button>

            <button
              type="button"
              onClick={openForm}
              className="h-11 px-3 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary edufit-tactile"
            >
              <Edit3 size={14} className="shrink-0" />
              <span className="truncate">
                {instrument ? "Ubah Kisi-Kisi" : "Buat Kisi-Kisi"}
              </span>
            </button>
          </div>
        </motion.div>

        {/* BENTO 2: SEBARAN SOAL PER KODE TP (1-FOKUS TENANG) */}
        <motion.div
          {...staggerReveal(3)}
          className="xl:col-span-4 p-4 min-[375px]:p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4 xl:min-h-[385px] edufit-card-secondary min-w-0"
        >
          <div className="absolute inset-0 pointer-events-none pattern-millimeter-grid" />

          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2 opacity-75 text-xs font-medium min-w-0">
              <Database size={15} className="text-sky-accent shrink-0" />
              <span className="truncate">Sebaran Soal per TP</span>
            </div>
            <Link
              href="/admin/evaluasi"
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold badge-tint-role inline-flex items-center gap-1 shrink-0 edufit-tactile"
            >
              Bank Soal <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 relative z-10">
            <div className="flex items-baseline gap-2.5">
              <div className="text-3xl min-[375px]:text-4xl sm:text-5xl font-light font-mono tracking-tight leading-none">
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
                className="text-[11px] font-semibold text-role-accent cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="pt-1 relative z-10">
            <div className="h-40 sm:h-44 px-3 py-3 rounded-[20px] edufit-card-primary !rounded-[20px] overflow-x-auto no-scrollbar">
              <div
                className="grid gap-3 items-end h-full"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(
                    1,
                    tpListForChart.length
                  )}, minmax(44px, 1fr))`,
                }}
              >
                {tpListForChart.map((obj: any, idx: number) => {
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
                      : Math.max(16, Math.round((qCnt / maxQChart) * 100));
                  const isSel = selectedTpCode === cleanCode;
                  const fillClass = isSel
                    ? "chart-fill-role"
                    : selectedTpCode
                    ? "bg-black/15 dark:bg-white/15"
                    : "bg-[var(--role-accent-solid)]/35";

                  return (
                    <button
                      key={cleanCode || idx}
                      type="button"
                      onClick={() => {
                        setSelectedTpCode(isSel ? null : cleanCode);
                        setBottomGridTab("objectives");
                      }}
                      className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0 cursor-pointer focus:outline-none"
                      title={`TP ${cleanCode}: ${qCnt} soal (${st.pre} Pre-Test, ${st.post} Post-Test)`}
                    >
                      <span
                        className={`text-[10px] font-semibold font-mono ${
                          isSel ? "text-role-accent" : "opacity-75"
                        }`}
                      >
                        {qCnt}
                      </span>
                      <div className="w-6 flex-1 rounded-xl flex items-end overflow-hidden p-0.5 chart-track-pill">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${heightPct}%` }}
                          transition={{
                            duration: 0.45,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className={`w-full rounded-lg transition-colors ${fillClass}`}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-mono font-medium truncate max-w-full ${
                          isSel
                            ? "text-role-accent font-semibold"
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
          </div>
        </motion.div>

        {/* BENTO 3: RINGKASAN KESIAPAN KISI-KISI */}
        <motion.div
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 p-4 min-[375px]:p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4 xl:min-h-[385px] edufit-card-primary min-w-0"
        >
          <div className="absolute inset-0 pointer-events-none pattern-diagonal-stripes" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative z-10">
            <div className="flex items-center gap-2 opacity-75 text-xs font-medium min-w-0">
              <Activity size={15} className="text-role-accent shrink-0" />
              <span className="truncate">Ringkasan Kisi-Kisi</span>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-full w-full sm:w-auto edufit-surface-subtle shrink-0">
              {[
                { key: "completeness", label: "Isi" },
                { key: "tp", label: "TP" },
                { key: "bank", label: "Soal" },
              ].map((m) => {
                const active = gaugeMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setGaugeMode(m.key as any)}
                    className={`px-2.5 py-1.5 sm:py-1 rounded-full text-[11px] font-medium text-center whitespace-nowrap transition-all cursor-pointer ${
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

          <div className="flex flex-col items-center justify-center my-1 relative z-10">
            <div className="relative flex items-center justify-center">
              <svg
                className="w-32 h-32 sm:w-36 sm:h-36 -rotate-90"
                viewBox="0 0 140 140"
              >
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  strokeWidth="6"
                  strokeDasharray="2 5"
                  className="gauge-circle-track"
                />
                {gaugePct > 0 && (
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className={`transition-all duration-700 ${gaugeStrokeClass}`}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl sm:text-4xl font-light font-mono tracking-tight leading-none">
                  {isLoading ? "—" : gaugeValue}
                </span>
              </div>
            </div>
            <p className="text-xs font-medium opacity-70 mt-2.5 text-center max-w-xs">
              {gaugeMode === "completeness"
                ? `Kelengkapan dokumen kisi-kisi Kelas ${activeGrade}`
                : gaugeMode === "tp"
                ? `Total Tujuan Pembelajaran aktif Kelas ${activeGrade}`
                : `Total butir soal terhubung ke Kelas ${activeGrade}`}
            </p>
          </div>

          <div className="relative z-10">
            <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold font-mono pt-3 border-t border-hairline text-center">
              <span className="truncate opacity-80">
                Fase {instrument?.fase || (activeGrade === 10 ? "E" : "F")}
              </span>
              <span className="truncate text-role-accent">
                {parsedObjectives.length} TP
              </span>
              <span className="truncate opacity-80">
                {parsedMappings.length} Indikator
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ZONA 4: FOKUS UNIT & LANDASAN RASIONAL + KISI-KISI PENILAIAN */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
          <div className="lg:col-span-7 h-60 rounded-[24px] animate-pulse edufit-surface-subtle" />
          <div className="lg:col-span-5 h-60 rounded-[24px] animate-pulse edufit-surface-subtle" />
        </div>
      ) : !instrument ? (
        <div className="p-10 text-center rounded-[24px] border border-dashed border-hairline mb-8 opacity-75">
          <Target className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <h3 className="text-lg sm:text-xl font-medium mb-2">
            Belum Ada Kisi-Kisi untuk Kelas {activeGrade}
          </h3>
          <button
            type="button"
            onClick={openForm}
            className="mt-3 h-11 px-6 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shadow-sm btn-role-primary edufit-tactile"
          >
            <Plus size={15} strokeWidth={2.5} /> Buat Kisi-Kisi Kelas{" "}
            {activeGrade}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch mb-8 relative z-10">
            <motion.div
              {...staggerReveal(5)}
              className="lg:col-span-7 p-4 min-[375px]:p-5 sm:p-7 flex flex-col justify-between gap-4 edufit-card-primary min-w-0"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold font-mono text-role-accent">
                    Fokus Pembelajaran · Kelas {activeGrade} (Fase{" "}
                    {instrument.fase})
                  </span>
                  <button
                    type="button"
                    onClick={openForm}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Ubah Teks
                  </button>
                </div>

                <h2 className="text-lg sm:text-2xl font-medium tracking-tight leading-snug mb-4 break-words">
                  {instrument.focus_unit}
                </h2>

                {instrument.base_rationale && (
                  <div className="p-4 rounded-[18px] edufit-surface-subtle">
                    <span className="text-[11px] font-semibold opacity-65 block mb-1.5">
                      Landasan Rasional Pembelajaran
                    </span>
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line opacity-85 break-words">
                      {instrument.base_rationale}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-3.5 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono opacity-65">
                <span>Tampil di menu Kisi-Kisi aplikasi siswa</span>
                <span>
                  Diperbarui:{" "}
                  {instrument.updated_at
                    ? new Date(instrument.updated_at).toLocaleDateString(
                        "id-ID"
                      )
                    : "Aktif"}
                </span>
              </div>
            </motion.div>

            <motion.div
              {...staggerReveal(6)}
              className="lg:col-span-5 p-4 min-[375px]:p-5 sm:p-7 flex flex-col justify-between gap-4 edufit-card-secondary min-w-0"
            >
              <div>
                <div className="text-xs font-semibold text-role-accent mb-1">
                  Acuan Penilaian
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="text-xl sm:text-2xl font-medium tracking-tight">
                    Kisi-Kisi Instrumen
                  </h3>
                  <span className="text-xl sm:text-2xl font-semibold font-mono text-role-accent">
                    Fase {instrument.fase}
                  </span>
                </div>
                <p className="text-xs opacity-65">
                  Pedoman penyusunan soal pemahaman, refleksi bacaan, dan
                  pengukuran fisik.
                </p>
              </div>

              <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between edufit-panel-forest">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-semibold text-emerald-300">
                      Struktur Penilaian Kelas {activeGrade}
                    </span>
                    <FileText size={16} className="text-emerald-300 shrink-0" />
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed whitespace-pre-line break-words">
                    {instrument.instrument_description ||
                      "Belum ada uraian kisi-kisi penilaian."}
                  </p>
                </div>

                <div className="pt-3.5 mt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-white/60">Indikator Terpetakan</span>
                  <span className="font-semibold text-emerald-300">
                    {parsedMappings.length} Indikator
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* ZONA 5: DAFTAR TUJUAN PEMBELAJARAN & PEMETAAN INDIKATOR */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 sm:mb-5 gap-3 relative z-10">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-role-accent mb-0.5">
                Rincian Kompetensi Kelas {activeGrade}
              </div>
              <h3 className="text-xl sm:text-2xl font-medium tracking-tight">
                {bottomGridTab === "objectives"
                  ? `Tujuan Pembelajaran (${parsedObjectives.length})`
                  : `Pemetaan Indikator (${parsedMappings.length})`}
              </h3>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-2">
                <button
                  type="button"
                  onClick={() => setBottomGridTab("objectives")}
                  className={`text-xs font-semibold transition-opacity cursor-pointer ${
                    bottomGridTab === "objectives"
                      ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                      : "opacity-50 hover:opacity-85"
                  }`}
                >
                  Tujuan Pembelajaran ({parsedObjectives.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBottomGridTab("mappings")}
                  className={`text-xs font-semibold transition-opacity cursor-pointer ${
                    bottomGridTab === "mappings"
                      ? "opacity-100 underline decoration-[var(--role-accent)] decoration-2 underline-offset-8"
                      : "opacity-50 hover:opacity-85"
                  }`}
                >
                  Pemetaan Indikator ({parsedMappings.length})
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={openForm}
              className="w-full sm:w-auto h-11 px-5 text-xs font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer btn-role-primary shrink-0 edufit-tactile"
            >
              <Edit3 size={14} /> Ubah TP &amp; Indikator
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5 relative z-10">
            {bottomGridTab === "objectives"
              ? parsedObjectives.map((obj: any, index: number) => {
                  const showcaseClass =
                    BENTO_SHOWCASE_CLASSES[
                      index % BENTO_SHOWCASE_CLASSES.length
                    ];
                  const cleanCode = String(obj.code || "")
                    .trim()
                    .toUpperCase();
                  const linkedStat = questionStatsByTpCode[cleanCode] || {
                    total: 0,
                    pre: 0,
                    post: 0,
                  };
                  const isHighlighted = selectedTpCode === cleanCode;

                  return (
                    <motion.div
                      key={index}
                      {...staggerReveal(index % 6)}
                      onClick={() =>
                        setSelectedTpCode(isHighlighted ? null : cleanCode)
                      }
                      className={`p-4 min-[375px]:p-5 sm:p-6 rounded-[24px] sm:rounded-[26px] flex flex-col justify-between min-h-[215px] sm:min-h-[245px] shadow-sm transition-transform duration-300 hover:-translate-y-0.5 relative overflow-hidden group cursor-pointer edufit-tactile ${showcaseClass} ${
                        isHighlighted ? "bento-showcase-selected" : ""
                      }`}
                    >
                      <div className="absolute inset-0 pointer-events-none pattern-polkadot" />

                      <div className="flex justify-between items-start gap-2 relative z-10">
                        <span className="px-2.5 py-1 rounded-[10px] text-[10.5px] font-semibold font-mono badge-tint-role">
                          TP · {obj.code}
                        </span>
                        <Link
                          href="/admin/evaluasi"
                          onClick={(e) => e.stopPropagation()}
                          className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:scale-105 transition-transform shrink-0"
                          title="Buka Bank Soal Terkait"
                        >
                          <ArrowUpRight size={15} strokeWidth={2} />
                        </Link>
                      </div>

                      <div className="my-3.5 sm:my-4 relative z-10">
                        <p className="text-base sm:text-lg font-normal tracking-tight leading-snug break-words">
                          {obj.text}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-2 border-t border-black/10 dark:border-white/10 pt-3.5 relative z-10">
                        <div>
                          <div className="text-[11px] opacity-60 mb-0.5">
                            Rincian Ujian
                          </div>
                          <div className="text-xs font-mono opacity-80">
                            {linkedStat.pre} Pre · {linkedStat.post} Post
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-[11px] opacity-60 mb-0.5">
                            Soal Terhubung
                          </div>
                          <div className="text-lg sm:text-xl font-semibold font-mono leading-none text-role-accent">
                            {linkedStat.total}{" "}
                            <span className="text-xs font-sans font-medium opacity-65">
                              Soal
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              : parsedMappings.map((mp: any, index: number) => {
                  const showcaseClass =
                    BENTO_SHOWCASE_CLASSES[
                      index % BENTO_SHOWCASE_CLASSES.length
                    ];

                  return (
                    <motion.div
                      key={index}
                      {...staggerReveal(index % 6)}
                      className={`p-4 min-[375px]:p-5 sm:p-6 rounded-[24px] sm:rounded-[26px] flex flex-col justify-between min-h-[215px] sm:min-h-[245px] shadow-sm transition-transform duration-300 hover:-translate-y-0.5 relative overflow-hidden group ${showcaseClass}`}
                    >
                      <div className="absolute inset-0 pointer-events-none pattern-polkadot" />

                      <div className="flex justify-between items-start gap-2 relative z-10">
                        <span className="px-2.5 py-1 rounded-[10px] text-[10.5px] font-semibold font-mono badge-tint-sky">
                          Indikator · {mp.code}
                        </span>
                        <button
                          type="button"
                          onClick={openForm}
                          className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:scale-105 transition-transform cursor-pointer shrink-0 edufit-tactile"
                          title="Ubah Indikator"
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>

                      <div className="my-3.5 sm:my-4 relative z-10">
                        <p className="text-base sm:text-lg font-normal tracking-tight leading-snug break-words">
                          {mp.desc}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-2 border-t border-black/10 dark:border-white/10 pt-3.5 relative z-10">
                        <div>
                          <div className="text-[11px] opacity-60 mb-0.5">
                            Kode Indikator
                          </div>
                          <div className="text-base sm:text-lg font-semibold font-mono leading-none text-role-accent">
                            {mp.code}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-[11px] opacity-60 mb-0.5">
                            Jenjang
                          </div>
                          <div className="text-base sm:text-lg font-normal font-mono leading-none">
                            Kelas {activeGrade}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
          </div>
        </>
      )}
    </div>
  );
}