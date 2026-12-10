"use client";

import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  Database,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Moon,
  Radio,
  RefreshCw,
  Sun,
  Target,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import GuruOnboardingTour from "./GuruOnboardingTour";
import {
  DEFAULT_ACADEMIC_RULES,
  classifyEvaluationType,
  cleanDisplayClassName,
  extractClassYearLabel,
  formatRelativeTime,
  isProgramGradedStatus,
  isValidStudentReflectionUnit,
  normalizeAcademicRules,
} from "./guruShared";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

interface ActivityLogItem {
  id: string;
  category: "academic" | "physical";
  isPending: boolean;
  time: string | null;
  ts: number;
  code: string;
  badgeClass: string;
  title: string;
  subtitle: string;
  classLabel: string;
  href: string;
}

interface NavMenuItem {
  icon: LucideIcon;
  label: string;
  desc: string;
  href: string;
  iconColorClass: string;
  badgeClass: string;
}

const GURU_MENU_ITEMS: NavMenuItem[] = [
  {
    icon: Home,
    label: "Beranda",
    desc: "Ringkasan & buka kelas",
    href: "/guru",
    iconColorClass: "text-role-accent",
    badgeClass: "badge-tint-role",
  },
  {
    icon: Radio,
    label: "Live TKJI",
    desc: "Studio 6 pos lapangan",
    href: "/guru/live-asesmen",
    iconColorClass: "text-rose-accent",
    badgeClass: "badge-tint-rose",
  },
  {
    icon: UsersRound,
    label: "Siswa",
    desc: "Rapor 360° & kelayakan",
    href: "/guru/siswa",
    iconColorClass: "text-teal-accent",
    badgeClass: "badge-tint-teal",
  },
  {
    icon: BookOpen,
    label: "Teori",
    desc: "Pre-Test, Post-Test & TP",
    href: "/guru/teori",
    iconColorClass: "text-sky-accent",
    badgeClass: "badge-tint-sky",
  },
  {
    icon: Activity,
    label: "Praktik",
    desc: "Refleksi & jurnal gerak",
    href: "/guru/praktik",
    iconColorClass: "text-emerald-accent",
    badgeClass: "badge-tint-emerald",
  },
  {
    icon: Target,
    label: "Rancangan",
    desc: "Rubrik FITT Kelas XII",
    href: "/guru/rancangan",
    iconColorClass: "text-violet-accent",
    badgeClass: "badge-tint-violet",
  },
  {
    icon: Database,
    label: "Kurikulum",
    desc: "Modul & simulator FITT",
    href: "/guru/kurikulum",
    iconColorClass: "text-gold-accent",
    badgeClass: "badge-tint-amber",
  },
];

/**
 * Helper chunking ringan untuk query aktivitas terbaru di Navbar
 * agar kebal dari 414 Request-URI Too Long saat jumlah siswa >150 orang.
 */
async function fetchChunkedLatestRows<T>(
  ids: string[],
  fetchChunk: (chunk: string[]) => Promise<{ data: T[] | null; error: unknown }>,
  chunkSize: number = 75
): Promise<T[]> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return [];

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    chunks.push(uniqueIds.slice(i, i + chunkSize));
  }

  const results = await Promise.all(chunks.map((chunk) => fetchChunk(chunk)));
  const merged: T[] = [];
  for (const res of results) {
    if (!res.error && Array.isArray(res.data)) {
      merged.push(...res.data);
    }
  }
  return merged;
}

