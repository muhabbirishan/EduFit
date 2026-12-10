"use client";

import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const HeroStadium3D = dynamic(() => import("./HeroStadium3D"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-[#F5F6F8] dark:bg-[#09090B]">
      <div className="flex items-center gap-3 text-xs font-medium text-[#52525B] dark:text-white/70">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
        <span>Menyiapkan Stadion 3D EduFit...</span>
      </div>
    </div>
  ),
});

// ============================================================================
// IKON VEKTOR ARSITEKTURAL (STROKE 1.9 KONSISTEN — NOL EMOJI)
// ============================================================================
const IconArrowRight = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const IconArrowLeft = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const IconArrowDown = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
  </svg>
);

const IconArrowUp = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="5 12 12 5 19 12" />
  </svg>
);

const IconArrowUpRight = ({
  className = "w-4 h-4",
}: {
  className?: string;
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
);

const IconDownload = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const IconCheck = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconSun = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

const IconMoon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const IconMenu = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="4" y1="7" x2="20" y2="7" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17" x2="20" y2="17" />
  </svg>
);

const IconX = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconHeartPulse = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
  </svg>
);

const IconSmartphone = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="5" y="2" width="14" height="20" rx="3" />
    <line x1="12" y1="18" x2="12.01" y2="18" />
  </svg>
);

const IconMaximize = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);

// ============================================================================
// KOMPONEN PEMBATAS ARSITEKTURAL (ADAPTASI GAYA NAWASENA -> KINETIC AZURE)
// ============================================================================
function ArchDivider({ centerLabel }: { centerLabel?: string }) {
  return (
    <div className="edufit-arch-divider" aria-hidden="true">
      <span className="edufit-arch-node" />
      {centerLabel ? (
        <span className="edufit-arch-label">{centerLabel}</span>
      ) : (
        <span className="edufit-arch-node edufit-arch-node-mid" />
      )}
      <span className="edufit-arch-node" />
    </div>
  );
}

// ============================================================================
// TIPE DATA TERSTRUKTUR
// ============================================================================
type GradeKey = 10 | 11 | 12;
type RoleKey = "siswa" | "guru" | "admin";
type PresetKey = "pemula" | "ideal" | "unggul" | "kustom";
type LegalModalType = "terms" | "privacy" | "license" | null;

interface AppScreenShowcaseItem {
  id: string;
  src: string;
  fileHint: string;
  category: string;
  title: string;
  description: string;
}

interface CurriculumUnit {
  num: string;
  title: string;
  summary: string;
  target: string;
  keyMetric: string;
}

interface CurriculumGradeData {
  fase: string;
  focus: string;
  units: CurriculumUnit[];
}

interface RoleShowcaseItem {
  eyebrow: string;
  title: string;
  desc: string;
  metrics: { val: string; label: string }[];
  highlights: string[];
  workflowTitle: string;
  workflowSubtitle: string;
  workflowSteps: { code: string; title: string; meta: string; status: string }[];
}

interface FaqItem {
  question: string;
  answer: string;
}

// ============================================================================
// DATA 5 SLOT GAMBAR APLIKASI MOBILE (TINGGAL TARUH DI public/images/app/)
// ============================================================================
const APP_SCREENS: AppScreenShowcaseItem[] = [
  {
    id: "beranda",
    src: "/images/app/beranda.png",
    fileHint: "public/images/app/beranda.png",
    category: "Beranda & Indeks 360°",
    title: "Dashboard Siswa & Target Nadi",
    description:
      "Indeks komposit kebugaran, kurva 5 pos TKJI, spektrum IMT 4 zona, serta pintasan sesi latihan lengkap dengan target BPM.",
  },
  {
    id: "tkji",
    src: "/images/app/tkji-live.png",
    fileHint: "public/images/app/tkji-live.png",
    category: "Live Lapangan",
    title: "Live 6 Pos TKJI & GPS Tracker",
    description:
      "Kronometer sinkron server Guru PJOK, pelacakan GPS Foreground untuk lari 60m dan 1.200m/1.000m, serta tabel norma resmi.",
  },
  {
    id: "materi",
    src: "/images/app/materi.png",
    fileHint: "public/images/app/materi.png",
    category: "Ruang Baca Interaktif",
    title: "Modul Materi 19 Blok & Refleksi",
    description:
      "Tampilan baca lega 60 FPS dengan infografis zoomable, kalkulator IMT/TKJI interaktif, kuis formatif, dan refleksi terhubung ke Guru.",
  },
  {
    id: "program",
    src: "/images/app/program-8-minggu.png",
    fileHint: "public/images/app/program-8-minggu.png",
    category: "Periodisasi 8 Minggu",
    title: "24 Sesi FITT, Cek Nadi & sRPE",
    description:
      "Kurva kenaikan intensitas 8 minggu, analitik beban latihan sRPE, deteksi kelelahan dini, panduan teknik, dan cek nadi 15 detik.",
  },
  {
    id: "rapor",
    src: "/images/app/rapor-4k.png",
    fileHint: "public/images/app/rapor-4k.png",
    category: "Portofolio & Ekspor",
    title: "Rapor Capaian & Track Lari 4K",
    description:
      "Peta Radar 6 Sumbu, perbandingan Pre-Test ke Post-Test, serta ekspor Poster Rapor dan lintasan lari GPS beresolusi PNG 4K UHD.",
  },
];

// ============================================================================
// DATA KURIKULUM AKTUAL EDUFIT (KELAS X, XI, DAN XII)
// ============================================================================
const CURRICULUM_DATA: Record<GradeKey, CurriculumGradeData> = {
  10: {
    fase: "Fase E",
    focus: "Kebugaran Jasmani Terkait Kesehatan & Interpretasi Kondisi Tubuh",
    units: [
      {
        num: "01",
        title: "Orientasi, Keselamatan & Kondisi Awal",
        summary:
          "Pengenalan komponen kebugaran kesehatan, kesiapan fisik (PAR-Q), pemanasan, dan pendinginan terstruktur.",
        target: "Memahami pentingnya data kondisi awal sebelum memulai latihan.",
        keyMetric: "Kesiapan Fisik",
      },
      {
        num: "02",
        title: "Daya Tahan Jantung-Paru & Intensitas",
        summary:
          "Aktivitas aerobik vs anaerobik, pengaturan tempo melalui respons napas, tes bicara, dan zona denyut nadi.",
        target: "Mengontrol durasi kerja dan waktu pemulihan secara aman.",
        keyMetric: "Zona Aerobik",
      },
      {
        num: "03",
        title: "Kekuatan, Daya Tahan Otot & Kelenturan",
        summary:
          "Teknik dasar latihan beban tubuh serta peregangan statis dan dinamis untuk mencegah cedera.",
        target: "Mengidentifikasi fungsi otot dan mengoreksi postur gerak.",
        keyMetric: "Kontrol Postur",
      },
      {
        num: "04",
        title: "Pengukuran TKJI & Interpretasi IMT",
        summary:
          "Prosedur 5 Pos TKJI serta rumus perhitungan Indeks Massa Tubuh menurut kategori usia dan gender.",
        target: "Menafsirkan skor norma TKJI dan kategori IMT secara mandiri.",
        keyMetric: "IMT & 5 Pos TKJI",
      },
      {
        num: "05",
        title: "Pola Makan Sehat & Keseimbangan Hidrasi",
        summary:
          "Fungsi zat gizi makro dan kebutuhan cairan sebelum, saat, dan sesudah beraktivitas fisik.",
        target: "Menyelaraskan asupan energi dengan beban aktivitas harian.",
        keyMetric: "Nutrisi & Cairan",
      },
      {
        num: "06",
        title: "Strategi Peningkatan & Refleksi Akhir",
        summary:
          "Integrasi profil diri, prinsip FITT, progresi bertahap, istirahat, dan evaluasi hasil belajar.",
        target: "Merumuskan strategi peningkatan kebugaran sederhana.",
        keyMetric: "Evaluasi FITT",
      },
    ],
  },
  11: {
    fase: "Fase F",
    focus: "Prinsip Latihan & 6 Komponen Kebugaran Terkait Keterampilan",
    units: [
      {
        num: "01",
        title: "Prinsip Latihan Kebugaran Keterampilan",
        summary:
          "Perbedaan kebugaran kesehatan dan keterampilan beserta prinsip kekhususan, beban berlebih, dan progresi.",
        target: "Menerapkan individualisasi dan keteraturan latihan.",
        keyMetric: "6 Komponen Gerak",
      },
      {
        num: "02",
        title: "Kecepatan & Waktu Reaksi (Sprint 60m)",
        summary:
          "Studi waktu reaksi, fase akselerasi, dan kecepatan puncak pada lari cepat 60 meter.",
        target: "Mengoreksi sikap start, ayunan lengan, dan frekuensi langkah.",
        keyMetric: "Pos 01 Sprint 60m",
      },
      {
        num: "03",
        title: "Kelincahan & Perubahan Arah (Agility)",
        summary:
          "Perubahan arah terencana (shuttle run) dan kelincahan reaktif berbasis isyarat visual.",
        target: "Menguasai perlambatan, titik berat tubuh, dan akselerasi ulang.",
        keyMetric: "Kontrol Arah",
      },
      {
        num: "04",
        title: "Keseimbangan Statis & Dinamis",
        summary:
          "Hubungan bidang tumpuan, pusat massa tubuh, dan fokus pandangan dalam gerak atletik.",
        target: "Mempertahankan stabilitas saat bergerak maupun mendarat.",
        keyMetric: "Pusat Massa",
      },
      {
        num: "05",
        title: "Koordinasi Mata-Tangan & Mata-Kaki",
        summary:
          "Sinkronisasi informasi indra dengan akurasi dan ketepatan waktu rangkaian gerak.",
        target: "Meningkatkan efisiensi rangkaian gerak kompleks.",
        keyMetric: "Akurasi Gerak",
      },
      {
        num: "06",
        title: "Daya Ledak (Explosive Power)",
        summary:
          "Kombinasi kekuatan dan kecepatan melalui lompatan vertikal dan horizontal.",
        target: "Memaksimalkan tolakan dan peredaman benturan saat mendarat.",
        keyMetric: "Pos 04 Loncat Tegak",
      },
      {
        num: "07",
        title: "Analisis Keterampilan dalam Permainan",
        summary:
          "Penerapan multi-komponen kebugaran dalam situasi permainan olahraga kompetitif.",
        target: "Mengevaluasi efektivitas gerak disertai alasan perbaikan.",
        keyMetric: "Evaluasi Taktis",
      },
    ],
  },
  12: {
    fase: "Fase F · Tingkat Akhir",
    focus: "Perancangan Program FITT Mandiri & Matriks 8 Minggu (24 Sesi)",
    units: [
      {
        num: "01",
        title: "Analisis Kondisi Kebugaran Awal (TKJI)",
        summary:
          "Bedah profil 5 Pos TKJI untuk menentukan 3 komponen prioritas kelemahan yang harus ditingkatkan.",
        target: "Menjelaskan kebutuhan latihan spesifik tiap profil fisik.",
        keyMetric: "Skor 5 Pos / 25",
      },
      {
        num: "02",
        title: "Profil IMT & Penetapan Tujuan SMART",
        summary:
          "Korelasi komposisi tubuh resmi pengukuran Guru dengan perumusan tujuan latihan yang terukur.",
        target: "Menetapkan target latihan berbasis kerangka SMART.",
        keyMetric: "Target SMART",
      },
      {
        num: "03",
        title: "Prinsip Penyusunan Program (FITT)",
        summary:
          "Pengaturan Frekuensi, Intensitas (% HRmax), Durasi, dan Jenis Latihan sesuai kapasitas tubuh.",
        target: "Menyusun Rancangan Program Awal untuk dinilai Guru PJOK.",
        keyMetric: "Rancangan Awal",
      },
      {
        num: "04",
        title: "Struktur Program Latihan Mingguan",
        summary:
          "Urutan pemanasan, latihan inti, pendinginan, dan distribusi hari pemulihan berbasis RPE.",
        target: "Menjalankan 3 Sesi Latihan FITT Minggu 1 dari matriks algoritma.",
        keyMetric: "3 Sesi Adaptasi",
      },
      {
        num: "05",
        title: "Monitoring Jurnal, RPE & Beban sRPE",
        summary:
          "Evaluasi realisasi durasi aktual, respons beban tubuh (RPE 1–5), dan deteksi kelelahan dini.",
        target: "Menafsirkan jurnal praktik untuk menyempurnakan dosis.",
        keyMetric: "Analitik sRPE",
      },
      {
        num: "06",
        title: "Revisi Rancangan Akhir & Siklus 8 Minggu",
        summary:
          "Auto-Bridge analitik Minggu 1 ke Revisi Rancangan Akhir, Post-Test, dan Rapor 4K.",
        target: "Membuka Rapor Radar 4K & 24 Pertemuan Periodisasi 8 Minggu.",
        keyMetric: "24 Sesi Terbuka",
      },
    ],
  },
};

