"use client";

import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  Radio,
  Target,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

interface TourStepItem {
  id: string;
  shortLabel: string;
  tag: string;
  title: string;
  description: string;
  tips: string[];
  href?: string;
  hrefLabel?: string;
  icon: LucideIcon;
  badgeClass: string;
  barClass: string;
  accentTextClass: string;
  dotColorVar: string;
}

const GURU_TOUR_STEPS: TourStepItem[] = [
  {
    id: "welcome",
    shortLabel: "Mulai",
    tag: "Selamat Datang",
    title: "Portal Pendidik PJOK EduFit",
    description:
      "Akun Guru PJOK Anda sudah aktif. Melalui portal ini Anda dapat membuka kelas, mendaftarkan siswa, memantau ujian teori, melaksanakan tes TKJI di lapangan, hingga mengevaluasi kelulusan siswa.",
    tips: [
      "Seluruh data di web ini langsung terhubung dengan aplikasi HP siswa secara otomatis.",
      "Panduan ini hanya muncul otomatis saat pertama kali Anda masuk, dan bisa dibuka ulang kapan saja melalui tombol Panduan.",
    ],
    icon: GraduationCap,
    badgeClass: "badge-tint-role",
    barClass: "chart-fill-role",
    accentTextClass: "text-role-accent",
    dotColorVar: "var(--role-accent-solid)",
  },
  {
    id: "kelas_siswa",
    shortLabel: "Kelas",
    tag: "Langkah 1 dari 5",
    title: "Buka Kelas & Daftarkan Akun Siswa",
    description:
      "Mulailah dari halaman Beranda untuk membuka ruang kelas (Kelas 10, 11, atau 12) sesuai tahun ajaran aktif, lalu daftarkan akun siswa agar langsung masuk ke kelas Anda.",
    tips: [
      "Pastikan jenis kelamin (Putra/Putri) dan tanggal lahir siswa diisi benar karena menjadi dasar norma penilaian TKJI.",
      "Siswa tidak perlu memasukkan kode kelas secara manual setelah Anda daftarkan.",
    ],
    href: "/guru",
    hrefLabel: "Buka Beranda Guru",
    icon: Compass,
    badgeClass: "badge-tint-sky",
    barClass: "chart-fill-sky",
    accentTextClass: "text-sky-accent",
    dotColorVar: "var(--ref-chart-sky)",
  },
  {
    id: "teori_refleksi",
    shortLabel: "Teori",
    tag: "Langkah 2 dari 5",
    title: "Pantau Ujian Teori & Koreksi Refleksi",
    description:
      "Menu Teori menampilkan perbandingan nilai Pre-Test, Post-Test, dan ketuntasan KKM per Tujuan Pembelajaran. Menu Praktik digunakan untuk menilai refleksi bacaan siswa dan memberi masukan gerak.",
    tips: [
      "Nilai akhir rapor siswa dihitung dari Pre-Test, Post-Test, Refleksi Materi, dan khusus Kelas XII ditambah Rancangan FITT.",
      "Catatan video praktik bersifat pendamping teknik gerak (0% bobot nilai rapor).",
    ],
    href: "/guru/praktik",
    hrefLabel: "Buka Koreksi Praktik",
    icon: BookOpen,
    badgeClass: "badge-tint-emerald",
    barClass: "chart-fill-emerald",
    accentTextClass: "text-emerald-accent",
    dotColorVar: "var(--ref-chart-emerald)",
  },
  {
    id: "live_tkji",
    shortLabel: "Live TKJI",
    tag: "Langkah 3 dari 5",
    title: "Studio Live TKJI & IMT (Kelas XII)",
    description:
      "Saat pengambilan nilai fisik di lapangan, buka Studio Live untuk memanggil gelombang siswa, menjalankan stopwatch serentak dengan HP siswa, dan mencatat 5 Pos TKJI serta IMT.",
    tips: [
      "Siswa wajib menyelesaikan Pre-Test Kelas XII sebelum dapat masuk gelombang tes lapangan.",
      "Jika ada siswa sakit atau cedera, gunakan tombol Tunda Medis agar pos yang sudah dikerjakan tetap aman.",
    ],
    href: "/guru/live-asesmen",
    hrefLabel: "Buka Studio Live",
    icon: Radio,
    badgeClass: "badge-tint-rose",
    barClass: "chart-fill-rose",
    accentTextClass: "text-rose-accent",
    dotColorVar: "var(--ref-chart-rose)",
  },
  {
    id: "fitt_rancangan",
    shortLabel: "FITT",
    tag: "Langkah 4 dari 5",
    title: "Evaluasi Program Latihan FITT (Kelas XII)",
    description:
      "Pada menu Rancangan, Anda menilai 4 aspek rubrik Rancangan Awal dan Akhir siswa Kelas XII sekaligus memantau catatan pelaksanaan latihan 8 minggu (kelelahan RPE & kesiapan harian).",
    tips: [
      "Gunakan tab Acuan 24 Sesi di jendela siswa untuk mencocokkan program mereka dengan rekomendasi standar.",
      "Catatan umpan balik yang Anda simpan langsung muncul di aplikasi HP siswa.",
    ],
    href: "/guru/rancangan",
    hrefLabel: "Buka Rancangan FITT",
    icon: Target,
    badgeClass: "badge-tint-violet",
    barClass: "chart-fill-violet",
    accentTextClass: "text-violet-accent",
    dotColorVar: "var(--ref-chart-violet)",
  },
  {
    id: "rapor_kenaikan",
    shortLabel: "Rapor",
    tag: "Langkah 5 dari 5",
    title: "Direktori Siswa, Rapor 360° & Kelayakan",
    description:
      "Menu Data Siswa merangkum seluruh nilai akhir, predikat, dan status kelayakan naik kelas atau kelulusan per siswa. Anda dapat mengunduh rekap Excel (CSV) atau menyimpan arsip akhir semester.",
    tips: [
      "Ubah biodata atau pindahkan kelas siswa kapan saja dari jendela detail siswa.",
      "Gunakan menu Kurikulum bila ingin membaca ulang modul siswa atau mencoba simulasi jadwal FITT.",
    ],
    href: "/guru/siswa",
    hrefLabel: "Buka Data Siswa",
    icon: UsersRound,
    badgeClass: "badge-tint-teal",
    barClass: "chart-fill-emerald",
    accentTextClass: "text-teal-accent",
    dotColorVar: "var(--ref-accent-teal)",
  },
];