export default function NavbarGuru() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoSrcIndex, setLogoSrcIndex] = useState(0);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  const [tourManualOpen, setTourManualOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<
    "all" | "academic" | "physical"
  >("all");
  const [recentLogs, setRecentLogs] = useState<ActivityLogItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const lastScrollYRef = useRef<number>(0);

  const isHiddenRoute = pathname?.startsWith("/guru/live-asesmen");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setLogoSrcIndex(0);
  }, [resolvedTheme]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setIsHeaderHidden(false);
    if (typeof window !== "undefined") {
      lastScrollYRef.current = Math.max(0, window.scrollY);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || isHiddenRoute) return;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;

      window.requestAnimationFrame(() => {
        const currentY = Math.max(0, window.scrollY);
        const lastY = lastScrollYRef.current;
        const delta = currentY - lastY;

        if (currentY <= 24 || notifOpen || mobileMenuOpen || logoutModalOpen) {
          setIsHeaderHidden(false);
          lastScrollYRef.current = currentY;
          ticking = false;
          return;
        }

        if (Math.abs(delta) >= 8) {
          if (delta > 0 && currentY > 76) {
            setIsHeaderHidden(true);
          } else if (delta < 0) {
            setIsHeaderHidden(false);
          }
          lastScrollYRef.current = currentY;
        }

        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isHiddenRoute, notifOpen, mobileMenuOpen, logoutModalOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setLogoutModalOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const fetchTeacherActivity = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setRecentLogs([]);
        setPendingCount(0);
        return;
      }

      const [clsRes, rulesRes] = await Promise.all([
        supabase
          .from("classes")
          .select(
            "id, name, grade_level, created_at, student_classes(student_id)"
          )
          .eq("guru_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("app_settings")
          .select("value")
          .eq("key", "academic_rules")
          .maybeSingle(),
      ]);

      const rules = normalizeAcademicRules(
        rulesRes.data?.value ?? DEFAULT_ACADEMIC_RULES
      );
      const teacherClasses = clsRes.data || [];

      const studentMetaMap = new Map<
        string,
        {
          classId: string;
          className: string;
          gradeLevel: number;
          isActiveYear: boolean;
        }
      >();
      const grade12StudentIds = new Set<string>();

      teacherClasses.forEach((c: any) => {
        const clsId = String(c.id || "");
        const clsName = cleanDisplayClassName(c.name);
        const gLevel = Number(c.grade_level) || 10;
        const isActiveYear =
          extractClassYearLabel(c, rules.default_academic_year) ===
          rules.default_academic_year;

        (c.student_classes || []).forEach((sc: any) => {
          const sId = String(sc.student_id || "");
          if (!sId) return;
          if (gLevel === 12) grade12StudentIds.add(sId);

          const existing = studentMetaMap.get(sId);
          if (!existing || (!existing.isActiveYear && isActiveYear)) {
            studentMetaMap.set(sId, {
              classId: clsId,
              className: clsName,
              gradeLevel: gLevel,
              isActiveYear,
            });
          }
        });
      });

      const myStudentIds = Array.from(studentMetaMap.keys());
      const myGrade12Ids = Array.from(grade12StudentIds);

      if (myStudentIds.length === 0) {
        setRecentLogs([]);
        setPendingCount(0);
        return;
      }

      const [refRows, progRows, metRows, evalRows] = await Promise.all([
        fetchChunkedLatestRows<any>(myStudentIds, async (chunk) =>
          await supabase
            .from("student_reflections")
            .select(
              "id, student_id, unit_name, answer_text, created_at, grade, score, user_profiles(full_name)"
            )
            .in("student_id", chunk)
            .order("created_at", { ascending: false })
            .limit(16)
        ),
        myGrade12Ids.length > 0
          ? fetchChunkedLatestRows<any>(myGrade12Ids, async (chunk) =>
              await supabase
                .from("student_programs")
                .select(
                  "id, student_id, type, status, score_analisis, score_fitt, score_pemulihan, score_evaluasi, updated_at, user_profiles(full_name)"
                )
                .in("student_id", chunk)
                .order("updated_at", { ascending: false })
                .limit(6)
            )
          : Promise.resolve([]),
        myGrade12Ids.length > 0
          ? fetchChunkedLatestRows<any>(myGrade12Ids, async (chunk) =>
              await supabase
                .from("student_physical_metrics")
                .select(
                  "id, student_id, tkji_category, total_tkji_score, created_at, user_profiles(full_name)"
                )
                .in("student_id", chunk)
                .order("created_at", { ascending: false })
                .limit(4)
            )
          : Promise.resolve([]),
        fetchChunkedLatestRows<any>(myStudentIds, async (chunk) =>
          await supabase
            .from("student_evaluation_scores")
            .select(
              "id, student_id, score, submitted_at, master_evaluations(type, title, grade_level), user_profiles(full_name)"
            )
            .in("student_id", chunk)
            .order("submitted_at", { ascending: false })
            .limit(6)
        ),
      ]);

      const combined: ActivityLogItem[] = [];
      let pendingTotal = 0;

      const validReflections = refRows
        .filter((r: any) => isValidStudentReflectionUnit(r.unit_name))
        .sort(
          (a: any, b: any) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
        )
        .slice(0, 5);

      validReflections.forEach((r: any) => {
        const sId = String(r.student_id || "");
        const sMeta = studentMetaMap.get(sId);
        const sName = r.user_profiles?.full_name || "Siswa";
        const isGraded = Boolean(
          r.grade || (r.score !== null && r.score !== undefined)
        );
        const isPending = Boolean(
          !isGraded &&
            r.answer_text &&
            String(r.answer_text).trim() !== "" &&
            String(r.answer_text).trim() !== "Dinilai langsung oleh Guru"
        );
        if (isPending) pendingTotal++;

        combined.push({
          id: `ref-${r.id}`,
          category: "academic",
          isPending,
          time: r.created_at || null,
          ts: new Date(r.created_at || 0).getTime(),
          code: "Refleksi",
          badgeClass: "badge-tint-amber",
          title: `${sName} · ${r.unit_name}`,
          subtitle: isGraded
            ? `Sudah dinilai (${
                r.grade ? `Predikat ${r.grade}` : `Skor ${r.score}`
              })`
            : "Menunggu koreksi refleksi Anda",
          classLabel: sMeta?.className || "",
          href: sMeta?.classId
            ? `/guru/praktik?classId=${sMeta.classId}`
            : "/guru/praktik",
        });
      });

      const latestPrograms = [...progRows]
        .sort(
          (a: any, b: any) =>
            new Date(b.updated_at || 0).getTime() -
            new Date(a.updated_at || 0).getTime()
        )
        .slice(0, 6);

      latestPrograms.forEach((p: any) => {
        const sId = String(p.student_id || "");
        const sMeta = studentMetaMap.get(sId);
        const sName = p.user_profiles?.full_name || "Siswa";
        const isGraded = isProgramGradedStatus(p);
        const isPending = !isGraded;
        if (isPending) pendingTotal++;

        combined.push({
          id: `prog-${p.id}`,
          category: "physical",
          isPending,
          time: p.updated_at || null,
          ts: new Date(p.updated_at || 0).getTime(),
          code: "FITT",
          badgeClass: "badge-tint-violet",
          title: `${sName} · Rancangan ${String(
            p.type || "Awal"
          ).toUpperCase()}`,
          subtitle: isGraded
            ? "Rancangan FITT telah dinilai"
            : "Menunggu penilaian rubrik FITT",
          classLabel: sMeta?.className || "",
          href: sMeta?.classId
            ? `/guru/rancangan?classId=${sMeta.classId}`
            : "/guru/rancangan",
        });
      });

      const latestMetrics = [...metRows]
        .filter((m: any) => m.total_tkji_score && Number(m.total_tkji_score) > 0)
        .sort(
          (a: any, b: any) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
        )
        .slice(0, 4);

      latestMetrics.forEach((m: any) => {
        const sId = String(m.student_id || "");
        const sMeta = studentMetaMap.get(sId);
        const sName = m.user_profiles?.full_name || "Siswa";

        combined.push({
          id: `met-${m.id}`,
          category: "physical",
          isPending: false,
          time: m.created_at || null,
          ts: new Date(m.created_at || 0).getTime(),
          code: "TKJI",
          badgeClass: "badge-tint-emerald",
          title: `${sName} · Skor TKJI ${m.total_tkji_score}/25`,
          subtitle: `Kategori: ${m.tkji_category || "Tercatat"}`,
          classLabel: sMeta?.className || "",
          href: sMeta?.classId
            ? `/guru/live-asesmen?classId=${sMeta.classId}`
            : "/guru/live-asesmen",
        });
      });

      const latestEvals = [...evalRows]
        .filter((ev: any) => ev.score !== null && ev.score !== undefined)
        .sort(
          (a: any, b: any) =>
            new Date(b.submitted_at || 0).getTime() -
            new Date(a.submitted_at || 0).getTime()
        )
        .slice(0, 6);

      latestEvals.forEach((ev: any) => {
        const sId = String(ev.student_id || "");
        const sMeta = studentMetaMap.get(sId);
        const evGrade = Number(ev.master_evaluations?.grade_level || 0);
        if (sMeta && evGrade > 0 && evGrade !== sMeta.gradeLevel) return;

        const sName = ev.user_profiles?.full_name || "Siswa";
        const kind = classifyEvaluationType(
          ev.master_evaluations?.type,
          ev.master_evaluations?.title
        );
        const evType = kind === "posttest" ? "Post-Test" : "Pre-Test";

        combined.push({
          id: `eval-${ev.id}`,
          category: "academic",
          isPending: false,
          time: ev.submitted_at || null,
          ts: new Date(ev.submitted_at || 0).getTime(),
          code: evType,
          badgeClass: "badge-tint-sky",
          title: `${sName} · Nilai ${Math.round(Number(ev.score) || 0)}%`,
          subtitle: `Menyelesaikan ujian ${evType}`,
          classLabel: sMeta?.className || "",
          href: sMeta?.classId
            ? `/guru/teori?classId=${sMeta.classId}`
            : "/guru/teori",
        });
      });

      combined.sort((a, b) => b.ts - a.ts);
      setRecentLogs(combined.slice(0, 8));
      setPendingCount(pendingTotal);
    } catch {
      setRecentLogs([]);
      setPendingCount(0);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    if (!isHiddenRoute) {
      fetchTeacherActivity();
    }
  }, [isHiddenRoute, fetchTeacherActivity]);

  const academicLogsCount = useMemo(
    () => recentLogs.filter((item) => item.category === "academic").length,
    [recentLogs]
  );
  const physicalLogsCount = useMemo(
    () => recentLogs.filter((item) => item.category === "physical").length,
    [recentLogs]
  );

  const filteredLogs = useMemo(() => {
    if (notifFilter === "all") return recentLogs;
    return recentLogs.filter((item) => item.category === notifFilter);
  }, [recentLogs, notifFilter]);

  if (isHiddenRoute) {
    return null;
  }

  const toggleNotifPopover = () => {
    const next = !notifOpen;
    setMobileMenuOpen(false);
    setNotifOpen(next);
    if (next) {
      setIsHeaderHidden(false);
      fetchTeacherActivity();
    }
  };

  const toggleMobileMenu = () => {
    setNotifOpen(false);
    setMobileMenuOpen((prev) => {
      const next = !prev;
      if (next) setIsHeaderHidden(false);
      return next;
    });
  };

  const confirmSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setLogoutModalOpen(false);
      setIsLoggingOut(false);
      router.push("/login");
    }
  };

  const isLinkActive = (href: string) => {
    if (href === "/guru") return pathname === "/guru";
    return Boolean(pathname?.startsWith(href));
  };

  const isDark = mounted && resolvedTheme === "dark";
  const logoCandidates = isDark
    ? ["/images/edufit-putih.png", "/images/logo-putih.png"]
    : ["/images/edufit-hitam.png", "/images/logo-hitam.png"];
  const activeLogoSrc = logoCandidates[logoSrcIndex] || null;

  return (
    <>
      <GuruOnboardingTour
        externalOpen={tourManualOpen}
        onExternalClose={() => setTourManualOpen(false)}
      />

      {/* MODAL KONFIRMASI KELUAR (AMAN SAFE-AREA HP) */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {logoutModalOpen && (
              <div className="edufit-guru-theme fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => !isLoggingOut && setLogoutModalOpen(false)}
                  className="fixed inset-0 bg-black/65 backdrop-blur-xs cursor-pointer"
                />

                <motion.div
                  initial={{ y: 28, opacity: 0, scale: 0.98 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 20, opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-10 w-full sm:max-w-md p-6 sm:p-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))] edufit-sheet-modal"
                >
                  <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-5" />

                  <div className="flex items-start justify-between gap-3 mb-6">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl badge-tint-rose flex items-center justify-center shrink-0">
                        <LogOut size={19} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base sm:text-lg font-semibold tracking-tight leading-snug">
                          Keluar dari Portal Guru?
                        </p>
                        <p className="text-sm opacity-70 mt-1 leading-relaxed">
                          Anda perlu masuk kembali untuk mengakses kelas Anda.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={() => setLogoutModalOpen(false)}
                      className="w-9 h-9 rounded-full edufit-surface-subtle flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                      aria-label="Tutup Konfirmasi"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={() => setLogoutModalOpen(false)}
                      className="h-12 rounded-full text-sm font-semibold edufit-surface-subtle transition-colors cursor-pointer edufit-tactile"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={confirmSignOut}
                      className="h-12 rounded-full text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-colors cursor-pointer disabled:opacity-50 edufit-tactile"
                    >
                      {isLoggingOut ? "Memproses..." : "Ya, Keluar"}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* STICKY TOP NAVBAR GURU — AMAN DI 320PX SAMPAI DESKTOP */}
      <header
        ref={headerRef}
        id="edufit-top-navbar"
        className={`edufit-guru-theme sticky top-0 z-40 w-full bg-[var(--ref-canvas-bg)]/95 backdrop-blur-md border-b border-hairline transition-all duration-300 ease-out will-change-transform ${
          isHeaderHidden
            ? "-translate-y-full opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div className="relative w-full max-w-[1600px] mx-auto px-3 min-[375px]:px-5 sm:px-7 lg:px-12 py-3 sm:py-3.5">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* KIRI: LOGO BRAND */}
            <Link
              href="/guru"
              className="flex items-center gap-2 shrink-0 py-0.5 edufit-tactile focus:outline-none min-w-0"
            >
              {mounted && activeLogoSrc ? (
                <div className="flex items-center gap-2.5">
                  <div className="h-9 min-[375px]:h-10 sm:h-11 w-[100px] min-[375px]:w-[128px] sm:w-[156px] flex items-center overflow-visible">
                    <img
                      src={activeLogoSrc}
                      alt="EduFit"
                      onError={() => setLogoSrcIndex((i) => i + 1)}
                      className="h-20 min-[375px]:h-24 sm:h-28 md:h-32 w-auto max-w-none object-contain object-left -ml-1"
                    />
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg text-xs font-semibold badge-tint-role shrink-0">
                    Guru PJOK
                  </span>
                </div>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-extrabold tracking-tighter">
                    EduFit<span className="text-role-accent">.</span>
                  </span>
                  <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-lg text-xs font-semibold badge-tint-role">
                    Guru PJOK
                  </span>
                </div>
              )}
            </Link>

            {/* TENGAH: DEK NAVIGASI DESKTOP */}
            <nav
              aria-label="Navigasi Portal Guru"
              className="hidden xl:flex items-center p-1.5 rounded-full overflow-x-auto no-scrollbar edufit-card-primary !rounded-full"
            >
              {GURU_MENU_ITEMS.map((item) => {
                const isActive = isLinkActive(item.href);
                const IconComp = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={`${item.label} — ${item.desc}`}
                    className={`relative px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 group ${
                      isActive
                        ? "text-[var(--role-nav-active-text)] font-semibold"
                        : "opacity-80 hover:opacity-100"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="edufitGuruNavIndicator"
                        className="absolute inset-0 rounded-full bg-[var(--role-nav-active-bg)] shadow-sm"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                      />
                    )}
                    <IconComp
                      size={15}
                      strokeWidth={isActive ? 2.2 : 2}
                      className={`relative z-10 transition-colors ${
                        isActive ? "text-current" : item.iconColorClass
                      }`}
                    />
                    <span className="relative z-10 tracking-tight">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* KANAN: UTILITAS */}
            <div className="flex items-center gap-1.5 min-[375px]:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMobileMenuOpen(false);
                  setTourManualOpen(true);
                }}
                className="hidden min-[425px]:flex items-center justify-center gap-2 w-10 h-10 sm:w-auto sm:px-4 sm:h-10 rounded-full text-sm font-medium cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
                title="Buka Panduan Pengenalan Portal Guru"
                aria-label="Panduan Portal Guru"
              >
                <HelpCircle size={16} className="text-sky-accent" />
                <span className="hidden md:inline">Panduan</span>
              </button>

              {mounted && (
                <button
                  type="button"
                  onClick={() => setTheme(isDark ? "light" : "dark")}
                  className="flex items-center justify-center gap-2 w-10 h-10 sm:w-auto sm:px-4 sm:h-10 rounded-full text-sm font-medium cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
                  title="Ganti Mode Terang / Gelap"
                  aria-label="Ganti Mode Terang atau Gelap"
                >
                  {isDark ? (
                    <Sun size={16} className="text-role-accent" />
                  ) : (
                    <Moon size={16} className="text-role-accent" />
                  )}
                  <span className="hidden sm:inline">
                    {isDark ? "Gelap" : "Terang"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleNotifPopover}
                aria-expanded={notifOpen}
                className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer relative edufit-card-primary !rounded-full edufit-tactile"
                title={
                  pendingCount > 0
                    ? `${pendingCount} tugas siswa menunggu koreksi`
                    : "Lihat Aktivitas Siswa Terbaru"
                }
                aria-label="Aktivitas Siswa Terbaru"
              >
                <Bell size={16} />
                {pendingCount > 0 ? (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full absolute -top-1 -right-1 text-[10px] font-bold edufit-tabular flex items-center justify-center chart-fill-role text-white shadow-xs">
                    {pendingCount > 9 ? "9+" : pendingCount}
                  </span>
                ) : recentLogs.length > 0 ? (
                  <span className="w-2 h-2 rounded-full absolute top-2 right-2 chart-fill-emerald" />
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMobileMenuOpen(false);
                  setLogoutModalOpen(true);
                }}
                className="hidden min-[425px]:flex w-10 h-10 rounded-full items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                title="Keluar dari Portal Guru"
                aria-label="Keluar dari Portal Guru"
              >
                <LogOut size={16} />
              </button>

              <button
                type="button"
                onClick={toggleMobileMenu}
                className="xl:hidden w-10 h-10 rounded-full flex items-center justify-center cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
                aria-label="Buka Menu Navigasi"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>

          {/* POPOVER NOTIFIKASI */}
          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                className="absolute top-full left-3 right-3 sm:left-auto sm:right-7 lg:right-12 mt-2.5 sm:w-[430px] rounded-[24px] p-4 sm:p-5 z-50 shadow-2xl edufit-dropdown-menu"
              >
                <div className="flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-hairline">
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-role-accent block truncate">
                      Aktivitas Siswa Terbaru
                    </span>
                    <span className="text-xs opacity-65 block truncate mt-0.5">
                      {pendingCount > 0
                        ? `${pendingCount} kiriman menunggu koreksi Anda`
                        : "Pembaruan dari ruang kelas yang Anda ampu"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={fetchTeacherActivity}
                    className="w-9 h-9 rounded-full opacity-80 hover:opacity-100 cursor-pointer edufit-surface-subtle flex items-center justify-center shrink-0 edufit-tactile"
                    title="Muat Ulang Aktivitas"
                    aria-label="Muat Ulang Aktivitas"
                  >
                    <RefreshCw
                      size={14}
                      className={loadingLogs ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full mb-3.5 edufit-surface-subtle">
                  {(
                    [
                      { key: "all", label: `Semua (${recentLogs.length})` },
                      {
                        key: "academic",
                        label: `Teori (${academicLogsCount})`,
                      },
                      {
                        key: "physical",
                        label: `Fisik (${physicalLogsCount})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setNotifFilter(tab.key)}
                      className={`py-2 px-1.5 sm:px-2 rounded-full text-[11px] sm:text-xs font-medium edufit-tabular transition-all cursor-pointer truncate ${
                        notifFilter === tab.key
                          ? "seg-btn-active font-semibold"
                          : "seg-btn-idle"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {loadingLogs ? (
                  <p className="text-sm py-7 text-center opacity-60">
                    Memuat aktivitas siswa...
                  </p>
                ) : filteredLogs.length === 0 ? (
                  <p className="text-sm py-7 text-center opacity-60">
                    Belum ada aktivitas terbaru pada kategori ini.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[60vh] overflow-y-auto no-scrollbar">
                    {filteredLogs.map((log) => (
                      <Link
                        key={log.id}
                        href={log.href}
                        onClick={() => setNotifOpen(false)}
                        className="block p-3.5 rounded-2xl transition-colors edufit-surface-subtle hover:border-[var(--role-accent-border)] edufit-tactile group"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold shrink-0 ${
                                log.badgeClass || "badge-tint-role"
                              }`}
                            >
                              {log.code}
                            </span>
                            {log.classLabel && (
                              <span className="text-xs opacity-60 truncate">
                                {log.classLabel}
                              </span>
                            )}
                          </div>
                          <span className="text-xs edufit-tabular opacity-65 shrink-0">
                            {formatRelativeTime(log.time)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate group-hover:text-role-accent transition-colors">
                              {log.title}
                            </p>
                            <p className="text-xs opacity-70 truncate mt-0.5">
                              {log.subtitle}
                            </p>
                          </div>
                          <ArrowUpRight
                            size={15}
                            className="opacity-45 group-hover:opacity-100 group-hover:text-role-accent shrink-0 transition-all"
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* DRAWER MENU MOBILE & TABLET */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.99 }}
                transition={{ duration: 0.2, ease: MOBILE_FLUID_EASE }}
                className="xl:hidden absolute top-full left-3 right-3 sm:left-7 sm:right-7 mt-2.5 p-4 sm:p-6 rounded-[24px] shadow-2xl z-50 max-h-[calc(100vh-5.5rem)] overflow-y-auto no-scrollbar edufit-dropdown-menu"
              >
                <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {GURU_MENU_ITEMS.map((item) => {
                    const isActive = isLinkActive(item.href);
                    const IconComp = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl transition-colors min-w-0 edufit-tactile ${
                          isActive
                            ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)] shadow-sm"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isActive ? "bg-white/15 text-white" : item.badgeClass
                          }`}
                        >
                          <IconComp size={17} />
                        </span>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold block truncate">
                            {item.label}
                          </span>
                          <span
                            className={`text-xs block truncate ${
                              isActive ? "opacity-80" : "opacity-65"
                            }`}
                          >
                            {item.desc}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-4 pt-4 border-t border-hairline grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setTourManualOpen(true);
                    }}
                    className="h-11 px-4 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer badge-tint-sky edufit-tactile"
                  >
                    <HelpCircle size={15} /> Panduan Guru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="h-11 px-4 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer bg-rose-600 text-white hover:bg-rose-700 transition-colors edufit-tactile"
                  >
                    <LogOut size={15} /> Keluar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
}