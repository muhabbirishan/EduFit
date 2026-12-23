"use client";

import EduFitLogo from "@/components/landing/EduFitLogo";
import SmartImage from "@/components/landing/SmartImage";
import "@/components/landing/landing.css";
import {
  APK_DOWNLOAD_HREF,
  APK_FILENAME,
  APK_SIZE_LABEL,
  HERO_MEDIA,
} from "@/components/landing/landingData";
import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { supabase } from "@/lib/supabase";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Download,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function LoginPage() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const {
    islandAlert,
    triggerDynamicIsland,
    dismissDynamicIsland,
    pauseDynamicIsland,
    resumeDynamicIsland,
  } = useDynamicIsland();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkExistingAdminSession = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active || !user) {
          if (active) setIsCheckingSession(false);
          return;
        }

        const { data: profile } = await supabase
          .from("user_profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        const role = String(profile?.role ?? "")
          .trim()
          .toLowerCase();

        if (role === "admin") {
          router.replace("/admin");
          return;
        }

        setIsCheckingSession(false);
      } catch {
        if (active) setIsCheckingSession(false);
      }
    };

    checkExistingAdminSession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorBanner("Email dan kata sandi administrator wajib diisi.");
      return;
    }

    setErrorBanner(null);
    setIsLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (authError || !authData.user) {
        throw new Error("Email atau kata sandi tidak sesuai.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("role, full_name")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        throw new Error("Profil akun tidak terdaftar di sistem EduFit.");
      }

      const role = String(profile.role ?? "")
        .trim()
        .toLowerCase();

      if (role === "admin") {
        triggerDynamicIsland(
          "Akses Administrator Terverifikasi",
          `Selamat datang, ${profile.full_name || "Administrator"}. Membuka dashboard...`,
          "success"
        );
        router.replace("/admin");
        return;
      }

      await supabase.auth.signOut();

      if (role === "guru") {
        const msg =
          "Akun Guru PJOK kini diakses penuh melalui Aplikasi Mobile EduFit Android.";
        setErrorBanner(msg);
        triggerDynamicIsland("Akses Web Khusus Administrator", msg, "error");
      } else if (role === "siswa") {
        const msg =
          "Akun Siswa hanya dapat masuk melalui Aplikasi Mobile EduFit Android.";
        setErrorBanner(msg);
        triggerDynamicIsland("Akses Web Khusus Administrator", msg, "error");
      } else {
        const msg =
          "Akun Anda tidak memiliki izin untuk mengakses portal web ini.";
        setErrorBanner(msg);
        triggerDynamicIsland("Akses Ditolak", msg, "error");
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memverifikasi akun.";
      setErrorBanner(message);
      triggerDynamicIsland("Gagal Masuk Portal", message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="rallyo-root min-h-dvh md:h-dvh md:max-h-dvh md:overflow-hidden w-full flex flex-col p-2.5 sm:p-3.5 lg:p-4">
      <DynamicIsland
        alert={islandAlert}
        onDismiss={dismissDynamicIsland}
        onPause={pauseDynamicIsland}
        onResume={resumeDynamicIsland}
        role="admin"
      />

      {/* Grid 2 Kolom Aktif Mulai Tablet (md:768px+) & Terkunci 1 Layar Penuh */}
      <div className="w-full max-w-[1380px] mx-auto flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3.5 lg:gap-4 items-stretch">
        {/* KOLOM KIRI: PANEL VISUAL EDITORIAL (TABLET md+ & DESKTOP) */}
        <div className="hidden md:flex md:col-span-5 lg:col-span-6 xl:col-span-7 h-full min-h-0 relative rounded-[24px] lg:rounded-[28px] overflow-hidden bg-[#2C463E] flex-col justify-between shadow-sm">
          <SmartImage
            src={HERO_MEDIA.src}
            fallbackSrc="/images/intro-card.jpg"
            alt="Portal Administrator EduFit"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(17,17,17,0.28) 0%, rgba(17,17,17,0.16) 40%, rgba(17,17,17,0.8) 100%)",
            }}
          />

          {/* Top Bar Visual: Inverted Concave Notch Logo + Back Pill */}
          <div className="relative z-10 flex items-start justify-between pr-4 lg:pr-6">
            <Link
              href="/"
              aria-label="Kembali ke Beranda EduFit"
              className="rc-top-notch ml-4 lg:ml-6 px-5 lg:px-7 pt-2.5 pb-3 inline-flex items-center justify-center shrink-0"
            >
              <EduFitLogo variant="black" size="sm" />
            </Link>

            <div className="pt-3.5 lg:pt-4 flex items-center gap-2">
              <span className="hidden xl:inline-flex rc-glass-pill">
                Kurikulum PJOK SMA/SMK
              </span>
              <Link
                href="/"
                className="rc-glass-pill hover:bg-white hover:text-[#111111] transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Beranda</span>
              </Link>
            </div>
          </div>

          {/* Bottom Editorial Copy + Info Tiles Proporsional */}
          <div className="relative z-10 p-5 lg:p-7 xl:p-8 space-y-4 lg:space-y-5">
            <div className="max-w-[500px] space-y-2.5 text-white">
              <span className="rc-glass-pill">Portal Administrator Web</span>
              <h2 className="text-2xl lg:text-[34px] xl:text-[42px] font-medium tracking-[-0.035em] leading-[1.06]">
                Kendali Terpadu Kurikulum &amp; Evaluasi Kebugaran
              </h2>
              <p className="text-xs lg:text-[13px] text-white/85 leading-[1.58] max-w-[430px]">
                Kelola jaringan sekolah mitra, akun Guru PJOK, modul bacaan
                interaktif, bank soal Pre-Test/Post-Test, dan matriks latihan 8
                minggu dalam satu portal.
              </p>
            </div>

            {/* 1 kolom ringkas di tablet (md), 2 kolom sejajar di desktop (lg+) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-w-[490px]">
              <div className="rounded-[18px] bg-white/95 backdrop-blur-md text-[#111111] p-3.5 space-y-0.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-medium text-[#5A5D5E]">
                    Keamanan Akses
                  </span>
                  <ShieldCheck className="w-4 h-4 text-[#2C705C] shrink-0" />
                </div>
                <div className="text-[13px] font-medium tracking-tight">
                  Verifikasi Peran Ketat
                </div>
                <p className="text-[11px] text-[#5A5D5E] leading-snug">
                  Khusus pengelola kurikulum &amp; administrator terdaftar.
                </p>
              </div>

              <div className="hidden lg:block rounded-[18px] bg-[#C76D45] rc-swoosh-bg text-white p-3.5 space-y-0.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-medium text-white/85">
                    Aplikasi Mobile
                  </span>
                  <Smartphone className="w-4 h-4 text-white shrink-0" />
                </div>
                <div className="text-[13px] font-medium tracking-tight">
                  Guru PJOK &amp; Siswa
                </div>
                <p className="text-[11px] text-white/85 leading-snug">
                  Tes 5 Pos TKJI &amp; pembelajaran langsung di Android.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* KOLOM KANAN: KARTU FORM LOGIN ELEVATED (#F4F4F3) */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="md:col-span-7 lg:col-span-6 xl:col-span-5 h-full min-h-0 md:overflow-y-auto rc-no-scrollbar rounded-[22px] sm:rounded-[26px] lg:rounded-[28px] bg-[#F4F4F3] border border-black/[0.06] px-4 py-5 sm:p-6 lg:p-7 xl:p-8 flex flex-col justify-between gap-5 min-w-0"
        >
          {/* Header Top Bar Form */}
          <div className="flex items-center justify-between gap-3 shrink-0">
            <Link
              href="/"
              aria-label="Beranda EduFit"
              className="md:hidden inline-flex items-center shrink-0"
            >
              <EduFitLogo variant="black" size="sm" />
            </Link>

            <span className="hidden md:inline-flex rc-tag-pill">
              Otentikasi Portal Web
            </span>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-white border border-black/10 hover:bg-[#111111] hover:text-white text-xs font-medium text-[#111111] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
          </div>

          {/* Inti Form Login (Lebar Penuh & Proporsional di Mobile, Tablet, Desktop) */}
          <div className="w-full max-w-[440px] mx-auto my-auto space-y-4 sm:space-y-5">
            <div>
              <span className="md:hidden rc-tag-pill mb-2.5">
                Otentikasi Portal Web
              </span>
              <h1 className="text-[26px] min-[375px]:text-[30px] lg:text-[34px] font-medium tracking-[-0.035em] leading-[1.08] text-[#111111]">
                Masuk Portal Admin
              </h1>
              <p className="mt-1.5 text-xs sm:text-[13px] text-[#5A5D5E] leading-relaxed">
                Gunakan akun{" "}
                <strong className="text-[#111111] font-medium">
                  Administrator EduFit
                </strong>{" "}
                untuk mengelola sekolah, materi ajar, dan evaluasi.
              </p>
            </div>

            {errorBanner && (
              <div
                role="alert"
                className="rounded-[16px] bg-[#FDF2F0] border border-[#C76D45]/35 px-3.5 py-2.5 text-xs text-[#7D2E14] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-[#C76D45] shrink-0 mt-0.5" />
                <span className="leading-snug break-words">{errorBanner}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="text-xs font-medium text-[#111111] block pl-1"
                >
                  Email Administrator
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-[#5A5D5E] absolute left-3.5 pointer-events-none" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorBanner) setErrorBanner(null);
                    }}
                    placeholder="admin@sekolah.edu"
                    required
                    disabled={isLoading || isCheckingSession}
                    className="w-full h-11 pl-10 pr-4 rounded-[14px] bg-white border border-black/12 text-sm text-[#111111] placeholder:text-[#8E9293] focus:outline-none focus:border-[#2C705C] focus:ring-2 focus:ring-[#2C705C]/15 transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <label
                    htmlFor="admin-password"
                    className="text-xs font-medium text-[#111111]"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDynamicIsland(
                        "Bantuan Reset Sandi",
                        "Hubungi Pengelola Sistem Utama EduFit untuk mengatur ulang kata sandi Administrator.",
                        "info"
                      )
                    }
                    className="text-xs font-medium text-[#5A5D5E] hover:text-[#2C705C] transition-colors cursor-pointer"
                  >
                    Lupa sandi?
                  </button>
                </div>

                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-[#5A5D5E] absolute left-3.5 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorBanner) setErrorBanner(null);
                    }}
                    placeholder="Masukkan kata sandi"
                    required
                    disabled={isLoading || isCheckingSession}
                    className="w-full h-11 pl-10 pr-11 rounded-[14px] bg-white border border-black/12 text-sm text-[#111111] placeholder:text-[#8E9293] focus:outline-none focus:border-[#2C705C] focus:ring-2 focus:ring-[#2C705C]/15 transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute right-1.5 w-9 h-9 rounded-full hover:bg-black/5 text-[#5A5D5E] hover:text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || isCheckingSession}
                className="group w-full min-h-[48px] pl-5 pr-1.5 py-1.5 mt-1.5 rounded-full bg-[#111111] hover:bg-[#2C705C] text-white text-xs sm:text-[13px] font-medium flex items-center justify-between gap-3 transition-colors disabled:opacity-55 cursor-pointer shadow-md"
              >
                <span>
                  {isCheckingSession
                    ? "Memeriksa sesi aktif..."
                    : isLoading
                    ? "Memverifikasi kredensial..."
                    : "Masuk ke Dashboard Admin"}
                </span>
                <span className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                  <ArrowUpRight className="w-4 h-4 stroke-[2.1]" />
                </span>
              </button>
            </form>

            {/* Kartu Pengalihan Guru & Siswa ke APK Mobile */}
            <div className="rounded-[18px] bg-white border border-black/[0.06] p-3.5 flex flex-col min-[375px]:flex-row items-start min-[375px]:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#111111]">
                  Masuk sebagai Guru PJOK atau Siswa?
                </div>
                <p className="text-[11px] text-[#5A5D5E] mt-0.5 leading-snug">
                  Gunakan Aplikasi Android EduFit ({APK_SIZE_LABEL}).
                </p>
              </div>

              <a
                href={APK_DOWNLOAD_HREF}
                download={APK_FILENAME}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-[#2C705C] hover:bg-[#111111] text-white text-[11px] font-medium whitespace-nowrap transition-colors shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh APK</span>
              </a>
            </div>
          </div>

          {/* Footer Ringkas */}
          <div className="w-full max-w-[440px] mx-auto pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A5D5E] shrink-0">
            <span>© 2026 EduFit</span>
            <span>Mens Sana In Corpore Sano</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}