interface GuruOnboardingTourProps {
  externalOpen?: boolean;
  onExternalClose?: () => void;
}

export default function GuruOnboardingTour({
  externalOpen = false,
  onExternalClose,
}: GuruOnboardingTourProps) {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    let active = true;

    async function checkFirstTimeTeacher() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user?.id || !active) return;

        const uid = user.id;
        const key = `edufit_guru_web_tour_v1_${uid}`;
        setUserId(uid);
        setStorageKey(key);

        let prof: Record<string, any> | null = null;
        const withTourCol = await supabase
          .from("user_profiles")
          .select("full_name, role, has_seen_tour")
          .eq("id", uid)
          .maybeSingle();

        if (withTourCol.error) {
          const fallback = await supabase
            .from("user_profiles")
            .select("full_name, role")
            .eq("id", uid)
            .maybeSingle();
          prof = fallback.data;
        } else {
          prof = withTourCol.data;
        }

        if (!active || !prof) return;
        if (prof.full_name) setTeacherName(String(prof.full_name));

        if (String(prof.role || "").toLowerCase() === "guru") {
          const seenInDb = prof.has_seen_tour === true;
          const seenLocal =
            typeof window !== "undefined" &&
            Boolean(window.localStorage.getItem(key));
          if (!seenInDb && !seenLocal) {
            setStepIndex(0);
            setIsOpen(true);
          }
        }
      } catch {
        // Abaikan jika gagal memeriksa status panduan
      }
    }

    checkFirstTimeTeacher();
    return () => {
      active = false;
    };
  }, [mounted]);

  useEffect(() => {
    if (externalOpen) {
      setStepIndex(0);
      setIsOpen(true);
    }
  }, [externalOpen]);

  const handleDismiss = useCallback(() => {
    if (storageKey && typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, new Date().toISOString());
    }
    if (userId) {
      supabase
        .from("user_profiles")
        .update({ has_seen_tour: true })
        .eq("id", userId)
        .then(() => {});
    }
    setIsOpen(false);
    onExternalClose?.();
  }, [storageKey, userId, onExternalClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismiss();
      } else if (e.key === "ArrowRight") {
        setStepIndex((i) => Math.min(GURU_TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleDismiss]);

  if (!mounted || typeof document === "undefined") return null;

  const currentStep = GURU_TOUR_STEPS[stepIndex] || GURU_TOUR_STEPS[0];
  const IconComp = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GURU_TOUR_STEPS.length - 1;
  const progressPct = Math.round(
    ((stepIndex + 1) / GURU_TOUR_STEPS.length) * 100
  );

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="edufit-guru-theme fixed inset-0 z-[9995] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={handleDismiss}
          />

          <motion.div
            initial={{ y: 36, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto no-scrollbar p-4 min-[375px]:p-5 sm:p-7 md:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] relative z-10 edufit-sheet-modal"
          >
            <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

            {/* Header & Identitas Warna per Langkah */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors duration-300 ${currentStep.badgeClass}`}
                >
                  <IconComp size={22} />
                </div>
                <div className="min-w-0">
                  <span
                    className={`text-xs sm:text-sm font-semibold block transition-colors duration-300 ${currentStep.accentTextClass}`}
                  >
                    {currentStep.tag}
                  </span>
                  <span className="text-xs edufit-tabular opacity-65 block mt-0.5">
                    Panduan Portal Guru · {stepIndex + 1}/
                    {GURU_TOUR_STEPS.length}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDismiss}
                className="w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                aria-label="Tutup Panduan"
              >
                <X size={18} />
              </button>
            </div>

            {/* Stepper Navigasi Cepat 6 Langkah */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mb-4">
              {GURU_TOUR_STEPS.map((st, idx) => {
                const isActive = idx === stepIndex;
                const isPassed = idx < stepIndex;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold text-center transition-all cursor-pointer truncate ${
                      isActive
                        ? `${st.badgeClass} shadow-2xs`
                        : isPassed
                        ? "edufit-surface-subtle opacity-90"
                        : "edufit-surface-subtle opacity-55 hover:opacity-85"
                    }`}
                  >
                    {st.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Bar Progres Berwarna Dinamis */}
            <div className="h-2 w-full rounded-full overflow-hidden chart-track-pill mb-6">
              <motion.div
                className={`h-full rounded-full transition-colors duration-300 ${currentStep.barClass}`}
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.35, ease: MOBILE_FLUID_EASE }}
              />
            </div>

            {/* Konten Langkah */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug">
                    {stepIndex === 0 && teacherName
                      ? `Selamat Datang, ${teacherName}`
                      : currentStep.title}
                  </h2>
                  <p className="text-sm sm:text-[15px] opacity-80 mt-2.5 leading-relaxed">
                    {currentStep.description}
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-[20px] edufit-surface-subtle space-y-3">
                  {currentStep.tips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 text-sm leading-relaxed"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${currentStep.badgeClass}`}
                      >
                        <Check size={12} strokeWidth={2.6} />
                      </span>
                      <span className="opacity-85">{tip}</span>
                    </div>
                  ))}
                </div>

                {currentStep.href && (
                  <div className="pt-1">
                    <Link
                      href={currentStep.href}
                      onClick={handleDismiss}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold edufit-tactile ${currentStep.badgeClass}`}
                    >
                      <span>{currentStep.hrefLabel || "Buka Menu Ini"}</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Navigasi Bawah */}
            <div className="mt-7 pt-5 border-t border-hairline flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                {GURU_TOUR_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`Langkah ${idx + 1}: ${st.shortLabel}`}
                    style={{
                      backgroundColor:
                        idx === stepIndex ? st.dotColorVar : undefined,
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === stepIndex
                        ? "w-7"
                        : "w-2.5 bg-black/15 dark:bg-white/20 hover:bg-black/30 dark:hover:bg-white/35"
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
                {isFirst ? (
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="h-12 px-5 rounded-full text-sm font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                  >
                    Lewati
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                    className="h-12 px-5 rounded-full text-sm font-semibold cursor-pointer edufit-surface-subtle inline-flex items-center justify-center gap-1.5 edufit-tactile"
                  >
                    <ChevronLeft size={16} /> Kembali
                  </button>
                )}

                {isLast ? (
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="h-12 px-6 rounded-full text-sm font-semibold cursor-pointer btn-role-primary shadow-md inline-flex items-center justify-center gap-1.5 edufit-tactile"
                  >
                    <Check size={16} /> Mulai Mengajar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setStepIndex((i) =>
                        Math.min(GURU_TOUR_STEPS.length - 1, i + 1)
                      )
                    }
                    className="h-12 px-6 rounded-full text-sm font-semibold cursor-pointer btn-role-primary shadow-md inline-flex items-center justify-center gap-1.5 edufit-tactile"
                  >
                    Lanjut <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}