const ROLE_SHOWCASE: Record<RoleKey, RoleShowcaseItem> = {
  siswa: {
    eyebrow: "Aplikasi Mobile Siswa",
    title: "Alur Belajar & Latihan Personal yang Terarah",
    desc: "Siswa mengikuti tahapan pembelajaran secara berurutan mulai dari Pre-Test, pengukuran 6 Pos lapangan (TKJI + IMT), modul materi interaktif, hingga membuka 24 sesi latihan 8 minggu yang dikalibrasi dengan usia dan kondisi fisiknya.",
    metrics: [
      { val: "8 Tahap", label: "Alur Kelas XII" },
      { val: "PNG 4K", label: "Rapor & Track GPS" },
      { val: "24 Sesi", label: "Periodisasi Mandiri" },
    ],
    highlights: [
      "Pelacakan lari 60m & 1.000m/1.200m dengan Foreground GPS & proteksi anti-mock.",
      "Target Denyut Jantung (BPM) otomatis per sesi lengkap dengan Cek Nadi 15 Detik.",
      "Ruang baca 19 blok interaktif dengan kalkulator IMT/TKJI dan refleksi terhubung ke Guru.",
    ],
    workflowTitle: "Alur Harian Siswa di Mobile",
    workflowSubtitle: "Tersinkronisasi otomatis ke database sekolah",
    workflowSteps: [
      {
        code: "01",
        title: "Daily Readiness Check-Up",
        meta: "Tidur 8,0j · Otot Segar · Hidrasi 2.000 ml",
        status: "Dosis 100%",
      },
      {
        code: "02",
        title: "Eksekusi Timer & Target Nadi",
        meta: "W2 · Sesi 1 · 21 mnt · Target 136–152 BPM",
        status: "Berjalan",
      },
      {
        code: "03",
        title: "Catat RPE & Durasi Aktual",
        meta: "RPE 3/5 (Terkendali Optimal) · 63 AU sRPE",
        status: "Tersimpan",
      },
      {
        code: "04",
        title: "Rapor Capaian & Ekspor 4K",
        meta: "Radar 6 Sumbu + Jejak Lintasan GPS UHD",
        status: "Siap Unduh",
      },
    ],
  },
  guru: {
    eyebrow: "Dashboard Web Guru PJOK",
    title: "Studio Live Lapangan & Koreksi Rubrik Terpadu",
    desc: "Guru PJOK seperti Pak Purwanto memimpin gelombang uji 5 siswa langsung dari lapangan dengan stopwatch server sinkron, mengelola remedial dan penanda Tunda Medis (PAR-Q), serta menilai refleksi dan rancangan FITT dalam satu ruang kerja.",
    metrics: [
      { val: "6 Pos", label: "5 TKJI + Pos 6 IMT" },
      { val: "Skala 1–4", label: "Rubrik 4 Aspek FITT" },
      { val: "Realtime", label: "Sinkron ke HP Siswa" },
    ],
    highlights: [
      "Panggilan gelombang siswa secara live dengan konfirmasi Angkat Tangan dari HP siswa.",
      "Validasi skor murni dan sesi remedial dengan histori percobaan yang tetap terjaga.",
      "Pemantauan jurnal latihan 8 minggu, nilai RPE, dan rekap nilai teori Pre/Post-Test.",
    ],
    workflowTitle: "Studio Live Asesmen Guru",
    workflowSubtitle: "Gelombang aktif kelas XII MIPA 1",
    workflowSteps: [
      {
        code: "01",
        title: "Pilih Pos & Panggil Gelombang",
        meta: "Pos 01 Lari 60m · 5 Siswa Siap di Garis Start",
        status: "Live",
      },
      {
        code: "02",
        title: "Aba-Aba Mulai & Kunci Waktu",
        meta: "Stopwatch Server + Verifikasi Finis GPS",
        status: "Terkunci",
      },
      {
        code: "03",
        title: "Input Antropometri Pos 6 IMT",
        meta: "Otoritas penuh Guru untuk akurasi resep FITT",
        status: "Terverifikasi",
      },
      {
        code: "04",
        title: "Koreksi Refleksi & Rubrik FITT",
        meta: "Analisis · FITT · Pemulihan · Evaluasi (16/16)",
        status: "Dinilai",
      },
    ],
  },
  admin: {
    eyebrow: "Pusat Kendali Kurikulum Sekolah",
    title: "CMS 19 Blok Materi, Bank Soal & Matriks Algoritma",
    desc: "Admin sekolah mengelola struktur rombel kelas, akun Guru & Siswa, bank soal CBT anti-bocor (penilaian via server RPC), serta menyusun modul materi PJOK dengan pratinjau layar HP secara langsung.",
    metrics: [
      { val: "19 Blok", label: "Editor Materi & Impor" },
      { val: "4.800", label: "Baris Algoritma FITT" },
      { val: "RLS", label: "Isolasi Multi-Sekolah" },
    ],
    highlights: [
      "Impor otomatis dokumen Word & PDF kurikulum langsung menjadi blok bacaan interaktif.",
      "Pengaturan terpusat KKM CBT, predikat rapor, aturan readiness, dan tabel norma TKJI.",
      "Pengamanan data nilai siswa berbasis Row-Level Security & trigger anti-manipulasi.",
    ],
    workflowTitle: "Panel Arsitektur Admin",
    workflowSubtitle: "Pengaturan data berdampak langsung ke penilaian",
    workflowSteps: [
      {
        code: "01",
        title: "Editor Blok Materi & Pratinjau HP",
        meta: "Sinkron 1:1 dengan Ruang Baca Flutter Mobile",
        status: "Aktif",
      },
      {
        code: "02",
        title: "Bank Soal Pre-Test & Post-Test",
        meta: "Pemetaan otomatis terhadap kode TP Fase E/F",
        status: "Server RPC",
      },
      {
        code: "03",
        title: "Dataset 4.800 Baris FITT",
        meta: "Putra (2.400) & Putri (2.400) · 4 Fase Periodisasi",
        status: "Tersinkron",
      },
      {
        code: "04",
        title: "Aturan Akademik & Norma TKJI",
        meta: "KKM, Predikat, Readiness & Norma 13–15 / 16–19",
        status: "Dinamis",
      },
    ],
  },
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Bagaimana sistem membedakan kurikulum Kelas X, XI, dan XII?",
    answer:
      "Begitu siswa masuk menggunakan akun rombel yang didaftarkan Guru, aplikasi secara otomatis menyesuaikan alur belajar: Kelas X fokus pada kebugaran kesehatan (Fase E), Kelas XI pada 6 komponen kebugaran keterampilan (Fase F), dan Kelas XII menjalankan siklus penuh 8 tahap mulai dari 5 Pos TKJI hingga Program Mandiri 8 Minggu (24 Sesi).",
  },
  {
    question: "Apakah hasil lari 60m dan 1.200m/1.000m di aplikasi aman dari manipulasi?",
    answer:
      "Ya. Pelacakan GPS berjalan dengan Foreground Service yang memeriksa indikator mock location, kecepatan tidak wajar, serta menyinkronkan waktu mulai langsung dengan stopwatch server Studio Live Guru PJOK. Guru juga memegang otoritas penuh untuk memverifikasi dan mengunci skor lapangan.",
  },
  {
    question: "Bagaimana jika ada siswa yang sedang sakit atau cedera saat tes TKJI?",
    answer:
      "EduFit menyediakan status Tunda Medis (PAR-Q) yang dapat diaktifkan siswa atau Guru. Saat status Tunda Medis aktif, nama siswa ditandai khusus di layar Guru dan siswa tetap dapat membuka jalur teori (Modul Materi, Post-Test, dan Rapor Teori) tanpa dipaksa menjalani ujian fisik berat.",
  },
  {
    question: "Bagaimana 4.800 baris algoritma FITT memilihkan resep untuk setiap siswa?",
    answer:
      "Sistem membaca profil biometrik nyata siswa—jenis kelamin, kategori skor total 5 Pos TKJI, urutan 3 komponen pos terlemah, usia untuk menghitung Target Denyut Jantung (BPM), serta kategori IMT resmi dari Guru—lalu merangkai 24 pertemuan terdeduplikasi dari fase Adaptasi hingga Pemantapan.",
  },
  {
    question: "Apakah Guru bisa mengimpor modul materi dari file Word atau PDF?",
    answer:
      "Bisa. Portal Web Admin menyediakan parser otomatis Word dan PDF yang langsung memecah dokumen ajar menjadi 19 jenis blok bacaan interaktif lengkap dengan pratinjau 1:1 layar HP sebelum dipublikasikan ke siswa.",
  },
];

