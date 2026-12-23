export interface MediaSource {
  src: string;
  fallback: string;
  alt: string;
}

export interface WelcomeSlide {
  badge: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  rightTag: string;
  rightTitle: string;
  rightCaption: string;
  rightMedia: MediaSource;
}

export interface DiscoveryTabItem {
  id: string;
  label: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  media: MediaSource;
}

export interface AppScreenFacilityCard {
  id: "tkji-siswa" | "tkji-guru" | "materi-siswa" | "grafik-pemahaman";
  topRightTag: string;
  pillTag: string;
  title: string;
  caption: string;
  src: string;
  fileHint: string;
  backdrop: MediaSource;
}

export interface TeamCardItem {
  id: string;
  name: string;
  role: string;
  media?: MediaSource;
  isJoinTile?: boolean;
}

export const APK_DOWNLOAD_HREF = "/app-arm64-v8a-release.apk";
export const APK_FILENAME = "EduFit-Mobile.apk";
export const APK_SIZE_LABEL = "±42 MB · Android";

export const COLLAB_AGENCY = {
  name: "daftareasy",
  instagramHandle: "@daftareasy.studio",
  instagramUrl: "https://instagram.com/daftareasy.studio",
};

export const HERO_MEDIA: MediaSource = {
  src: "https://images.unsplash.com/photo-1532444458054-01a7dd3e9fca?auto=format&fit=crop&w=1800&q=85",
  fallback: "/images/intro-card.jpg",
  alt: "Siswa dan atlet berlari di lintasan atletik EduFit",
};

export const WELCOME_LEFT_MEDIA: MediaSource = {
  src: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=1000&q=80",
  fallback: "/images/card-1.jpg",
  alt: "Aktivitas kebugaran jasmani di lapangan terbuka",
};

export const NAV_LINKS = [
  { label: "Tentang", href: "#tentang" },
  { label: "Program", href: "#program" },
  { label: "Layar App", href: "#layar" },
  { label: "Jalur", href: "#jalur" },
];

export const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    badge: "Program Disertasi",
    text: "Selamat datang di EduFit. Mens Sana In Corpore Sano — di dalam tubuh yang sehat terdapat jiwa yang kuat.",
    ctaLabel: "Lihat Program",
    ctaHref: "#program",
    rightTag: "Statistik",
    rightTitle: "Grafik Pemahaman",
    rightCaption:
      "Pantau peningkatan pemahaman siswa dari Pre-Test hingga Post-Test dalam satu layar yang rapi.",
    rightMedia: {
      src: "https://images.unsplash.com/photo-1542144582-1ba00456b5e3?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/card-2.jpg",
      alt: "Lapangan hijau kebugaran jasmani",
    },
  },
  {
    badge: "Fokus Utama",
    text: "Siswa mempelajari materi Penjas secara runtut untuk membangun pemahaman konsep kebugaran yang terukur.",
    ctaLabel: "Jelajahi Layar",
    ctaHref: "#layar",
    rightTag: "Modul Ajar",
    rightTitle: "Kelas X, XI & XII",
    rightCaption:
      "Disusun dari Modul Ajar resmi Purwanto, S.Pd., M.Pd., AIFO-P selaras dengan kurikulum sekolah.",
    rightMedia: {
      src: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/motivate-bg.jpg",
      alt: "Latihan kelenturan dan pemanasan siswa",
    },
  },
  {
    badge: "Bonus Pengayaan",
    text: "Tuntaskan Post-Test untuk membuka bonus program latihan 8 minggu yang dapat dipantau oleh Guru PJOK.",
    ctaLabel: "Lihat Jalur",
    ctaHref: "#jalur",
    rightTag: "Pasca Post-Test",
    rightTitle: "Bonus 8 Minggu",
    rightCaption:
      "Tidak masuk penilaian wajib guru, tetapi mendorong kebiasaan hidup aktif secara berkelanjutan.",
    rightMedia: {
      src: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/card-3.jpg",
      alt: "Lapangan olahraga luar ruang berwarna terracotta",
    },
  },
];

export const DISCOVERY_TABS: DiscoveryTabItem[] = [
  {
    id: "materi",
    label: "Materi Penjas",
    heading: "Materi Kebugaran Terstruktur dari Kelas X hingga XII",
    body: "Berisi konsep daya tahan jantung-paru, kekuatan otot, kelenturan, komposisi tubuh (IMT), serta prinsip latihan FITT yang mudah dipahami.",
    ctaLabel: "Unduh APK",
    ctaHref: APK_DOWNLOAD_HREF,
    media: {
      src: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/motivate-bg.jpg",
      alt: "Latihan kebugaran dan sit-up di ruang terang",
    },
  },
  {
    id: "grafik",
    label: "Evaluasi & Grafik",
    heading: "Grafik Statistik Peningkatan Pemahaman Siswa",
    body: "Skor Pre-Test sebelum belajar dan Post-Test di akhir sesi langsung terpetakan menjadi grafik progres yang transparan bagi siswa maupun guru.",
    ctaLabel: "Lihat Layar",
    ctaHref: "#layar",
    media: {
      src: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/card-1.jpg",
      alt: "Aktivitas kebugaran kelompok di studio terang",
    },
  },
  {
    id: "tkji",
    label: "Tes TKJI & IMT",
    heading: "Pengukuran 5 Pos TKJI & IMT Remaja Terintegrasi",
    body: "Lari 60m, gantung angkat/siku tekuk, baring duduk, loncat tegak, lari daya tahan, dan IMT dipandu serempak dari ponsel siswa dan guru.",
    ctaLabel: "Lihat Jalur",
    ctaHref: "#jalur",
    media: {
      src: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/intro-card.jpg",
      alt: "Lapangan olahraga berwarna terracotta dari atas",
    },
  },
];

