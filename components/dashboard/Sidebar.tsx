"use client";

import {
  formatRelativeTime,
  isValidStudentReflectionUnit,
} from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Archive,
  Bell,
  BookOpen,
  Building2,
  Dumbbell,
  FileText,
  Home,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  Target,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MOBILE_FLUID_EASE = [0.22, 1, 0.36, 1] as const;

interface ActivityFeedItem {
  id: string;
  category: "academic" | "physical";
  code: string;
  badgeClass: string;
  title: string;
  subtitle: string;
  href: string;
  time: string | null;
}

export default function Sidebar({
  isMobileOpen,
  closeMobile,
}: {
  isMobileOpen?: boolean;
  closeMobile?: () => void;
  isCollapsed?: boolean;
  setIsCollapsed?: (val: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // 0 = /images/edufit-*.png, 1 = /images/logo-*.png, 2 = fallback tipografi
  const [logoStage, setLogoStage] = useState<0 | 1 | 2>(0);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<
    "all" | "academic" | "physical"
  >("all");
  const [recentLogs, setRecentLogs] = useState<ActivityFeedItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const lastScrollYRef = useRef<number>(0);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
    if (closeMobile) closeMobile();
  }, [closeMobile]);

  useEffect(() => {
    setMounted(true);
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--edufit-sidebar-offset",
        "0px"
      );
    }
  }, []);

  useEffect(() => {
    setLogoStage(0);
  }, [resolvedTheme]);

  useEffect(() => {
    if (typeof isMobileOpen === "boolean") setMobileMenuOpen(isMobileOpen);
  }, [isMobileOpen]);

  useEffect(() => {
    setNotifOpen(false);
    setIsHeaderHidden(false);
    if (typeof window !== "undefined") {
      lastScrollYRef.current = Math.max(0, window.scrollY);
    }
    handleCloseMobileMenu();
  }, [pathname, handleCloseMobileMenu]);

  useEffect(() => {
    if (typeof window === "undefined") return;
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
          if (delta > 0 && currentY > 72) {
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
  }, [notifOpen, mobileMenuOpen, logoutModalOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        handleCloseMobileMenu();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setLogoutModalOpen(false);
        handleCloseMobileMenu();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCloseMobileMenu]);

  const menuItems = [
    {
      icon: Home,
      label: "Beranda",
      desc: "Ringkasan Seluruh Sekolah",
      href: "/admin",
    },
    {
      icon: Building2,
      label: "Sekolah",
      desc: "Daftar Sekolah & Guru PJOK",
      href: "/admin/institusi",
    },
    {
      icon: Target,
      label: "Kisi-Kisi",
      desc: "Capaian & Tujuan Belajar",
      href: "/admin/instrumen",
    },
    {
      icon: BookOpen,
      label: "Materi",
      desc: "Modul Bacaan Siswa",
      href: "/admin/materi",
    },
    {
      icon: Activity,
      label: "Video",
      desc: "Panduan Gerakan Praktik",
      href: "/admin/praktik",
    },
    {
      icon: FileText,
      label: "Soal",
      desc: "Ujian Pre-Test & Post-Test",
      href: "/admin/evaluasi",
    },
    {
      icon: Dumbbell,
      label: "Program",
      desc: "Rencana Latihan 8 Minggu",
      href: "/admin/program",
    },
    {
      icon: Archive,
      label: "Arsip",
      desc: "Kenaikan Kelas & Data Riset",
      href: "/admin/arsip",
    },
  ];

  const fetchRecentActivity = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const [refRes, metRes, evalRes, progRes] = await Promise.all([
        supabase
          .from("student_reflections")
          .select("id, unit_name, created_at, grade, score")
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("student_physical_metrics")
          .select(
            "id, tkji_category, total_tkji_score, bmi_category, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(3),
        supabase
          .from("student_evaluation_scores")
          .select(
            "id, score, submitted_at, master_evaluations(title, grade_level)"
          )
          .order("submitted_at", { ascending: false })
          .limit(3),
        supabase
          .from("student_programs")
          .select("id, prioritas, status, created_at")
          .order("created_at", { ascending: false })
          .limit(3),
      ]);

      const combined: ActivityFeedItem[] = [];

      ((refRes.data as Array<Record<string, unknown>> | null) ?? [])
        .filter((r) => isValidStudentReflectionUnit(String(r.unit_name ?? "")))
        .slice(0, 3)
        .forEach((r) => {
          const hasGrade = Boolean(r.grade) || r.score !== null;
          combined.push({
            id: `ref-${String(r.id)}`,
            category: "academic",
            code: "Materi",
            badgeClass: "badge-tint-emerald",
            title: String(r.unit_name ?? "Refleksi Unit"),
            subtitle: hasGrade
              ? `Sudah dinilai Guru (${
                  r.score !== null && r.score !== undefined
                    ? `${Math.round(Number(r.score))} pt`
                    : `Nilai ${String(r.grade)}`
                })`
              : "Menunggu penilaian Guru",
            href: "/admin/materi",
            time: r.created_at ? String(r.created_at) : null,
          });
        });

      ((evalRes.data as Array<Record<string, unknown>> | null) ?? []).forEach(
        (ev) => {
          const masterEv = (ev.master_evaluations ?? null) as Record<
            string,
            unknown
          > | null;
          combined.push({
            id: `eval-${String(ev.id)}`,
            category: "academic",
            code: `Kelas ${String(masterEv?.grade_level ?? "-")}`,
            badgeClass: "badge-tint-sky",
            title: String(masterEv?.title ?? "Ujian Pemahaman"),
            subtitle: `Nilai Siswa: ${Math.round(Number(ev.score) || 0)}%`,
            href: "/admin/evaluasi",
            time: ev.submitted_at ? String(ev.submitted_at) : null,
          });
        }
      );

      ((metRes.data as Array<Record<string, unknown>> | null) ?? []).forEach(
        (m) => {
          combined.push({
            id: `met-${String(m.id)}`,
            category: "physical",
            code: "TKJI",
            badgeClass: "badge-tint-amber",
            title: `Skor TKJI ${String(m.total_tkji_score ?? "-")}/25 (${String(
              m.tkji_category ?? "Tercatat"
            )})`,
            subtitle: `Status IMT: ${String(m.bmi_category ?? "Normal")}`,
            href: "/admin/program",
            time: m.created_at ? String(m.created_at) : null,
          });
        }
      );

      ((progRes.data as Array<Record<string, unknown>> | null) ?? []).forEach(
        (pr) => {
          combined.push({
            id: `prog-${String(pr.id)}`,
            category: "physical",
            code: "Latihan",
            badgeClass: "badge-tint-violet",
            title: String(pr.prioritas ?? "Rencana Latihan Siswa"),
            subtitle: `Status: ${String(pr.status ?? "Tersimpan")}`,
            href: "/admin/program",
            time: pr.created_at ? String(pr.created_at) : null,
          });
        }
      );

      combined.sort(
        (a, b) =>
          (b.time ? new Date(b.time).getTime() : 0) -
          (a.time ? new Date(a.time).getTime() : 0)
      );
      setRecentLogs(combined.slice(0, 6));
    } catch {
      setRecentLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    fetchRecentActivity();
  }, [fetchRecentActivity]);

  const filteredLogs = useMemo(() => {
    if (notifFilter === "all") return recentLogs;
    return recentLogs.filter((item) => item.category === notifFilter);
  }, [recentLogs, notifFilter]);

  const toggleNotifPopover = () => {
    const next = !notifOpen;
    handleCloseMobileMenu();
    setNotifOpen(next);
    if (next) {
      setIsHeaderHidden(false);
      fetchRecentActivity();
    }
  };

  const toggleMobileMenu = () => {
    setNotifOpen(false);
    setMobileMenuOpen((prev) => {
      const next = !prev;
      if (next) setIsHeaderHidden(false);
      if (!next && closeMobile) closeMobile();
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

  const isDark = mounted && resolvedTheme === "dark";

  const logoSrc =
    logoStage === 0
      ? isDark
        ? "/images/edufit-putih.png"
        : "/images/edufit-hitam.png"
      : isDark
      ? "/images/logo-putih.png"
      : "/images/logo-hitam.png";

  const handleLogoError = () => {
    setLogoStage((prev) => (prev === 0 ? 1 : 2));
  };

  const isLinkActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return Boolean(pathname?.startsWith(href));
  };

  return (
    <>
      {/* 0. KONFIRMASI KELUAR — DIBUNGKUS .edufit-admin-theme AGAR TEMA TIDAK BOCOR */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {logoutModalOpen && (
              <div className="edufit-admin-theme fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setLogoutModalOpen(false)}
                  className="fixed inset-0 bg-black/65 backdrop-blur-xs cursor-pointer"
                />

                <motion.div
                  initial={{ opacity: 0, y: 28, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.97 }}
                  transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-10 w-full sm:max-w-[390px] edufit-sheet-modal p-5 sm:p-6"
                >
                  <div className="sm:hidden w-10 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl badge-tint-rose flex items-center justify-center shrink-0">
                        <LogOut size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold tracking-tight leading-snug">
                          Keluar dari Portal Pengelola?
                        </p>
                        <p className="text-xs opacity-65 mt-0.5 leading-snug">
                          Anda perlu masuk kembali untuk mengubah data kurikulum.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLogoutModalOpen(false)}
                      className="w-9 h-9 rounded-full edufit-surface-subtle flex items-center justify-center cursor-pointer shrink-0 edufit-tactile"
                      aria-label="Tutup Konfirmasi"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLogoutModalOpen(false)}
                      className="h-12 rounded-full text-xs font-semibold edufit-surface-subtle cursor-pointer edufit-tactile"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={confirmSignOut}
                      className="h-12 rounded-full text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-md cursor-pointer disabled:opacity-50 edufit-tactile"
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

      {/* 1. STICKY TOP NAVBAR ADMIN (PURE MERIDIAN MIDNIGHT BLUE) */}
      <header
        ref={headerRef}
        id="edufit-admin-top-navbar"
        className={`edufit-admin-theme sticky top-0 z-40 w-full bg-[var(--ref-canvas-bg)]/95 backdrop-blur-md border-b border-hairline transition-all duration-300 ease-out will-change-transform ${
          isHeaderHidden
            ? "-translate-y-full opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
        }`}
      >
        <div className="relative w-full max-w-[1600px] mx-auto px-3.5 min-[375px]:px-[22px] sm:px-7 lg:px-10 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* KIRI: LOGO BRAND TERSTANDARDISASI (edufit-*.png -> logo-*.png -> Tipografi) */}
            <Link
              href="/admin"
              className="flex items-center gap-2 shrink-0 py-0.5 edufit-tactile focus:outline-none"
            >
              {mounted && logoStage < 2 ? (
                <div className="flex items-center gap-2.5">
                  <div className="h-9 min-[375px]:h-10 sm:h-11 w-[112px] min-[375px]:w-[132px] sm:w-[156px] flex items-center overflow-visible">
                    <img
                      src={logoSrc}
                      alt="EduFit"
                      onError={handleLogoError}
                      className="h-20 min-[375px]:h-24 sm:h-28 md:h-32 w-auto max-w-none object-contain object-left -ml-1"
                    />
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-semibold tracking-wider badge-tint-role shrink-0">
                    Pengelola
                  </span>
                </div>
              ) : (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xl min-[375px]:text-2xl sm:text-3xl font-extrabold tracking-tighter">
                    EduFit<span className="text-role-accent">.</span>
                  </span>
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-lg text-[10px] font-semibold badge-tint-role">
                    Pengelola
                  </span>
                </div>
              )}
            </Link>

            {/* TENGAH: DEK NAVIGASI DESKTOP (8 MENU) */}
            <nav className="hidden xl:flex items-center p-1.5 rounded-full overflow-x-auto no-scrollbar edufit-card-primary !rounded-full">
              {menuItems.map((item) => {
                const isActive = isLinkActive(item.href);
                const IconComp = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={`${item.label} — ${item.desc}`}
                    className={`relative px-3.5 2xl:px-4 py-2 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 2xl:gap-2 group ${
                      isActive
                        ? "text-[var(--role-nav-active-text)] font-semibold"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="edufitAdminNavIndicator"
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
                      strokeWidth={isActive ? 2.2 : 1.9}
                      className="relative z-10"
                    />
                    <span className="relative z-10 tracking-tight">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* KANAN: TOMBOL UTILITAS BULAT 40PX */}
            <div className="flex items-center gap-1.5 min-[375px]:gap-2 shrink-0">
              {mounted && (
                <button
                  type="button"
                  onClick={() => setTheme(isDark ? "light" : "dark")}
                  className="flex items-center justify-center gap-2 w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 sm:w-auto sm:px-4 sm:h-10 rounded-full text-xs font-medium cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
                  title="Ganti Mode Terang / Gelap"
                  aria-label="Ganti Mode Terang atau Gelap"
                >
                  <motion.div
                    key={isDark ? "dark-icon" : "light-icon"}
                    initial={{ rotate: -45, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    {isDark ? (
                      <Sun size={15} className="text-role-accent" />
                    ) : (
                      <Moon size={15} className="text-role-accent" />
                    )}
                  </motion.div>
                  <span className="hidden sm:inline text-xs font-medium">
                    {isDark ? "Gelap" : "Terang"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleNotifPopover}
                className="w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 rounded-full flex items-center justify-center cursor-pointer relative edufit-card-primary !rounded-full edufit-tactile"
                title="Lihat Aktivitas Terbaru"
                aria-label="Aktivitas Terbaru"
              >
                <Bell size={15} />
                {recentLogs.length > 0 && (
                  <span className="w-2 h-2 rounded-full absolute top-2 right-2 chart-fill-role" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  handleCloseMobileMenu();
                  setLogoutModalOpen(true);
                }}
                className="w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                title="Keluar"
                aria-label="Keluar"
              >
                <LogOut size={15} />
              </button>

              <button
                type="button"
                onClick={toggleMobileMenu}
                className="xl:hidden w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 rounded-full flex items-center justify-center cursor-pointer edufit-card-primary !rounded-full edufit-tactile"
                aria-label="Buka Menu Navigasi"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
            </div>
          </div>

          {/* POPOVER AKTIVITAS TERBARU */}
          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.22, ease: MOBILE_FLUID_EASE }}
                className="absolute top-full left-3.5 right-3.5 sm:left-auto sm:right-7 lg:right-10 mt-2 sm:w-96 rounded-[24px] p-4 z-50 shadow-2xl edufit-dropdown-menu"
              >
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-hairline">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-role-accent block truncate">
                      Aktivitas Terbaru
                    </span>
                    <span className="text-[11px] opacity-65 block truncate">
                      Pembaruan dari guru dan aplikasi siswa
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={fetchRecentActivity}
                    className="w-8 h-8 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle shrink-0 edufit-tactile"
                    title="Muat Ulang"
                  >
                    <RefreshCw
                      size={13}
                      className={loadingLogs ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1 p-1 rounded-full mb-3 edufit-surface-subtle">
                  {(
                    [
                      { key: "all", label: "Semua" },
                      { key: "academic", label: "Belajar" },
                      { key: "physical", label: "Kebugaran" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setNotifFilter(tab.key)}
                      className={`py-1.5 px-2 rounded-full text-[11px] font-medium transition-all cursor-pointer truncate ${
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
                  <p className="text-xs py-6 text-center opacity-60">
                    Memuat aktivitas terbaru...
                  </p>
                ) : filteredLogs.length === 0 ? (
                  <p className="text-xs py-6 text-center opacity-60">
                    Belum ada aktivitas pada pilihan ini.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[56vh] overflow-y-auto no-scrollbar">
                    {filteredLogs.map((log) => (
                      <Link
                        key={log.id}
                        href={log.href}
                        onClick={() => setNotifOpen(false)}
                        className="block p-3 rounded-[18px] edufit-surface-subtle edufit-tactile"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-medium shrink-0 ${
                              log.badgeClass || "badge-tint-role"
                            }`}
                          >
                            {log.code}
                          </span>
                          <span className="text-[10px] edufit-tabular opacity-60 shrink-0">
                            {formatRelativeTime(log.time)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold truncate">
                          {log.title}
                        </p>
                        <p className="text-[11px] opacity-65 truncate mt-0.5">
                          {log.subtitle}
                        </p>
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
                className="xl:hidden absolute top-full left-3.5 right-3.5 sm:left-7 sm:right-7 mt-2 p-4 sm:p-5 rounded-[24px] shadow-2xl z-50 max-h-[calc(100vh-5rem)] overflow-y-auto no-scrollbar edufit-dropdown-menu"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {menuItems.map((item) => {
                    const isActive = isLinkActive(item.href);
                    const IconComp = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={handleCloseMobileMenu}
                        className={`flex items-center gap-2.5 px-3.5 py-3 rounded-[16px] text-xs font-semibold transition-colors min-w-0 edufit-tactile ${
                          isActive
                            ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                            : "edufit-surface-subtle"
                        }`}
                      >
                        <IconComp size={15} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-3.5 pt-3 border-t border-hairline flex items-center justify-between gap-2">
                  <span className="text-[11px] opacity-60 truncate">
                    Portal Pengelola EduFit
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleCloseMobileMenu();
                      setLogoutModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer bg-rose-600 text-white hover:bg-rose-700 edufit-tactile shrink-0"
                  >
                    <LogOut size={13} /> Keluar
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