const STAGE_TWELVE_LIST = [
  { n: 1, l: "Pre-Test" },
  { n: 2, l: "5 Pos TKJI" },
  { n: 3, l: "IMT & Awal" },
  { n: 4, l: "3 Sesi FITT" },
  { n: 5, l: "6 Materi" },
  { n: 6, l: "Revisi FITT" },
  { n: 7, l: "Post-Test" },
  { n: 8, l: "24 Sesi" },
];

export default function LandingPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const heroContainerRef = useRef<HTMLDivElement | null>(null);
  const [showFloatingNav, setShowFloatingNav] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [footerLogoError, setFooterLogoError] = useState(false);

  // 3D Fan-Out App Gallery (`<img>` asli)
  const [appCenterIdx, setAppCenterIdx] = useState<number>(2);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [lightboxScreen, setLightboxScreen] =
    useState<AppScreenShowcaseItem | null>(null);

  // Simulator State (5 Pos TKJI + Usia 13–19 + IMT + Target BPM)
  const [activePreset, setActivePreset] = useState<PresetKey>("ideal");
  const [simGender, setSimGender] = useState<"L" | "P">("L");
  const [simAge, setSimAge] = useState<number>(17);
  const [simWeight, setSimWeight] = useState<number>(62);
  const [simHeight, setSimHeight] = useState<number>(170);
  const [simSprint60, setSimSprint60] = useState<number>(7.5);
  const [simPullHang, setSimPullHang] = useState<number>(16);
  const [simSitUp, setSimSitUp] = useState<number>(36);
  const [simVertJump, setSimVertJump] = useState<number>(66);
  const [simEnduranceSec, setSimEnduranceSec] = useState<number>(225);

  // Kurikulum, Role & FAQ State
  const [selectedCurrGrade, setSelectedCurrGrade] = useState<GradeKey>(12);
  const [selectedUnitIdx, setSelectedUnitIdx] = useState<number>(0);
  const [activeStage12, setActiveStage12] = useState<number>(4);
  const [activeRoleKey, setActiveRoleKey] = useState<RoleKey>("siswa");
  const [activeFaqIdx, setActiveFaqIdx] = useState<number>(0);

  // Legal Modal
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Navbar 100% tersembunyi selama masih di dalam stadion 3D, baru muncul pasca-stadion
  useEffect(() => {
    let lastVisible = false;
    const onScroll = () => {
      const heroEl = heroContainerRef.current;
      if (!heroEl) return;
      const rect = heroEl.getBoundingClientRect();
      const shouldShow = rect.bottom <= 96;
      if (shouldShow !== lastVisible) {
        lastVisible = shouldShow;
        setShowFloatingNav(shouldShow);
        if (!shouldShow) setMobileMenuOpen(false);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const formatEnduranceTime = (totalSec: number): string => {
    const mm = Math.floor(totalSec / 60)
      .toString()
      .padStart(2, "0");
    const ss = Math.floor(totalSec % 60)
      .toString()
      .padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const applyAthletePreset = (
    presetKey: "pemula" | "ideal" | "unggul",
    gender: "L" | "P",
    age: number,
    w: number,
    h: number,
    sprint: number,
    pullHang: number,
    situp: number,
    vjump: number,
    enduranceSec: number
  ) => {
    setActivePreset(presetKey);
    setSimGender(gender);
    setSimAge(age);
    setSimWeight(w);
    setSimHeight(h);
    setSimSprint60(sprint);
    setSimPullHang(pullHang);
    setSimSitUp(situp);
    setSimVertJump(vjump);
    setSimEnduranceSec(enduranceSec);
  };

  const getCardRelativePos = (idx: number): number => {
    const total = APP_SCREENS.length;
    let diff = idx - appCenterIdx;
    if (diff > 2) diff -= total;
    if (diff < -2) diff += total;
    return diff;
  };

  // ==========================================================================
  // KALKULATOR REAL-TIME 5 POS TKJI (13–15 & 16–19 THN) + IMT + TARGET BPM
  // ==========================================================================
  const simResult = useMemo(() => {
    const hm = simHeight / 100;
    const bmi = hm > 0 ? Number((simWeight / (hm * hm)).toFixed(1)) : 0;

    let bmiCategory = "Normal";
    let bmiZoneIdx = 1;
    if (bmi < 17.0) {
      bmiCategory = "Sangat Kurus";
      bmiZoneIdx = 0;
    } else if (bmi < 18.5) {
      bmiCategory = "Kurus";
      bmiZoneIdx = 0;
    } else if (bmi <= 24.9) {
      bmiCategory = "Normal";
      bmiZoneIdx = 1;
    } else if (bmi <= 29.9) {
      bmiCategory = "Overweight";
      bmiZoneIdx = 2;
    } else {
      bmiCategory = "Obesitas";
      bmiZoneIdx = 3;
    }

    let bmiNeedlePct = 42;
    if (bmi < 18.5) {
      bmiNeedlePct = Math.max(
        4,
        Math.min(25, 4 + ((Math.max(14, bmi) - 14) / 4.5) * 21)
      );
    } else if (bmi <= 24.9) {
      bmiNeedlePct = Math.max(25, Math.min(56, 25 + ((bmi - 18.5) / 6.4) * 31));
    } else if (bmi <= 29.9) {
      bmiNeedlePct = Math.max(56, Math.min(80, 56 + ((bmi - 24.9) / 5.0) * 24));
    } else {
      bmiNeedlePct = Math.max(
        80,
        Math.min(96, 80 + ((Math.min(38, bmi) - 29.9) / 8.0) * 16)
      );
    }

    const isMale = simGender === "L";
    const isYounger = simAge <= 15;

    const s1 = isMale
      ? isYounger
        ? simSprint60 <= 7.7
          ? 5
          : simSprint60 <= 8.7
            ? 4
            : simSprint60 <= 9.9
              ? 3
              : simSprint60 <= 11.1
                ? 2
                : 1
        : simSprint60 <= 7.2
          ? 5
          : simSprint60 <= 8.3
            ? 4
            : simSprint60 <= 9.6
              ? 3
              : simSprint60 <= 11.0
                ? 2
                : 1
      : isYounger
        ? simSprint60 <= 8.6
          ? 5
          : simSprint60 <= 9.8
            ? 4
            : simSprint60 <= 11.5
              ? 3
              : simSprint60 <= 13.4
                ? 2
                : 1
        : simSprint60 <= 8.4
          ? 5
          : simSprint60 <= 9.8
            ? 4
            : simSprint60 <= 11.4
              ? 3
              : simSprint60 <= 13.4
                ? 2
                : 1;

    const s2 = isMale
      ? isYounger
        ? simPullHang >= 16
          ? 5
          : simPullHang >= 11
            ? 4
            : simPullHang >= 6
              ? 3
              : simPullHang >= 2
                ? 2
                : 1
        : simPullHang >= 19
          ? 5
          : simPullHang >= 14
            ? 4
            : simPullHang >= 9
              ? 3
              : simPullHang >= 5
                ? 2
                : 1
      : simPullHang >= 41
        ? 5
        : simPullHang >= 22
          ? 4
          : simPullHang >= 10
            ? 3
            : simPullHang >= 3
              ? 2
              : 1;

    const s3 = isMale
      ? isYounger
        ? simSitUp >= 38
          ? 5
          : simSitUp >= 28
            ? 4
            : simSitUp >= 19
              ? 3
              : simSitUp >= 8
                ? 2
                : 1
        : simSitUp >= 41
          ? 5
          : simSitUp >= 30
            ? 4
            : simSitUp >= 21
              ? 3
              : simSitUp >= 10
                ? 2
                : 1
      : isYounger
        ? simSitUp >= 28
          ? 5
          : simSitUp >= 19
            ? 4
            : simSitUp >= 9
              ? 3
              : simSitUp >= 3
                ? 2
                : 1
        : simSitUp >= 28
          ? 5
          : simSitUp >= 20
            ? 4
            : simSitUp >= 10
              ? 3
              : simSitUp >= 3
                ? 2
                : 1;

    const s4 = isMale
      ? isYounger
        ? simVertJump >= 66
          ? 5
          : simVertJump >= 53
            ? 4
            : simVertJump >= 42
              ? 3
              : simVertJump >= 31
                ? 2
                : 1
        : simVertJump >= 73
          ? 5
          : simVertJump >= 60
            ? 4
            : simVertJump >= 50
              ? 3
              : simVertJump >= 39
                ? 2
                : 1
      : isYounger
        ? simVertJump >= 50
          ? 5
          : simVertJump >= 39
            ? 4
            : simVertJump >= 30
              ? 3
              : simVertJump >= 21
                ? 2
                : 1
        : simVertJump >= 50
          ? 5
          : simVertJump >= 39
            ? 4
            : simVertJump >= 31
              ? 3
              : simVertJump >= 23
                ? 2
                : 1;

    const s5 = isMale
      ? isYounger
        ? simEnduranceSec <= 184
          ? 5
          : simEnduranceSec <= 233
            ? 4
            : simEnduranceSec <= 286
              ? 3
              : simEnduranceSec <= 364
                ? 2
                : 1
        : simEnduranceSec <= 194
          ? 5
          : simEnduranceSec <= 265
            ? 4
            : simEnduranceSec <= 312
              ? 3
              : simEnduranceSec <= 393
                ? 2
                : 1
      : isYounger
        ? simEnduranceSec <= 186
          ? 5
          : simEnduranceSec <= 235
            ? 4
            : simEnduranceSec <= 298
              ? 3
              : simEnduranceSec <= 400
                ? 2
                : 1
        : simEnduranceSec <= 232
          ? 5
          : simEnduranceSec <= 296
            ? 4
            : simEnduranceSec <= 358
              ? 3
              : simEnduranceSec <= 443
                ? 2
                : 1;

    const totalTkji = s1 + s2 + s3 + s4 + s5;

    let tkjiCategory = "Kurang Sekali";
    let baseIntensityPct = 47;
    let peakIntensityPct = 61;
    if (totalTkji >= 22) {
      tkjiCategory = "Baik Sekali";
      baseIntensityPct = 81;
      peakIntensityPct = 95;
    } else if (totalTkji >= 18) {
      tkjiCategory = "Baik";
      baseIntensityPct = 73;
      peakIntensityPct = 89;
    } else if (totalTkji >= 14) {
      tkjiCategory = "Sedang";
      baseIntensityPct = 63;
      peakIntensityPct = 79;
    } else if (totalTkji >= 10) {
      tkjiCategory = "Kurang";
      baseIntensityPct = 53;
      peakIntensityPct = 69;
    }

    const rankedComponents = [
      { label: isMale ? "Lari 1.200m" : "Lari 1.000m", score: s5 },
      { label: isMale ? "Pull-Up" : "Gantung Siku", score: s2 },
      { label: "Sit-Up", score: s3 },
      { label: "Loncat Tegak", score: s4 },
      { label: "Lari 60m", score: s1 },
    ].sort((a, b) => a.score - b.score);

    const hrMax = 220 - simAge;
    const minBpm = Math.round(hrMax * ((baseIntensityPct - 4) / 100));
    const maxBpm = Math.round(hrMax * ((baseIntensityPct + 4) / 100));

    const week1DurationMin =
      bmiCategory === "Obesitas"
        ? 19
        : bmiCategory === "Overweight"
          ? 20
          : 22;

    return {
      bmi,
      bmiCategory,
      bmiZoneIdx,
      bmiNeedlePct,
      s1,
      s2,
      s3,
      s4,
      s5,
      scores: [s1, s2, s3, s4, s5],
      totalTkji,
      tkjiCategory,
      weakestLabel: rankedComponents[0].label,
      baseIntensityPct,
      peakIntensityPct,
      hrMax,
      minBpm,
      maxBpm,
      week1DurationMin,
      normGroupLabel: isYounger ? "Norma 13–15 Thn" : "Norma 16–19 Thn",
    };
  }, [
    simGender,
    simAge,
    simWeight,
    simHeight,
    simSprint60,
    simPullHang,
    simSitUp,
    simVertJump,
    simEnduranceSec,
  ]);

  const radarPolygonPoints = useMemo(() => {
    const cx = 110;
    const cy = 110;
    const maxR = 72;
    return simResult.scores
      .map((sc, i) => {
        const angle = (2 * Math.PI * i) / 5 - Math.PI / 2;
        const r = (sc / 5) * maxR;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(
          cy +
          r * Math.sin(angle)
        ).toFixed(1)}`;
      })
      .join(" ");
  }, [simResult.scores]);

  const activeScreen = APP_SCREENS[appCenterIdx] || APP_SCREENS[0];
  const activeCurriculum = CURRICULUM_DATA[selectedCurrGrade];
  const activeUnitObj =
    activeCurriculum.units[selectedUnitIdx] || activeCurriculum.units[0];
  const activeRoleObj = ROLE_SHOWCASE[activeRoleKey];
  const activeFaq = FAQ_ITEMS[activeFaqIdx] || FAQ_ITEMS[0];

  return (
    <div className="edufit-landing-theme min-h-screen bg-[#F5F6F8] dark:bg-[#09090B] text-[#111114] dark:text-white transition-colors duration-300 selection:bg-[#2563EB] selection:text-white">
      {/* ================================================================= */}
      {/* FLOATING GLASSMORPHIC NAVBAR (HILANG 100% SELAMA SCROLL STADION)  */}
      {/* ================================================================= */}
      <header
        className={`fixed inset-x-0 top-3 sm:top-4 z-50 px-3 sm:px-8 transition-all duration-400 ${
          showFloatingNav
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-8 pointer-events-none"
        }`}
      >
        <nav className="max-w-[1160px] mx-auto rounded-full bg-white/88 dark:bg-[#121216]/88 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.11] shadow-2xl shadow-black/10 dark:shadow-black/50 px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center shrink-0 focus:outline-none"
          >
            {!logoError ? (
              <img
                src={
                  isDark ? "/images/logo-putih.png" : "/images/logo-hitam.png"
                }
                alt="EduFit"
                onError={() => setLogoError(true)}
                className="h-9 sm:h-10 w-auto object-contain"
              />
            ) : (
              <span className="text-xl font-bold tracking-tight text-[#111114] dark:text-white">
                EduFit<span className="text-[#2563EB]">.</span>
              </span>
            )}
          </a>

          <div className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#52525B] dark:text-white/75">
            <button
              type="button"
              onClick={() => scrollToSection("aplikasi")}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              Aplikasi Mobile
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("simulasi")}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              Simulasi TKJI
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("ekosistem")}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              Siklus &amp; Peran
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("kurikulum")}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              Kurikulum
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("faq")}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ganti Mode Terang atau Gelap"
              className="w-9 h-9 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] hover:bg-[#E5E7EB] dark:hover:bg-white/[0.14] text-[#111114] dark:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? (
                <IconSun className="w-4 h-4" />
              ) : (
                <IconMoon className="w-4 h-4" />
              )}
            </button>

            <a
              href="/app-release.apk"
              download="EduFit-Mobile.apk"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] hover:bg-[#E5E7EB] dark:hover:bg-white/[0.14] text-[#111114] dark:text-white text-xs font-semibold transition-colors"
            >
              <IconDownload className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>Unduh APK</span>
            </a>

            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
            >
              <span>Masuk Portal</span>
              <IconArrowUpRight className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
              className="lg:hidden w-9 h-9 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] text-[#111114] dark:text-white flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? (
                <IconX className="w-4 h-4" />
              ) : (
                <IconMenu className="w-4 h-4" />
              )}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="lg:hidden mt-2 max-w-[1160px] mx-auto rounded-[24px] bg-white/95 dark:bg-[#141418]/95 backdrop-blur-xl border border-black/[0.07] dark:border-white/[0.10] p-4 shadow-2xl space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => scrollToSection("aplikasi")}
                className="p-3 rounded-2xl bg-[#F5F6F8] dark:bg-white/[0.06] text-left"
              >
                Aplikasi Mobile
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("simulasi")}
                className="p-3 rounded-2xl bg-[#F5F6F8] dark:bg-white/[0.06] text-left"
              >
                Simulasi TKJI
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("ekosistem")}
                className="p-3 rounded-2xl bg-[#F5F6F8] dark:bg-white/[0.06] text-left"
              >
                Siklus &amp; Peran
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("kurikulum")}
                className="p-3 rounded-2xl bg-[#F5F6F8] dark:bg-white/[0.06] text-left"
              >
                Kurikulum X–XII
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <a
                href="/app-release.apk"
                download="EduFit-Mobile.apk"
                className="py-3 rounded-full bg-[#F1F2F5] dark:bg-white/[0.10] text-xs font-semibold text-center"
              >
                Unduh APK
              </a>
              <Link
                href="/login"
                className="py-3 rounded-full bg-[#2563EB] text-white text-xs font-semibold text-center"
              >
                Masuk Portal
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================= */}
      {/* 1. HERO 3D STADION SCROLL-DRIVEN (NAVBAR HIDDEN WHILE INSIDE)     */}
      {/* ================================================================= */}
      <div ref={heroContainerRef}>
        <HeroStadium3D
          isDark={isDark}
          onSkipToContent={() => scrollToSection("aplikasi")}
        />
      </div>

      {/* ================================================================= */}
      {/* 2. GALERI DESAIN APLIKASI MOBILE (5 SLOT <img> 3D FAN-OUT DECK)   */}
      {/* ================================================================= */}
      <section
        id="aplikasi"
        className="relative py-20 sm:py-28 bg-white dark:bg-[#09090B] overflow-x-clip"
      >
        {/* Subtle Architectural Ticker Strip (Nawasena Style) */}
        <div className="border-y border-black/[0.06] dark:border-white/[0.07] py-3.5 mb-14 overflow-hidden">
          <div className="edufit-marquee-track">
            {[
              "5 Pos TKJI Live",
              "Target Denyut Jantung (BPM)",
              "Spektrum IMT 4 Zona",
              "4.800 Resep FITT",
              "Ruang Baca 19 Blok",
              "Rapor & Track GPS 4K",
              "5 Pos TKJI Live",
              "Target Denyut Jantung (BPM)",
              "Spektrum IMT 4 Zona",
              "4.800 Resep FITT",
              "Ruang Baca 19 Blok",
              "Rapor & Track GPS 4K",
            ].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 text-xs font-semibold tracking-wide text-[#52525B] dark:text-white/55 whitespace-nowrap"
              >
                <span>{item}</span>
                <IconArrowUpRight className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
              </span>
            ))}
          </div>
        </div>

        <div className="max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA] mb-2.5">
                Desain Aplikasi EduFit Mobile
              </p>
              <h2 className="text-[30px] sm:text-[44px] lg:text-[50px] font-bold tracking-[-0.035em] leading-[1.06] text-[#111114] dark:text-white">
                Antarmuka Nyata di{" "}
                <span className="text-[#2563EB] dark:text-[#3B82F6] italic">
                  Genggaman Siswa.
                </span>
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <p className="text-sm text-[#52525B] dark:text-white/65 leading-relaxed max-w-md lg:ml-auto">
                Ketuk layar mana saja untuk memutar sorotan, atau ketuk layar
                tengah untuk memperbesar pratinjau antarmuka EduFit Mobile.
              </p>
            </div>
          </div>

          <ArchDivider />

          {/* 5-Screen 3D Perspective Fan-Out Stage (`<img>` asli) */}
          <div className="edufit-app-3d-stage">
            {APP_SCREENS.map((screen, idx) => {
              const relPos = getCardRelativePos(idx);
              const isCenter = relPos === 0;
              const isBroken = imgErrors[screen.id] === true;

              return (
                <article
                  key={screen.id}
                  data-pos={relPos}
                  onClick={() => {
                    if (isCenter) {
                      setLightboxScreen(screen);
                    } else {
                      setAppCenterIdx(idx);
                    }
                  }}
                  className="edufit-app-card-3d group"
                >
                  <div className="relative w-full h-full rounded-[26px] bg-[#111114] p-[7px] border border-black/15 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col">
                    {/* Inner Phone Screen Container */}
                    <div className="relative flex-1 rounded-[20px] overflow-hidden bg-[#0E0E12]">
                      {!isBroken ? (
                        <img
                          src={screen.src}
                          alt={screen.title}
                          loading="lazy"
                          onError={() =>
                            setImgErrors((prev) => ({
                              ...prev,
                              [screen.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#141722] to-[#09090B]">
                          <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/20 text-[#60A5FA] flex items-center justify-center mb-3">
                            <IconSmartphone className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#60A5FA] mb-1">
                            {screen.category}
                          </span>
                          <span className="text-sm font-semibold text-white leading-snug mb-2">
                            {screen.title}
                          </span>
                          <span className="text-[10.5px] text-white/50 break-all px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
                            {screen.fileHint}
                          </span>
                        </div>
                      )}

                      {/* Subtle Bottom Caption Scrim */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex flex-col justify-end p-3.5">
                        <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#60A5FA]">
                          {screen.category}
                        </span>
                        <span className="text-xs font-semibold text-white leading-snug mt-0.5">
                          {screen.title}
                        </span>
                      </div>

                      {isCenter && (
                        <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <IconMaximize className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Active Screen Caption & Carousel Controls */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-5 pt-6 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="text-center sm:text-left max-w-xl">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2563EB] dark:text-[#60A5FA]">
                {activeScreen.category}
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-[#111114] dark:text-white mt-0.5">
                {activeScreen.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#52525B] dark:text-white/65 mt-1 leading-relaxed">
                {activeScreen.description}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                aria-label="Layar sebelumnya"
                onClick={() =>
                  setAppCenterIdx(
                    (prev) =>
                      (prev - 1 + APP_SCREENS.length) % APP_SCREENS.length
                  )
                }
                className="w-10 h-10 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] hover:bg-[#2563EB] hover:text-white text-[#111114] dark:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <IconArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setLightboxScreen(activeScreen)}
                className="px-4 py-2.5 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] hover:bg-[#E5E7EB] dark:hover:bg-white/[0.14] text-xs font-semibold text-[#111114] dark:text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <IconMaximize className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Perbesar Layar</span>
              </button>

              <button
                type="button"
                aria-label="Layar berikutnya"
                onClick={() =>
                  setAppCenterIdx((prev) => (prev + 1) % APP_SCREENS.length)
                }
                className="w-10 h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <IconArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. LABORATORIUM SIMULASI 5 POS TKJI, USIA, IMT & TARGET BPM       */}
      {/* ================================================================= */}
      <div className="bg-white dark:bg-[#09090B]">
        <section
          id="simulasi"
          className="relative rounded-t-[32px] sm:rounded-t-[44px] py-20 sm:py-28 bg-[#F5F6F8] dark:bg-[#0E0E13] border-t border-black/[0.05] dark:border-white/[0.07]"
        >
          <div className="max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA] mb-2.5">
                  Laboratorium Biometrik Interaktif
                </p>
                <h2 className="text-[28px] sm:text-[42px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111114] dark:text-white">
                  Simulasi 5 Pos TKJI,{" "}
                  <span className="text-[#2563EB] dark:text-[#3B82F6] italic">
                    IMT &amp; Target BPM.
                  </span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyAthletePreset(
                      "pemula",
                      "L",
                      15,
                      54,
                      167,
                      9.4,
                      7,
                      22,
                      51,
                      305
                    )
                  }
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activePreset === "pemula"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white dark:bg-white/[0.07] text-[#52525B] dark:text-white/75"
                  }`}
                >
                  Putra 15 Thn
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyAthletePreset(
                      "ideal",
                      "L",
                      17,
                      62,
                      170,
                      7.5,
                      16,
                      36,
                      66,
                      225
                    )
                  }
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activePreset === "ideal"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white dark:bg-white/[0.07] text-[#52525B] dark:text-white/75"
                  }`}
                >
                  Putra 17 Thn (Muhabbi)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyAthletePreset(
                      "unggul",
                      "P",
                      16,
                      51,
                      160,
                      8.1,
                      38,
                      30,
                      53,
                      240
                    )
                  }
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activePreset === "unggul"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white dark:bg-white/[0.07] text-[#52525B] dark:text-white/75"
                  }`}
                >
                  Putri 16 Thn
                </button>
              </div>
            </div>

            <ArchDivider />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Kiri: Kontrol Sliders */}
              <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#16161C] p-5 sm:p-8 flex flex-col justify-between gap-6 shadow-sm dark:shadow-none">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pb-5 border-b border-black/[0.07] dark:border-white/[0.08]">
                  <div className="flex gap-1.5 p-1.5 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27]">
                    {(["L", "P"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setSimGender(g);
                          setActivePreset("kustom");
                        }}
                        className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          simGender === g
                            ? "bg-[#2563EB] text-white"
                            : "text-[#52525B] dark:text-white/65"
                        }`}
                      >
                        {g === "L" ? "Putra (L)" : "Putri (P)"}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] px-4 py-3">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-white/65">
                        Usia ({simResult.normGroupLabel})
                      </span>
                      <span className="font-semibold tabular-nums">
                        {simAge} Thn
                      </span>
                    </div>
                    <input
                      type="range"
                      min={13}
                      max={19}
                      value={simAge}
                      onChange={(e) => {
                        setSimAge(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] px-4 py-3">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-white/65">
                        Berat Badan
                      </span>
                      <span className="font-semibold tabular-nums">
                        {simWeight} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min={35}
                      max={105}
                      value={simWeight}
                      onChange={(e) => {
                        setSimWeight(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] px-4 py-3">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-white/65">
                        Tinggi Badan
                      </span>
                      <span className="font-semibold tabular-nums">
                        {simHeight} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={140}
                      max={195}
                      value={simHeight}
                      onChange={(e) => {
                        setSimHeight(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Pos 1 · Sprint 60m</span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {simSprint60.toFixed(1)}s · {simResult.s1}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={6.5}
                      max={13.5}
                      step={0.1}
                      value={simSprint60}
                      onChange={(e) => {
                        setSimSprint60(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {simGender === "L"
                          ? "Pos 2 · Pull-Up"
                          : "Pos 2 · Gantung Siku"}
                      </span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {simPullHang}
                        {simGender === "L" ? "x" : "s"} · {simResult.s2}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={simGender === "L" ? 25 : 60}
                      value={simPullHang}
                      onChange={(e) => {
                        setSimPullHang(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Pos 3 · Sit-Up 60s</span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {simSitUp}x · {simResult.s3}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={50}
                      value={simSitUp}
                      onChange={(e) => {
                        setSimSitUp(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Pos 4 · Loncat Tegak</span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {simVertJump} cm · {simResult.s4}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      value={simVertJump}
                      onChange={(e) => {
                        setSimVertJump(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>

                  <div className="sm:col-span-2 p-4 rounded-2xl bg-[#F5F6F8] dark:bg-[#1F1F27] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {simGender === "L"
                          ? "Pos 5 · Lari Daya Tahan 1.200m (Putra)"
                          : "Pos 5 · Lari Daya Tahan 1.000m (Putri)"}
                      </span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {formatEnduranceTime(simEnduranceSec)} mnt ·{" "}
                        {simResult.s5}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={160}
                      max={480}
                      step={5}
                      value={simEnduranceSec}
                      onChange={(e) => {
                        setSimEnduranceSec(Number(e.target.value));
                        setActivePreset("kustom");
                      }}
                      className="w-full edufit-landing-slider"
                    />
                  </div>
                </div>
              </div>

              {/* Kanan: Output Radar + IMT 4 Zona + Target BPM */}
              <div className="lg:col-span-5 rounded-[28px] bg-[#0B0B0F] text-white p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-xl">
                <div className="flex items-start justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#60A5FA] block">
                      Hasil Pemetaan TKJI
                    </span>
                    <h3 className="text-xl font-semibold mt-0.5">
                      {simResult.tkjiCategory}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl sm:text-4xl font-light tabular-nums leading-none">
                      {simResult.totalTkji}
                      <span className="text-lg text-white/50">/25</span>
                    </div>
                    <div className="text-[11px] text-white/55 tabular-nums mt-1">
                      IMT {simResult.bmi.toFixed(1)} · {simResult.bmiCategory}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center">
                  <svg
                    viewBox="0 0 220 220"
                    className="w-52 h-52 sm:w-56 sm:h-56 overflow-visible"
                  >
                    {[1, 2, 3, 4, 5].map((lv) => {
                      const r = (lv / 5) * 72;
                      const pts = [0, 1, 2, 3, 4]
                        .map((i) => {
                          const a = (2 * Math.PI * i) / 5 - Math.PI / 2;
                          return `${(110 + r * Math.cos(a)).toFixed(1)},${(
                            110 +
                            r * Math.sin(a)
                          ).toFixed(1)}`;
                        })
                        .join(" ");
                      return (
                        <polygon
                          key={lv}
                          points={pts}
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="1"
                        />
                      );
                    })}

                    <polygon
                      points={radarPolygonPoints}
                      fill="rgba(37, 99, 235, 0.32)"
                      stroke="#60A5FA"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />

                    {[
                      `60m (${simResult.s1})`,
                      `Gantung (${simResult.s2})`,
                      `Sit-Up (${simResult.s3})`,
                      `Loncat (${simResult.s4})`,
                      `Daya (${simResult.s5})`,
                    ].map((lbl, i) => {
                      const a = (2 * Math.PI * i) / 5 - Math.PI / 2;
                      const lx = 110 + 95 * Math.cos(a);
                      const ly = 110 + 95 * Math.sin(a);
                      return (
                        <text
                          key={lbl}
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="rgba(255,255,255,0.82)"
                          fontSize="10"
                          fontWeight="500"
                        >
                          {lbl}
                        </text>
                      );
                    })}
                  </svg>
                </div>

                {/* 4-Zone IMT Spectrum */}
                <div className="space-y-2">
                  <div className="relative h-5 flex items-center">
                    <div
                      className="w-full h-2 rounded-full"
                      style={{
                        background:
                          "linear-gradient(90deg, #38BDF8 0%, #22C55E 36%, #F59E0B 70%, #F43F5E 100%)",
                      }}
                    />
                    <div
                      className="absolute w-2.5 h-4 rounded-sm bg-white border-2 border-[#09090B] transition-all duration-200"
                      style={{ left: `calc(${simResult.bmiNeedlePct}% - 5px)` }}
                    />
                  </div>
                  <div className="grid grid-cols-4 text-[10px] text-white/50">
                    {["Kurus", "Normal", "Gemuk", "Obesitas"].map((z, idx) => (
                      <span
                        key={z}
                        className={`${
                          idx === 0
                            ? "text-left"
                            : idx === 3
                              ? "text-right"
                              : "text-center"
                        } ${
                          idx === simResult.bmiZoneIdx
                            ? "text-white font-semibold"
                            : ""
                        }`}
                      >
                        {z}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-white/[0.06] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/60">Prioritas Terlemah</span>
                    <span className="font-semibold text-[#60A5FA]">
                      {simResult.weakestLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/60">
                      Intensitas 8 Minggu (CSV)
                    </span>
                    <span className="font-semibold tabular-nums">
                      {simResult.baseIntensityPct}% →{" "}
                      {simResult.peakIntensityPct}% ·{" "}
                      {simResult.week1DurationMin} mnt
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/60 flex items-center gap-1.5">
                      <IconHeartPulse className="w-3.5 h-3.5 text-[#FB7185]" />
                      <span>Target Nadi (HRmax {simResult.hrMax})</span>
                    </span>
                    <span className="font-semibold tabular-nums text-[#FB7185]">
                      {simResult.minBpm}–{simResult.maxBpm} BPM
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toast.success(
                      `Profil ${simResult.tkjiCategory} (${simResult.totalTkji}/25)`,
                      {
                        description: `Prioritas ${simResult.weakestLabel} · Target nadi ${simResult.minBpm}–${simResult.maxBpm} BPM · Durasi ${simResult.week1DurationMin} mnt/sesi.`,
                      }
                    );
                  }}
                  className="w-full py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Ringkas Rekomendasi FITT</span>
                  <IconArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* 4. SIKLUS FLYWHEEL 4-PETAL & EKOSISTEM 3 PERAN (NAWASENA DARK GRID) */}
      {/* ================================================================= */}
      <div className="bg-[#F5F6F8] dark:bg-[#0E0E13]">
        <section
          id="ekosistem"
          className="edufit-dark-grid relative rounded-t-[32px] sm:rounded-t-[44px] py-20 sm:py-28 text-white overflow-hidden"
        >
          <div className="edufit-ambient-glow" aria-hidden="true" />
          <div className="edufit-grain" aria-hidden="true" />

          <div className="relative z-10 max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10">
            {/* 4-Petal Connected Flywheel (Adopsi Section 10 Nawasena) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#60A5FA] mb-3">
                  Siklus Terpadu EduFit
                </p>
                <h2 className="text-[32px] sm:text-[46px] font-bold tracking-[-0.035em] leading-[1.06] mb-5">
                  Semua Data Saling{" "}
                  <span className="text-[#3B82F6] italic">Terhubung.</span>
                </h2>
                <p className="text-sm sm:text-[15px] text-white/70 leading-relaxed mb-7 max-w-md">
                  Pengukuran fisik lapangan, perancangan dosis FITT, eksekusi
                  latihan 8 minggu, dan rapor akhir berjalan dalam satu siklus
                  tertutup yang memandu siswa secara presisi.
                </p>

                <a
                  href="/app-release.apk"
                  download="EduFit-Mobile.apk"
                  className="inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full bg-white text-[#111114] text-xs sm:text-[13px] font-semibold hover:bg-[#EFF6FF] transition-colors"
                >
                  <span>Unduh Aplikasi Siswa</span>
                  <span className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center">
                    <IconArrowUpRight className="w-4 h-4" />
                  </span>
                </a>
              </div>

              <div className="lg:col-span-7 flex justify-center">
                <div className="edufit-flywheel-grid">
                  <div className="edufit-flywheel-petal edufit-petal-1">
                    <span className="text-[11px] font-semibold text-white/75 tabular-nums">
                      (01)
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold leading-tight mt-1">
                      Evaluasi 5 Pos TKJI &amp; IMT
                    </h3>
                    <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                      Ukur kecepatan, kekuatan, daya ledak, daya tahan, dan
                      komposisi tubuh resmi.
                    </p>
                  </div>

                  <div className="edufit-flywheel-petal edufit-petal-2">
                    <span className="text-[11px] font-semibold text-white/75 tabular-nums">
                      (02)
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold leading-tight mt-1">
                      Rancangan Program FITT
                    </h3>
                    <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                      Konversi kelemahan teratas menjadi dosis intensitas dan
                      target BPM.
                    </p>
                  </div>

                  <div className="edufit-flywheel-petal edufit-petal-4">
                    <span className="text-[11px] font-semibold text-white/75 tabular-nums">
                      (04)
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold leading-tight mt-1">
                      Rapor 4K &amp; Post-Test
                    </h3>
                    <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                      Ukur gain kognitif dan ekspor poster rapor radar beserta
                      jejak GPS UHD.
                    </p>
                  </div>

                  <div className="edufit-flywheel-petal edufit-petal-3">
                    <span className="text-[11px] font-semibold text-white/75 tabular-nums">
                      (03)
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold leading-tight mt-1">
                      Periodisasi 8 Minggu
                    </h3>
                    <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                      Jalankan 24 sesi latihan, pantau RPE harian, dan cegah
                      kelelahan dini.
                    </p>
                  </div>

                  {/* Directional Flow Arrows */}
                  <span className="edufit-petal-arrow edufit-pa-top">
                    <IconArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="edufit-petal-arrow edufit-pa-right">
                    <IconArrowDown className="w-3.5 h-3.5" />
                  </span>
                  <span className="edufit-petal-arrow edufit-pa-bottom">
                    <IconArrowLeft className="w-3.5 h-3.5" />
                  </span>
                  <span className="edufit-petal-arrow edufit-pa-left">
                    <IconArrowUp className="w-3.5 h-3.5" />
                  </span>

                  {/* Center Brand Hub */}
                  <div className="edufit-flywheel-center">
                    <span className="text-lg sm:text-xl font-bold tracking-tight text-[#111114]">
                      EduFit<span className="text-[#2563EB]">.</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <ArchDivider centerLabel="3 PERAN TERINTEGRASI" />

            {/* Switcher 3 Peran Nyata (Siswa, Guru PJOK, Admin Sekolah) */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <h3 className="text-2xl sm:text-[36px] font-bold tracking-[-0.03em] leading-tight">
                  Satu Ekosistem.{" "}
                  <span className="text-[#60A5FA] italic">
                    Tiga Ruang Kerja.
                  </span>
                </h3>
              </div>

              <div className="inline-flex p-1.5 rounded-full bg-white/[0.06] border border-white/[0.10] self-start lg:self-auto">
                {(
                  [
                    { k: "siswa", l: "Siswa Mobile" },
                    { k: "guru", l: "Guru PJOK" },
                    { k: "admin", l: "Admin Sekolah" },
                  ] as const
                ).map((r) => {
                  const active = activeRoleKey === r.k;
                  return (
                    <button
                      key={r.k}
                      type="button"
                      onClick={() => setActiveRoleKey(r.k)}
                      className={`px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#2563EB] text-white"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      {r.l}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-[28px] bg-white/[0.045] backdrop-blur-md border border-white/[0.09] p-6 sm:p-9 flex flex-col justify-between gap-7">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#60A5FA] block mb-2">
                    {activeRoleObj.eyebrow}
                  </span>
                  <h4 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-white mb-3 leading-snug">
                    {activeRoleObj.title}
                  </h4>
                  <p className="text-sm sm:text-[15px] text-white/70 leading-relaxed mb-7">
                    {activeRoleObj.desc}
                  </p>

                  <div className="space-y-3">
                    {activeRoleObj.highlights.map((h) => (
                      <div
                        key={h}
                        className="flex items-start gap-3 text-sm text-white/90"
                      >
                        <span className="w-5 h-5 mt-0.5 rounded-full bg-[#2563EB]/25 text-[#60A5FA] flex items-center justify-center shrink-0">
                          <IconCheck className="w-3 h-3" />
                        </span>
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-6 border-t border-white/[0.09]">
                  {activeRoleObj.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="p-4 rounded-2xl bg-white/[0.05]"
                    >
                      <span className="text-lg sm:text-2xl font-semibold tabular-nums text-white block">
                        {m.val}
                      </span>
                      <span className="text-[11px] text-white/55 mt-0.5 block">
                        {m.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-[28px] bg-[#121218] border border-white/[0.10] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="pb-4 border-b border-white/10">
                    <h4 className="text-base font-semibold">
                      {activeRoleObj.workflowTitle}
                    </h4>
                    <p className="text-xs text-white/55 mt-0.5">
                      {activeRoleObj.workflowSubtitle}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3">
                    {activeRoleObj.workflowSteps.map((step) => (
                      <div
                        key={step.code}
                        className="p-3.5 rounded-2xl bg-white/[0.04] flex items-center gap-3.5"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#2563EB]/20 text-[#60A5FA] text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                          {step.code}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-white truncate">
                            {step.title}
                          </div>
                          <div className="text-[11px] text-white/55 truncate mt-0.5">
                            {step.meta}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white/[0.08] text-[10.5px] font-medium text-[#60A5FA] shrink-0">
                          {step.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <a
                    href="/app-release.apk"
                    download="EduFit-Mobile.apk"
                    className="py-3 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold text-center transition-colors"
                  >
                    Unduh APK Siswa
                  </a>
                  <Link
                    href="/login"
                    className="py-3 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold text-center transition-colors"
                  >
                    Masuk Portal Web
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* 5. PETA KURIKULUM X–XII + FAQ 2 KOLOM (SEAMLESS ROUNDED TOP)      */}
      {/* ================================================================= */}
      <div className="bg-[#09090D]">
        <section
          id="kurikulum"
          className="rounded-t-[32px] sm:rounded-t-[44px] py-20 sm:py-28 bg-white dark:bg-[#0C0C10]"
        >
          <div className="max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA] mb-2.5">
                  Capaian Pembelajaran Fase E &amp; Fase F
                </p>
                <h2 className="text-[28px] sm:text-[42px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111114] dark:text-white">
                  Peta Kurikulum PJOK{" "}
                  <span className="text-[#2563EB] dark:text-[#3B82F6] italic">
                    Kelas X–XII.
                  </span>
                </h2>
              </div>

              <div className="inline-flex p-1.5 rounded-full bg-[#F5F6F8] dark:bg-[#16161C] self-start lg:self-auto">
                {(
                  [
                    { g: 10, label: "Kelas X" },
                    { g: 11, label: "Kelas XI" },
                    { g: 12, label: "Kelas XII" },
                  ] as const
                ).map((tab) => {
                  const active = selectedCurrGrade === tab.g;
                  return (
                    <button
                      key={tab.g}
                      type="button"
                      onClick={() => {
                        setSelectedCurrGrade(tab.g);
                        setSelectedUnitIdx(0);
                      }}
                      className={`px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#2563EB] text-white"
                          : "text-[#52525B] dark:text-white/65 hover:text-[#111114] dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ArchDivider />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 space-y-2">
                {activeCurriculum.units.map((u, idx) => {
                  const active = selectedUnitIdx === idx;
                  return (
                    <button
                      key={u.num}
                      type="button"
                      onClick={() => setSelectedUnitIdx(idx)}
                      className={`w-full p-4 rounded-[20px] text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        active
                          ? "bg-[#2563EB] text-white shadow-lg shadow-[#2563EB]/20"
                          : "bg-[#F5F6F8] dark:bg-[#16161C] text-[#111114] dark:text-white hover:bg-[#EEF2FF] dark:hover:bg-[#1E1E26]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-white dark:bg-white/[0.08] text-[#2563EB] dark:text-[#60A5FA]"
                          }`}
                        >
                          {u.num}
                        </span>
                        <span className="font-medium text-[13.5px] truncate">
                          {u.title}
                        </span>
                      </div>
                      <IconArrowRight
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-white" : "text-[#8B8B95]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 rounded-[28px] bg-[#F5F6F8] dark:bg-[#16161C] p-6 sm:p-9 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA]">
                      Unit {activeUnitObj.num} · Kelas {selectedCurrGrade} (
                      {activeCurriculum.fase})
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-white dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] text-xs font-semibold">
                      {activeUnitObj.keyMetric}
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-[#111114] dark:text-white mt-6 mb-3 leading-snug">
                    {activeUnitObj.title}
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#52525B] dark:text-white/70 leading-relaxed mb-6">
                    {activeUnitObj.summary}
                  </p>

                  <div className="p-5 rounded-2xl bg-white dark:bg-[#1F1F27]">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA] block mb-1">
                      Target Capaian Siswa
                    </span>
                    <p className="text-sm font-medium text-[#111114] dark:text-white">
                      {activeUnitObj.target}
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#71717A] dark:text-white/50 block mb-3">
                    Alur Berurutan Kelas XII (Klik Tahap)
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {STAGE_TWELVE_LIST.map((st) => {
                      const isDone = st.n <= activeStage12;
                      return (
                        <button
                          key={st.n}
                          type="button"
                          onClick={() => setActiveStage12(st.n)}
                          className={`p-2 rounded-xl text-center transition-all cursor-pointer ${
                            isDone
                              ? "bg-[#2563EB] text-white"
                              : "bg-white dark:bg-[#1F1F27] text-[#52525B] dark:text-white/55"
                          }`}
                        >
                          <span className="text-xs font-semibold tabular-nums block">
                            0{st.n}
                          </span>
                          <span
                            className={`text-[9.5px] font-medium block truncate mt-0.5 ${
                              isDone
                                ? "text-white/90"
                                : "text-[#71717A] dark:text-white/45"
                            }`}
                          >
                            {st.l}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================================= */}
            {/* 6. PANEL FAQ 2 KOLOM (ADOPSI SECTION 12 NAWASENA)             */}
            {/* ============================================================= */}
            <div id="faq" className="mt-24 sm:mt-28">
              <div className="text-center mb-10">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA] mb-2">
                  Pertanyaan Umum
                </p>
                <h2 className="text-[28px] sm:text-[42px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111114] dark:text-white">
                  Hal yang Sering{" "}
                  <span className="text-[#2563EB] dark:text-[#3B82F6] italic">
                    Ditanyakan.
                  </span>
                </h2>
              </div>

              <div className="rounded-[28px] bg-[#0B0B0F] text-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 shadow-2xl">
                <div className="lg:col-span-6 lg:pr-6 lg:border-r lg:border-white/10 space-y-2.5">
                  <div className="text-sm font-semibold text-white/60 mb-4">
                    Daftar Pertanyaan
                  </div>
                  {FAQ_ITEMS.map((item, idx) => {
                    const active = activeFaqIdx === idx;
                    return (
                      <button
                        key={item.question}
                        type="button"
                        onClick={() => setActiveFaqIdx(idx)}
                        className={`w-full text-left px-4 py-3.5 rounded-2xl text-[13.5px] transition-all cursor-pointer border ${
                          active
                            ? "bg-[#2563EB]/18 border-[#3B82F6] text-white font-semibold"
                            : "bg-white/[0.03] border-white/[0.08] text-white/70 hover:text-white hover:border-white/20 font-normal"
                        }`}
                      >
                        {item.question}
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-semibold text-white/60">
                        Jawaban
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-[#60A5FA]">
                        0{activeFaqIdx + 1} / 0{FAQ_ITEMS.length}
                      </span>
                    </div>

                    <div
                      key={activeFaqIdx}
                      className="rounded-2xl bg-white/[0.04] border border-white/[0.09] p-6 sm:p-7 min-h-[210px] flex flex-col justify-between"
                    >
                      <p className="text-sm sm:text-[15.5px] text-white/85 leading-[1.72]">
                        {activeFaq.answer}
                      </p>
                      <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-white/45">
                        <span>EduFit · Dokumentasi Implementasi</span>
                        <span>DAFTAREASY</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* 7. FOOTER + GIANT WATERMARK "edufit." (ADOPSI NAWASENA SECTION 14) */}
      {/* ================================================================= */}
      <footer
        id="download"
        className="relative bg-[#07070A] text-white overflow-hidden"
      >
        <div className="max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10 pt-16 sm:pt-24 pb-12">
          {/* CTA Banner */}
          <div className="rounded-[28px] bg-[#121218] border border-white/[0.09] p-7 sm:p-11 mb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
                Siap Memulai Pengukuran &amp; Evaluasi Digital?
              </h2>
              <p className="text-white/65 text-sm sm:text-[15px] max-w-xl leading-relaxed">
                Unduh installer aplikasi resmi Android untuk Siswa (Kelas X, XI,
                XII) atau masuk ke Portal Web untuk Guru PJOK dan Pengelola
                Sekolah.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 justify-end">
              <a
                href="/app-release.apk"
                download="EduFit-Mobile.apk"
                className="px-6 py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <IconSmartphone className="w-4 h-4 shrink-0" />
                <span>Unduh APK Siswa</span>
              </a>
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Login Guru &amp; Admin</span>
                <IconArrowUpRight className="w-4 h-4 text-[#60A5FA] shrink-0" />
              </Link>
            </div>
          </div>

          {/* Giant Faded Watermark */}
          <div
            className="w-full mb-10 select-none pointer-events-none"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 1200 200"
              className="w-full h-auto"
              fill="none"
            >
              <defs>
                <linearGradient id="edufitWmGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.015" />
                </linearGradient>
              </defs>
              <text
                x="50%"
                y="168"
                textAnchor="middle"
                fill="url(#edufitWmGrad)"
                fontWeight="800"
                fontSize="210"
                letterSpacing="-0.045em"
              >
                edufit.
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.08]">
            <div className="md:col-span-5">
              <div className="mb-4">
                {!footerLogoError ? (
                  <img
                    src="/images/logo-putih.png"
                    alt="EduFit"
                    onError={() => setFooterLogoError(true)}
                    className="h-14 sm:h-16 w-auto object-contain"
                  />
                ) : (
                  <span className="font-bold text-3xl tracking-tight text-white">
                    EduFit<span className="text-[#3B82F6]">.</span>
                  </span>
                )}
              </div>
              <p className="text-sm text-white/60 max-w-sm leading-relaxed mb-5">
                Platform Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)
                dengan integrasi 5 Pos TKJI, pengukuran IMT, dan matriks program
                latihan FITT 8 minggu.
              </p>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.05] text-xs text-white/75">
                <span>Developed by</span>
                <a
                  href="https://instagram.com/daftareasy"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#60A5FA] font-semibold hover:underline"
                >
                  DAFTAREASY
                </a>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#60A5FA] mb-3">
                Navigasi
              </div>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="block text-white/60 hover:text-white cursor-pointer"
              >
                Stadion 3D 5 Pos
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("aplikasi")}
                className="block text-white/60 hover:text-white cursor-pointer"
              >
                Galeri Aplikasi Mobile
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("simulasi")}
                className="block text-white/60 hover:text-white cursor-pointer"
              >
                Simulasi &amp; Radar TKJI
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("ekosistem")}
                className="block text-white/60 hover:text-white cursor-pointer"
              >
                Siklus &amp; 3 Peran
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("kurikulum")}
                className="block text-white/60 hover:text-white cursor-pointer"
              >
                Peta Kurikulum X–XII
              </button>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#60A5FA] mb-3">
                Legal &amp; Kebijakan
              </div>
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="block text-white/60 hover:text-white cursor-pointer text-left"
              >
                Ketentuan Layanan (Terms of Service)
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="block text-white/60 hover:text-white cursor-pointer text-left"
              >
                Kebijakan Privasi &amp; Data Biometrik
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("license")}
                className="block text-white/60 hover:text-white cursor-pointer text-left"
              >
                Lisensi Institusi Sekolah
              </button>
              <a
                href="https://instagram.com/daftareasy"
                target="_blank"
                rel="noreferrer"
                className="block text-white/60 hover:text-[#60A5FA] transition-colors"
              >
                Instagram @daftareasy
              </a>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-white/45 gap-4 text-center sm:text-left">
            <span>
              © 2026 EduFit · Developed by{" "}
              <strong className="text-white/80">DAFTAREASY</strong>.
            </span>
            <div className="flex flex-wrap justify-center gap-5">
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="hover:text-white cursor-pointer"
              >
                Ketentuan Layanan
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="hover:text-white cursor-pointer"
              >
                Privasi
              </button>
              <button
                type="button"
                onClick={() => setLegalModal("license")}
                className="hover:text-white cursor-pointer"
              >
                Lisensi
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* ================================================================= */}
      {/* LIGHTBOX PREVIEW LAYAR APLIKASI (`<img>` FULL ZOOM)               */}
      {/* ================================================================= */}
      {lightboxScreen && (
        <div
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxScreen(null)}
        >
          <div
            className="w-full max-w-[390px] rounded-[28px] bg-[#121216] border border-white/15 overflow-hidden text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-[58vh] min-h-[380px] bg-[#09090B] flex items-center justify-center">
              {!imgErrors[lightboxScreen.id] ? (
                <img
                  src={lightboxScreen.src}
                  alt={lightboxScreen.title}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#60A5FA]">
                    Slot Screenshot Belum Diisi
                  </p>
                  <p className="text-xs text-white/65 break-all">
                    Simpan gambar di {lightboxScreen.fileHint}
                  </p>
                </div>
              )}

              <button
                type="button"
                aria-label="Tutup pratinjau"
                onClick={() => setLightboxScreen(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/65 hover:bg-[#2563EB] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <IconX className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#60A5FA]">
                {lightboxScreen.category}
              </div>
              <h4 className="text-lg font-semibold mt-1">
                {lightboxScreen.title}
              </h4>
              <p className="text-xs sm:text-[13px] text-white/65 mt-1.5 leading-relaxed">
                {lightboxScreen.description}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL LEGAL & KEBIJAKAN DAFTAREASY                                */}
      {/* ================================================================= */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/72 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="bg-white dark:bg-[#141418] text-[#111114] dark:text-white rounded-[28px] max-w-xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              aria-label="Tutup modal"
              className="absolute top-6 right-6 w-9 h-9 rounded-full bg-[#F1F2F5] dark:bg-white/[0.08] flex items-center justify-center cursor-pointer"
            >
              <IconX className="w-4 h-4" />
            </button>

            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563EB] dark:text-[#60A5FA] block mb-1">
              Dokumen Resmi · DAFTAREASY
            </span>
            <h3 className="text-xl sm:text-2xl font-semibold mb-4 pr-10">
              {legalModal === "terms" && "Ketentuan Layanan (Terms of Service)"}
              {legalModal === "privacy" &&
                "Kebijakan Privasi & Data Biometrik"}
              {legalModal === "license" &&
                "Lisensi Kurikulum & Keamanan Sekolah"}
            </h3>

            <div className="space-y-4 text-sm text-[#52525B] dark:text-white/70 leading-relaxed border-t border-black/[0.07] dark:border-white/[0.08] pt-4">
              {legalModal === "terms" && (
                <>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      1. Cakupan Penggunaan Platform:
                    </strong>{" "}
                    EduFit adalah sistem manajemen evaluasi kebugaran jasmani
                    dan pembelajaran PJOK yang dikembangkan oleh{" "}
                    <strong>DAFTAREASY</strong> untuk digunakan oleh Siswa, Guru
                    PJOK, dan Pengelola Sekolah.
                  </p>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      2. Keselamatan Pengukuran Fisik:
                    </strong>{" "}
                    Pelaksanaan ujian lapangan 5 Pos TKJI dan program latihan 8
                    minggu wajib diawasi oleh Guru PJOK dengan mengikuti
                    prosedur pemanasan, tahapan teknik, serta fitur proteksi
                    Tunda Medis (PAR-Q) yang tersedia di dalam sistem.
                  </p>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      3. Hak Kekayaan Intelektual:
                    </strong>{" "}
                    Seluruh desain antarmuka, simulasi 3D, dan mesin perakit
                    algoritma FITT merupakan karya pengembangan{" "}
                    <strong>DAFTAREASY</strong>.
                  </p>
                </>
              )}

              {legalModal === "privacy" && (
                <>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      1. Perlindungan Data Antropometri Siswa:
                    </strong>{" "}
                    Data berat badan, tinggi badan, tanggal lahir, serta capaian
                    5 Pos TKJI hanya digunakan untuk keperluan penghitungan
                    norma akademik PJOK dan perumusan rekomendasi latihan FITT.
                  </p>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      2. Isolasi Akses Pengguna:
                    </strong>{" "}
                    Setiap siswa hanya dapat mengakses rapor dan progres
                    pribadinya sendiri melalui Row-Level Security, sementara
                    Guru PJOK hanya dapat mengelola rombel kelas yang berada di
                    bawah penempatan sekolahnya.
                  </p>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      3. Penyimpanan &amp; Arsip:
                    </strong>{" "}
                    Data rekam jejak akademik disimpan secara terenkripsi dan
                    dikelola oleh masing-masing institusi sekolah mitra bersama
                    tim <strong>DAFTAREASY</strong>.
                  </p>
                </>
              )}

              {legalModal === "license" && (
                <>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      1. Kepatuhan Kurikulum Nasional:
                    </strong>{" "}
                    Instrumen evaluasi kognitif, refleksi materi, dan norma
                    penilaian fisik pada EduFit disusun selaras dengan Capaian
                    Pembelajaran (CP) dan Tujuan Pembelajaran (TP) Fase E dan
                    Fase F.
                  </p>
                  <p>
                    <strong className="text-[#111114] dark:text-white">
                      2. Dukungan Teknis DAFTAREASY:
                    </strong>{" "}
                    Institusi sekolah mitra mendapatkan akses penuh ke Studio
                    Live Asesmen Guru, Penyusun Materi 19 Blok, serta pembaruan
                    berkala aplikasi mobile siswa.
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-black/[0.07] dark:border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-6 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                Mengerti &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}