export const APP_SCREEN_CARDS: AppScreenFacilityCard[] = [
  {
    id: "tkji-siswa",
    topRightTag: "Layar Siswa",
    pillTag: "TKJI Live",
    title: "Pelaksanaan 5 Pos TKJI di Lapangan",
    caption:
      "Tampilan ponsel siswa saat menjalankan tes lari 60m, gantung, sit-up, loncat tegak, dan lari daya tahan.",
    src: "/images/screens/tkji-siswa.png",
    fileHint: "public/images/screens/tkji-siswa.png",
    backdrop: {
      src: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/intro-card.jpg",
      alt: "Garis start lintasan atletik",
    },
  },
  {
    id: "tkji-guru",
    topRightTag: "Layar Guru",
    pillTag: "Kontrol Guru",
    title: "Panduan & Pencatatan Skor TKJI",
    caption:
      "Antarmuka Guru PJOK untuk memandu gelombang siswa, memvalidasi hasil TKJI, dan mencatat data IMT.",
    src: "/images/screens/tkji-guru.png",
    fileHint: "public/images/screens/tkji-guru.png",
    backdrop: {
      src: "https://images.unsplash.com/photo-1502904550040-7534597429ae?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/about-main.jpg",
      alt: "Pelari di lintasan terracotta tampak atas",
    },
  },
  {
    id: "materi-siswa",
    topRightTag: "Layar Siswa",
    pillTag: "Modul Penjas",
    title: "Ruang Baca Materi Kebugaran",
    caption:
      "Halaman pembelajaran materi Pendidikan Jasmani yang nyaman dibaca di ponsel lengkap dengan panduan gerak.",
    src: "/images/screens/materi-siswa.png",
    fileHint: "public/images/screens/materi-siswa.png",
    backdrop: {
      src: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/motivate-bg.jpg",
      alt: "Peregangan dan pembelajaran kebugaran",
    },
  },
  {
    id: "grafik-pemahaman",
    topRightTag: "Layar Siswa",
    pillTag: "Statistik",
    title: "Grafik Peningkatan Pemahaman",
    caption:
      "Visualisasi kenaikan nilai dari Pre-Test menuju Post-Test agar perkembangan belajar mudah dipantau.",
    src: "/images/screens/grafik-pemahaman.png",
    fileHint: "public/images/screens/grafik-pemahaman.png",
    backdrop: {
      src: "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=900&q=80",
      fallback: "/images/card-1.jpg",
      alt: "Atlet renang biru cerah",
    },
  },
];

export const BENTO_MEDIA = {
  experience: {
    src: "https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1200&q=80",
    fallback: "/images/hero-bg.jpg",
    alt: "Lapangan biru cerah dengan langit bersih",
  },
  attention: {
    src: "https://images.unsplash.com/photo-1542144582-1ba00456b5e3?auto=format&fit=crop&w=900&q=80",
    fallback: "/images/card-1.jpg",
    alt: "Detail garis lapangan olahraga hijau",
  },
  oliveCard: {
    src: "https://images.unsplash.com/photo-1542144582-1ba00456b5e3?auto=format&fit=crop&w=1200&q=80",
    fallback: "/images/card-1.jpg",
    alt: "Permukaan lapangan hijau terang",
  },
  avatars: [
    {
      src: "/images/admin-mentor-portrait.jpg",
      fallback: "/images/avatar-1.jpg",
      alt: "Pak Purwanto",
    },
    {
      src: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=200&q=80",
      fallback: "/images/avatar-2.jpg",
      alt: "Latihan siswa",
    },
    {
      src: "https://images.unsplash.com/photo-1532444458054-01a7dd3e9fca?auto=format&fit=crop&w=200&q=80",
      fallback: "/images/intro-card.jpg",
      alt: "Pelari lintasan",
    },
  ],
};

export const TEAM_CARDS: TeamCardItem[] = [
  {
    id: "purwanto",
    name: "Purwanto, M.Pd.",
    role: "Peneliti & Penyusun Modul",
    media: {
      src: "/images/admin-mentor-portrait.jpg",
      fallback: "/images/admin-mentor-portrait.jpg",
      alt: "Purwanto, S.Pd., M.Pd., AIFO-P",
    },
  },
  {
    id: "guru-pjok",
    name: "Guru PJOK",
    role: "Penguji Lapangan TKJI",
    media: {
      src: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80",
      fallback: "/images/about-main.jpg",
      alt: "Guru mendampingi latihan fisik",
    },
  },
  {
    id: "join",
    name: "Pasang aplikasi EduFit di ponselmu.",
    role: "Unduh APK",
    isJoinTile: true,
  },
  {
    id: "siswa",
    name: "Siswa SMA",
    role: "Peserta Kelas X–XII",
    media: {
      src: "https://images.unsplash.com/photo-1532444458054-01a7dd3e9fca?auto=format&fit=crop&w=800&q=80",
      fallback: "/images/intro-card.jpg",
      alt: "Siswa berlari di lintasan",
    },
  },
  {
    id: "daftareasy",
    name: "daftareasy",
    role: "@daftareasy.studio",
    media: {
      src: "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=800&q=80",
      fallback: "/images/algo-backdrop.jpg",
      alt: "Kolaborasi pengembangan digital daftareasy",
    },
  },
];
