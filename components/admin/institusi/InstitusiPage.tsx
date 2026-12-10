"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { downloadCsvFile, getAuthBearerHeaders } from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  Download,
  Edit3,
  GraduationCap,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  School,
  Search,
  SlidersHorizontal,
  Trash2,
  UsersRound,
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

interface SchoolRow {
  id: string;
  name: string;
  address?: string | null;
  school_type?: string | null;
  created_at?: string | null;
}

interface TeacherRow {
  id: string;
  full_name: string;
  email: string;
  school_id?: string | null;
  role?: string | null;
  schools?: { name?: string | null } | null;
}

interface ProfileLite {
  id: string;
  school_id?: string | null;
  role?: string | null;
}

interface ClassRow {
  id: string;
  school_id?: string | null;
  guru_id?: string | null;
  grade_level: number;
  name: string;
  class_code?: string | null;
}

interface StudentClassLink {
  student_id: string;
  class_id: string;
}

interface MasterSchoolClassRow {
  id: string;
  school_id: string;
  grade_level: number;
  name: string;
}

export default function InstitusiPage() {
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

  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [allProfiles, setAllProfiles] = useState<ProfileLite[]>([]);
  const [allClasses, setAllClasses] = useState<ClassRow[]>([]);
  const [studentClasses, setStudentClasses] = useState<StudentClassLink[]>([]);
  const [schoolClassesMaster, setSchoolClassesMaster] = useState<
    MasterSchoolClassRow[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const [filterType, setFilterType] = useState<"ALL" | "SMA" | "SMK">("ALL");
  const [filterSchoolId, setFilterSchoolId] = useState<string>("all");
  const [teacherSearch, setTeacherSearch] = useState<string>("");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement>(null);

  // Modal Tambah / Edit Sekolah
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [schoolType, setSchoolType] = useState<"SMA" | "SMK">("SMA");
  const [isSubmittingSchool, setIsSubmittingSchool] = useState(false);

  // Modal Konfirmasi Hapus Sekolah
  const [deleteSchoolTarget, setDeleteSchoolTarget] =
    useState<SchoolRow | null>(null);
  const [isDeletingSchool, setIsDeletingSchool] = useState(false);

  // Modal Registrasi Guru Baru
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSubmittingTeacher, setIsSubmittingTeacher] = useState(false);

  // Modal Kelola Profil, Penempatan & Daftar Kelas Guru
  const [managingTeacher, setManagingTeacher] = useState<TeacherRow | null>(
    null
  );
  const [editTeacherName, setEditTeacherName] = useState("");
  const [editTeacherSchoolId, setEditTeacherSchoolId] = useState<string | null>(
    null
  );
  const [isEditSchoolDropdownOpen, setIsEditSchoolDropdownOpen] =
    useState(false);
  const [isUpdatingTeacher, setIsUpdatingTeacher] = useState(false);

  // Modal Kelola Daftar Kelas/Jurusan Sekolah (school_classes)
  const [managingMasterSchool, setManagingMasterSchool] =
    useState<SchoolRow | null>(null);
  const [masterGradeLevel, setMasterGradeLevel] = useState<number>(10);
  const [masterClassName, setMasterClassName] = useState<string>("");
  const [isSubmittingMasterClass, setIsSubmittingMasterClass] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(e.target as Node)
      ) {
        setIsFilterDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const fetchAllData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      try {
        const [sRes, tRes, pRes, cRes, scLinkRes, scMasterRes] =
          await Promise.all([
            supabase
              .from("schools")
              .select("*")
              .order("created_at", { ascending: false }),
            supabase
              .from("user_profiles")
              .select("*, schools(name)")
              .eq("role", "guru")
              .order("created_at", { ascending: false }),
            supabase.from("user_profiles").select("id, school_id, role"),
            supabase
              .from("classes")
              .select("id, school_id, guru_id, grade_level, name, class_code")
              .order("grade_level", { ascending: true }),
            supabase.from("student_classes").select("student_id, class_id"),
            supabase
              .from("school_classes")
              .select("*")
              .order("grade_level", { ascending: true })
              .order("name", { ascending: true }),
          ]);

        if (sRes.error) throw sRes.error;
        if (tRes.error) throw tRes.error;

        setSchools((sRes.data as SchoolRow[]) || []);
        setTeachers((tRes.data as TeacherRow[]) || []);
        setAllProfiles((pRes.data as ProfileLite[]) || []);
        setAllClasses((cRes.data as ClassRow[]) || []);
        setStudentClasses((scLinkRes.data as StudentClassLink[]) || []);
        setSchoolClassesMaster(
          (scMasterRes.data as MasterSchoolClassRow[]) || []
        );

        const nowStr = new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSyncTime(nowStr);

        if (notifySuccess) {
          triggerDynamicIsland(
            "Data Sekolah & Guru Diperbarui",
            `Pembaruan selesai pukul ${nowStr} WIB.`,
            "success"
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet lalu tekan Muat Ulang.";
        triggerDynamicIsland("Gagal Memuat Data Sekolah", msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [triggerDynamicIsland]
  );

  useEffect(() => {
    fetchAllData(false);
  }, [fetchAllData]);

  const classStudentCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    studentClasses.forEach((sc) => {
      if (sc.class_id) {
        map[sc.class_id] = (map[sc.class_id] || 0) + 1;
      }
    });
    return map;
  }, [studentClasses]);

  const schoolMetricsMap = useMemo(() => {
    const map: Record<
      string,
      { guru: number; siswa: number; classes: number; masterClasses: number }
    > = {};
    schools.forEach((s) => {
      map[s.id] = { guru: 0, siswa: 0, classes: 0, masterClasses: 0 };
    });
    allProfiles.forEach((p) => {
      if (p.school_id && map[p.school_id]) {
        if (String(p.role) === "guru") map[p.school_id].guru += 1;
        else if (String(p.role) === "siswa") map[p.school_id].siswa += 1;
      }
    });
    allClasses.forEach((c) => {
      if (c.school_id && map[c.school_id]) {
        map[c.school_id].classes += 1;
      }
    });
    schoolClassesMaster.forEach((scm) => {
      if (scm.school_id && map[scm.school_id]) {
        map[scm.school_id].masterClasses += 1;
      }
    });
    return map;
  }, [schools, allProfiles, allClasses, schoolClassesMaster]);

  const teacherClassesMap = useMemo(() => {
    const map: Record<string, ClassRow[]> = {};
    allClasses.forEach((c) => {
      if (c.guru_id) {
        if (!map[c.guru_id]) map[c.guru_id] = [];
        map[c.guru_id].push(c);
      }
    });
    return map;
  }, [allClasses]);

  const typeScopedSchools = useMemo(() => {
    return schools.filter(
      (s) =>
        filterType === "ALL" ||
        String(s.school_type || "SMA").toUpperCase() === filterType
    );
  }, [schools, filterType]);

  const visibleSchools = useMemo(() => {
    return typeScopedSchools.filter(
      (s) => filterSchoolId === "all" || s.id === filterSchoolId
    );
  }, [typeScopedSchools, filterSchoolId]);

  const visibleSchoolIds = useMemo(
    () => new Set(visibleSchools.map((s) => s.id)),
    [visibleSchools]
  );

  const scopedSiswaCount = useMemo(
    () =>
      allProfiles.filter(
        (p) =>
          String(p.role) === "siswa" &&
          (filterSchoolId === "all" && filterType === "ALL"
            ? true
            : Boolean(p.school_id && visibleSchoolIds.has(p.school_id)))
      ).length,
    [allProfiles, visibleSchoolIds, filterSchoolId, filterType]
  );

  const scopedClassesCount = useMemo(
    () =>
      allClasses.filter((c) =>
        filterSchoolId === "all" && filterType === "ALL"
          ? true
          : Boolean(c.school_id && visibleSchoolIds.has(c.school_id))
      ).length,
    [allClasses, visibleSchoolIds, filterSchoolId, filterType]
  );

  const scopedMasterClassesCount = useMemo(
    () =>
      schoolClassesMaster.filter((scm) =>
        filterSchoolId === "all" && filterType === "ALL"
          ? true
          : visibleSchoolIds.has(scm.school_id)
      ).length,
    [schoolClassesMaster, visibleSchoolIds, filterSchoolId, filterType]
  );

  const smaCount = useMemo(
    () =>
      visibleSchools.filter(
        (s) => String(s.school_type || "SMA").toUpperCase() === "SMA"
      ).length,
    [visibleSchools]
  );

  const smkCount = useMemo(
    () =>
      visibleSchools.filter(
        (s) => String(s.school_type || "").toUpperCase() === "SMK"
      ).length,
    [visibleSchools]
  );

  const schoolsWithTeacherCount = useMemo(() => {
    return visibleSchools.filter(
      (s) => (schoolMetricsMap[s.id]?.guru || 0) > 0
    ).length;
  }, [visibleSchools, schoolMetricsMap]);

  const schoolReadinessPct = useMemo(() => {
    if (visibleSchools.length === 0) return 0;
    return Math.round((schoolsWithTeacherCount / visibleSchools.length) * 100);
  }, [visibleSchools.length, schoolsWithTeacherCount]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const matchSchool =
        filterSchoolId === "all" || t.school_id === filterSchoolId;
      if (!matchSchool) return false;

      if (filterType !== "ALL") {
        const sch = schools.find((s) => s.id === t.school_id);
        if (
          !sch ||
          String(sch.school_type || "SMA").toUpperCase() !== filterType
        ) {
          return false;
        }
      }

      if (!teacherSearch.trim()) return true;
      const q = teacherSearch.toLowerCase();
      return (
        String(t.full_name || "")
          .toLowerCase()
          .includes(q) ||
        String(t.email || "")
          .toLowerCase()
          .includes(q) ||
        String(t.schools?.name || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [teachers, filterSchoolId, filterType, schools, teacherSearch]);

  const openCreateSchoolModal = () => {
    setEditingSchoolId(null);
    setSchoolName("");
    setSchoolAddress("");
    setSchoolType("SMA");
    setIsSchoolModalOpen(true);
  };

  const openEditSchoolModal = (school: SchoolRow, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSchoolId(school.id);
    setSchoolName(school.name || "");
    setSchoolAddress(school.address || "");
    setSchoolType(
      String(school.school_type || "SMA").toUpperCase() === "SMK"
        ? "SMK"
        : "SMA"
    );
    setIsSchoolModalOpen(true);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingSchool) return;
    setIsSubmittingSchool(true);
    try {
      const payload = {
        name: schoolName.trim(),
        address: schoolAddress.trim(),
        school_type: schoolType,
      };
      if (editingSchoolId) {
        const { error } = await supabase
          .from("schools")
          .update(payload)
          .eq("id", editingSchoolId);
        if (error) throw error;
        triggerDynamicIsland(
          "Data Sekolah Diperbarui",
          `${schoolName.trim()} berhasil disimpan.`,
          "success"
        );
      } else {
        const { error } = await supabase.from("schools").insert([payload]);
        if (error) throw error;
        triggerDynamicIsland(
          "Sekolah Ditambahkan",
          `${schoolName.trim()} telah masuk ke daftar sekolah mitra.`,
          "success"
        );
      }
      await fetchAllData(false);
      setIsSchoolModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menyimpan Sekolah", msg, "error");
    } finally {
      setIsSubmittingSchool(false);
    }
  };

  const handleConfirmDeleteSchool = async () => {
    if (!deleteSchoolTarget?.id || isDeletingSchool) return;
    setIsDeletingSchool(true);
    try {
      const { error } = await supabase
        .from("schools")
        .delete()
        .eq("id", deleteSchoolTarget.id);
      if (error) {
        triggerDynamicIsland(
          "Sekolah Tidak Dapat Dihapus",
          "Sekolah ini masih memiliki kelas atau akun guru/siswa aktif.",
          "error"
        );
      } else {
        const deletedName = deleteSchoolTarget.name;
        if (filterSchoolId === deleteSchoolTarget.id) setFilterSchoolId("all");
        setDeleteSchoolTarget(null);
        triggerDynamicIsland(
          "Sekolah Dihapus",
          `${deletedName} telah dihapus dari daftar mitra.`,
          "info"
        );
        await fetchAllData(false);
      }
    } finally {
      setIsDeletingSchool(false);
    }
  };

  const handleAddMasterClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !managingMasterSchool ||
      !masterClassName.trim() ||
      isSubmittingMasterClass
    ) {
      return;
    }
    setIsSubmittingMasterClass(true);
    try {
      const { error } = await supabase.from("school_classes").insert([
        {
          school_id: managingMasterSchool.id,
          grade_level: masterGradeLevel,
          name: masterClassName.trim(),
        },
      ]);
      if (error) throw error;
      triggerDynamicIsland(
        "Daftar Kelas Ditambahkan",
        `Kelas ${masterGradeLevel} ${masterClassName.trim()} ditambahkan ke ${managingMasterSchool.name}.`,
        "success"
      );
      setMasterClassName("");
      await fetchAllData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Menambah Kelas", msg, "error");
    } finally {
      setIsSubmittingMasterClass(false);
    }
  };

  const handleDeleteMasterClass = async (id: string, name: string) => {
    const { error } = await supabase
      .from("school_classes")
      .delete()
      .eq("id", id);
    if (error) {
      triggerDynamicIsland(
        "Gagal Menghapus Kelas",
        "Periksa koneksi internet lalu coba lagi.",
        "error"
      );
    } else {
      triggerDynamicIsland(
        "Daftar Kelas Dihapus",
        `${name} telah dihapus.`,
        "info"
      );
      fetchAllData(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingTeacher) return;
    if (!selectedSchoolId) {
      triggerDynamicIsland(
        "Sekolah Belum Dipilih",
        "Pilih sekolah tempat guru mengajar terlebih dahulu.",
        "error"
      );
      return;
    }
    if (teacherPassword.length < 6) {
      triggerDynamicIsland(
        "Kata Sandi Terlalu Pendek",
        "Gunakan minimal 6 karakter untuk akun guru.",
        "error"
      );
      return;
    }

    setIsSubmittingTeacher(true);
    try {
      const headers = await getAuthBearerHeaders(supabase);
      const res = await fetch("/api/create-teacher", {
        method: "POST",
        headers,
        body: JSON.stringify({
          email: teacherEmail.trim().toLowerCase(),
          password: teacherPassword,
          full_name: teacherName.trim(),
          school_id: selectedSchoolId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mendaftarkan guru");

      const registeredName = teacherName.trim();
      setIsTeacherModalOpen(false);
      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");
      setSelectedSchoolId(null);

      triggerDynamicIsland(
        "Akun Guru Berhasil Dibuat",
        `${registeredName} sudah bisa masuk ke Portal Guru.`,
        "success"
      );
      await fetchAllData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa alamat email atau koneksi internet.";
      triggerDynamicIsland("Pendaftaran Guru Gagal", msg, "error");
    } finally {
      setIsSubmittingTeacher(false);
    }
  };

  const openManageTeacherModal = (teacher: TeacherRow) => {
    setManagingTeacher(teacher);
    setEditTeacherName(teacher.full_name || "");
    setEditTeacherSchoolId(teacher.school_id || null);
    setIsEditSchoolDropdownOpen(false);
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingTeacher || isUpdatingTeacher) return;
    setIsUpdatingTeacher(true);
    try {
      const { error } = await supabase
        .from("user_profiles")
        .update({
          full_name: editTeacherName.trim(),
          school_id: editTeacherSchoolId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", managingTeacher.id);

      if (error) throw error;
      triggerDynamicIsland(
        "Profil Guru Diperbarui",
        `Perubahan data ${editTeacherName.trim()} telah disimpan.`,
        "success"
      );
      setManagingTeacher(null);
      await fetchAllData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Periksa koneksi internet lalu coba lagi.";
      triggerDynamicIsland("Gagal Memperbarui Guru", msg, "error");
    } finally {
      setIsUpdatingTeacher(false);
    }
  };

  const handleExportInstitusiCSV = () => {
    if (visibleSchools.length === 0) {
      triggerDynamicIsland(
        "Data Kosong",
        "Tidak ada data sekolah untuk diunduh.",
        "error"
      );
      return;
    }
    downloadCsvFile(
      `Data_Sekolah_Mitra_EduFit_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        [
          "Nama Sekolah",
          "Jenjang",
          "Alamat",
          "Jumlah Guru PJOK",
          "Jumlah Siswa",
          "Kelas Aktif",
          "Daftar Jurusan/Kelas",
        ],
        ...visibleSchools.map((s) => {
          const m = schoolMetricsMap[s.id] || {
            guru: 0,
            siswa: 0,
            classes: 0,
            masterClasses: 0,
          };
          return [
            s.name || "",
            s.school_type || "SMA",
            s.address || "",
            m.guru,
            m.siswa,
            m.classes,
            m.masterClasses,
          ];
        }),
      ]
    );
    triggerDynamicIsland(
      "Rekap Sekolah Diunduh",
      `Data ${visibleSchools.length} sekolah mitra siap dibuka di Excel.`,
      "success"
    );
  };

  if (!mounted) return null;

  const activeSchoolObj =
    filterSchoolId === "all"
      ? null
      : schools.find((s) => s.id === filterSchoolId);

  const maxStudentsBar = Math.max(
    1,
    ...typeScopedSchools.map((s) => schoolMetricsMap[s.id]?.siswa || 0)
  );

  const managingTeacherClasses = managingTeacher
    ? teacherClassesMap[managingTeacher.id] || []
    : [];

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
              Sekolah &amp; Tenaga Pendidik
            </span>
            <span className="opacity-40">/</span>
            <span className="inline-flex items-center gap-1.5">
              <School size={13.5} className="text-role-accent shrink-0" />
              <span>
                {activeSchoolObj
                  ? `${activeSchoolObj.name} (${activeSchoolObj.school_type || "SMA"})`
                  : "Jaringan Sekolah Mitra & Akun Guru PJOK"}
              </span>
            </span>
            <span className="opacity-40">/</span>
            <button
              type="button"
              onClick={() => fetchAllData(true)}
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
            Sekolah &amp; <span className="font-semibold">Guru PJOK</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : visibleSchools.length}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Sekolah Mitra
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none text-role-accent">
              {isLoading ? "—" : filteredTeachers.length}
            </div>
            <div className="text-xs font-medium opacity-65 mt-2">
              Guru PJOK
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-3xl sm:text-5xl font-light edufit-tabular tracking-tight leading-none">
              {isLoading ? "—" : scopedSiswaCount}
            </div>
            <div className="text-xs font-medium opacity-60 mt-2">
              Siswa Aktif
            </div>
          </div>
        </div>
      </motion.div>

      {/* ZONA 2: FILTER BAR TERPADU + ANALITIK JARINGAN (ASIMETRIS 8:4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mb-7 relative z-20 items-stretch">
        {/* Kiri (8 Kolom): Filter + Distribusi Populasi Siswa per Sekolah */}
        <motion.section
          {...staggerReveal(1)}
          ref={filterDropdownRef}
          className="xl:col-span-8 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-5 overflow-visible"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75 shrink-0">
                <SlidersHorizontal size={14} className="text-role-accent" />
                <span>Saring:</span>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle shrink-0">
                {(["ALL", "SMA", "SMK"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setFilterType(type);
                      setFilterSchoolId("all");
                    }}
                    className={`py-1.5 px-3 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      filterType === type
                        ? "seg-btn-active font-semibold shadow-2xs"
                        : "seg-btn-idle"
                    }`}
                  >
                    {type === "ALL" ? "Semua" : type}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-xs min-w-0">
                <button
                  type="button"
                  onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                  className="w-full h-9 px-3.5 rounded-full text-xs font-semibold flex items-center justify-between gap-2 edufit-surface-subtle cursor-pointer"
                >
                  <span className="truncate">
                    {activeSchoolObj
                      ? activeSchoolObj.name
                      : `Semua Sekolah (${typeScopedSchools.length})`}
                  </span>
                  <ChevronDown
                    size={15}
                    className={`transition-transform opacity-60 shrink-0 ${
                      isFilterDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isFilterDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: MOBILE_FLUID_EASE }}
                      className="absolute top-full left-0 right-0 mt-2 rounded-[20px] shadow-2xl z-50 overflow-hidden max-h-56 overflow-y-auto no-scrollbar edufit-dropdown-menu"
                    >
                      <div
                        onClick={() => {
                          setFilterSchoolId("all");
                          setIsFilterDropdownOpen(false);
                        }}
                        className={`px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                          filterSchoolId === "all"
                            ? "text-role-accent font-semibold"
                            : ""
                        }`}
                      >
                        Semua Sekolah ({typeScopedSchools.length})
                      </div>
                      {typeScopedSchools.map((sch) => {
                        const m = schoolMetricsMap[sch.id] || {
                          guru: 0,
                          siswa: 0,
                        };
                        return (
                          <div
                            key={sch.id}
                            onClick={() => {
                              setFilterSchoolId(sch.id);
                              setIsFilterDropdownOpen(false);
                            }}
                            className={`px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                              filterSchoolId === sch.id
                                ? "text-role-accent font-semibold"
                                : ""
                            }`}
                          >
                            <span className="truncate">{sch.name}</span>
                            <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                              {m.guru}G · {m.siswa}S
                            </span>
                          </div>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openCreateSchoolModal}
                className="h-9 px-3.5 rounded-full text-xs font-semibold btn-forest-contrast inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Plus size={14} strokeWidth={2.4} /> Tambah Sekolah
              </button>
              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(true)}
                className="h-9 px-3.5 rounded-full text-xs font-semibold btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <GraduationCap size={14} /> Buat Akun Guru
              </button>
              <button
                type="button"
                onClick={handleExportInstitusiCSV}
                className="h-9 px-3.5 rounded-full text-xs font-semibold edufit-surface-subtle inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
              >
                <Download size={13.5} /> CSV
              </button>
            </div>
          </div>

          {/* Grafik Batang Populasi Siswa per Sekolah */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Building2 size={14} className="text-role-accent" />
                <span>Distribusi Siswa per Sekolah Mitra</span>
              </div>
              {filterSchoolId !== "all" ? (
                <button
                  type="button"
                  onClick={() => setFilterSchoolId("all")}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold badge-tint-rose cursor-pointer"
                >
                  Reset Filter Sekolah
                </button>
              ) : (
                <span className="text-xs opacity-65 edufit-tabular">
                  {scopedClassesCount} Kelas Aktif · {scopedMasterClassesCount}{" "}
                  Daftar Jurusan
                </span>
              )}
            </div>

            <div className="h-44 px-3.5 py-3 rounded-2xl bg-[var(--ref-card-subtle)] overflow-x-auto no-scrollbar">
              <div
                className="grid gap-3 items-end h-full"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(
                    1,
                    typeScopedSchools.length
                  )}, minmax(48px, 1fr))`,
                }}
              >
                {typeScopedSchools.length === 0 ? (
                  <div className="col-span-full h-full flex items-center justify-center text-xs opacity-55">
                    Belum ada sekolah mitra terdaftar
                  </div>
                ) : (
                  typeScopedSchools.map((sch, idx) => {
                    const sCount = schoolMetricsMap[sch.id]?.siswa || 0;
                    const gCount = schoolMetricsMap[sch.id]?.guru || 0;
                    const heightPct =
                      sCount <= 0
                        ? 8
                        : Math.max(
                            16,
                            Math.round((sCount / maxStudentsBar) * 100)
                          );
                    const hasFilter = filterSchoolId !== "all";
                    const isSelected = filterSchoolId === sch.id;
                    const shortCode = sch.name
                      .replace(/SMAN|SMKN|SMA|SMK/gi, "")
                      .trim()
                      .split(" ")[0];

                    return (
                      <button
                        key={sch.id}
                        type="button"
                        onClick={() =>
                          setFilterSchoolId(isSelected ? "all" : sch.id)
                        }
                        className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer focus:outline-none min-w-0"
                        title={`${sch.name}: ${sCount} Siswa · ${gCount} Guru`}
                      >
                        <span
                          className={`text-[10.5px] font-semibold edufit-tabular ${
                            isSelected ? "text-role-accent" : "opacity-75"
                          }`}
                        >
                          {sCount}
                        </span>
                        <div className="w-7 flex-1 rounded-xl flex items-end overflow-hidden p-0.5 bg-black/5 dark:bg-white/8">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${heightPct}%` }}
                            transition={{
                              duration: 0.45,
                              ease: MOBILE_FLUID_EASE,
                            }}
                            className={`w-full rounded-lg transition-colors ${
                              isSelected
                                ? "chart-fill-role"
                                : hasFilter
                                ? "bg-black/15 dark:bg-white/15"
                                : "bg-[var(--role-accent-solid)]/45"
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[10.5px] font-medium truncate max-w-full ${
                            isSelected
                              ? "text-role-accent font-semibold"
                              : "opacity-70"
                          }`}
                        >
                          {shortCode || `S${idx + 1}`}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Kanan (4 Kolom): Ringkasan Kesiapan Jaringan */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-role-accent mb-1">
              <Activity size={14} />
              <span>Kesiapan Jaringan Mitra</span>
            </div>
            <h2 className="text-lg font-semibold tracking-tight">
              Cakupan Sekolah &amp; Pendidik
            </h2>
            <p className="text-xs opacity-65 mt-0.5">
              Persentase sekolah mitra yang sudah terhubung dengan akun Guru
              PJOK aktif.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-[var(--ref-card-subtle)] flex items-baseline justify-between gap-2 edufit-tabular">
              <div>
                <span className="text-[11px] opacity-65 block">
                  Sekolah Siap Mengajar
                </span>
                <span className="text-3xl font-semibold text-role-accent">
                  {schoolReadinessPct}%
                </span>
              </div>
              <span className="text-xs font-semibold opacity-75">
                {schoolsWithTeacherCount} / {visibleSchools.length} Sekolah
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 edufit-tabular">
              <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
                <span className="text-[11px] opacity-60 block">
                  Jenjang SMA
                </span>
                <span className="text-xl font-semibold">{smaCount}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--ref-card-subtle)]">
                <span className="text-[11px] opacity-60 block">
                  Jenjang SMK
                </span>
                <span className="text-xl font-semibold text-sky-accent">
                  {smkCount}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs opacity-75 edufit-tabular">
            <span>Kelas Aktif: {scopedClassesCount}</span>
            <span>Master Jurusan: {scopedMasterClassesCount}</span>
          </div>
        </motion.section>
      </div>

      {/* ZONA 3: DAFTAR SEKOLAH MITRA (ROSTER BOARDING STRIP — ANTI-MONOTON) */}
      <div className="mb-8 relative z-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-role-accent mb-0.5">
              Direktori Institusi
            </div>
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Sekolah Terdaftar ({visibleSchools.length})
            </h3>
            <p className="text-xs opacity-65 mt-0.5">
              Ketuk baris sekolah untuk menyaring daftar guru di bawah, atau
              atur daftar jurusan/kelas.
            </p>
          </div>

          {(filterSchoolId !== "all" || filterType !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setFilterSchoolId("all");
                setFilterType("ALL");
              }}
              className="h-9 px-4 rounded-full text-xs font-semibold cursor-pointer btn-role-primary shrink-0 edufit-tactile"
            >
              Tampilkan Semua Sekolah
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-[20px] animate-pulse edufit-surface-subtle"
              />
            ))}
          </div>
        ) : visibleSchools.length === 0 ? (
          <div className="p-10 text-center rounded-[22px] border border-dashed border-hairline opacity-65 text-sm">
            Belum ada sekolah mitra pada pilihan ini.
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleSchools.map((school) => {
              const m = schoolMetricsMap[school.id] || {
                guru: 0,
                siswa: 0,
                classes: 0,
                masterClasses: 0,
              };
              const isSelected = filterSchoolId === school.id;
              const isSmk =
                String(school.school_type || "").toUpperCase() === "SMK";

              return (
                <div
                  key={school.id}
                  onClick={() =>
                    setFilterSchoolId(isSelected ? "all" : school.id)
                  }
                  className={`edufit-roster-strip flex-col lg:flex-row lg:items-center cursor-pointer ${
                    isSmk
                      ? "edufit-grade-11-accent"
                      : "edufit-grade-10-accent"
                  } ${isSelected ? "ring-2 ring-[var(--role-accent-solid)]" : ""}`}
                >
                  {/* Kiri: Identitas Sekolah */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-base font-semibold tracking-tight truncate">
                        {school.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                          isSmk ? "badge-tint-sky" : "badge-tint-role"
                        }`}
                      >
                        {school.school_type || "SMA"}
                      </span>
                      {m.guru === 0 && (
                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold badge-tint-amber">
                          Belum Ada Guru
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs opacity-65">
                      <MapPin size={12.5} className="shrink-0" />
                      <span className="truncate">
                        {school.address || "Alamat belum diisi"}
                      </span>
                    </div>
                  </div>

                  {/* Tengah: 4 Metrik Sejajar */}
                  <div className="grid grid-cols-4 gap-3 sm:gap-5 edufit-tabular w-full lg:w-auto shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-hairline">
                    <div>
                      <span className="text-[10.5px] opacity-60 block">
                        Guru
                      </span>
                      <span className="text-sm sm:text-base font-semibold">
                        {m.guru}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10.5px] opacity-60 block">
                        Siswa
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-role-accent">
                        {m.siswa}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10.5px] opacity-60 block">
                        Rombel
                      </span>
                      <span className="text-sm sm:text-base font-semibold">
                        {m.classes}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10.5px] opacity-60 block">
                        Jurusan
                      </span>
                      <span className="text-sm sm:text-base font-semibold">
                        {m.masterClasses}
                      </span>
                    </div>
                  </div>

                  {/* Kanan: Aksi Cepat */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end lg:self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setManagingMasterSchool(school);
                      }}
                      className="h-8 px-3 rounded-full text-[11px] font-semibold bg-[var(--ref-card-subtle)] hover:bg-[var(--role-accent-soft)] hover:text-role-accent transition-colors cursor-pointer whitespace-nowrap"
                      title="Atur Daftar Jurusan & Kelas"
                    >
                      Daftar Kelas
                    </button>
                    <button
                      type="button"
                      onClick={(e) => openEditSchoolModal(school, e)}
                      className="w-8 h-8 rounded-full flex items-center justify-center bg-[var(--ref-card-subtle)] hover:opacity-80 transition-opacity cursor-pointer"
                      title="Ubah Sekolah"
                    >
                      <Edit3 size={13.5} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteSchoolTarget(school);
                      }}
                      className="w-8 h-8 rounded-full flex items-center justify-center badge-tint-rose hover:opacity-80 transition-opacity cursor-pointer"
                      title="Hapus Sekolah"
                    >
                      <Trash2 size={13.5} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ZONA 4: DAFTAR AKUN GURU PJOK */}
      <section className="rounded-[24px] p-5 sm:p-6 bg-[var(--ref-card-bg)] border border-[var(--ref-border)] relative z-10 overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-end gap-3.5 mb-5 pb-4 border-b border-hairline">
          <div className="min-w-0">
            <div className="flex items-center gap-2 opacity-75 text-xs font-semibold text-role-accent mb-1">
              <UsersRound size={14} className="shrink-0" />
              <span>Daftar Tenaga Pendidik</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Guru PJOK Terdaftar ({filteredTeachers.length})
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Cari nama, email, sekolah..."
                className="w-full pl-10 pr-8 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
              />
              {teacherSearch && (
                <button
                  type="button"
                  onClick={() => setTeacherSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsTeacherModalOpen(true)}
              className="h-10 px-5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary shrink-0 edufit-tactile"
            >
              <Plus size={15} strokeWidth={2.5} /> Buat Akun Guru
            </button>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                <th className="py-3 px-3">Nama Guru</th>
                <th className="py-3 px-3">Alamat Email</th>
                <th className="py-3 px-3">Penempatan Sekolah</th>
                <th className="py-3 px-3 text-center">Kelas Diampu</th>
                <th className="py-3 px-3 text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="text-xs sm:text-sm">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center opacity-55 animate-pulse text-sm"
                  >
                    Memuat daftar guru...
                  </td>
                </tr>
              ) : filteredTeachers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center opacity-55 text-sm"
                  >
                    Belum ada akun guru yang cocok dengan pilihan saat ini.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((t) => {
                  const tClasses = teacherClassesMap[t.id] || [];
                  const hasSchool = Boolean(t.schools?.name);
                  const isHighlightedRow =
                    filterSchoolId !== "all" && t.school_id === filterSchoolId;

                  return (
                    <tr
                      key={t.id}
                      className={`border-b border-hairline transition-colors ${
                        isHighlightedRow
                          ? "crex-table-row-selected"
                          : "hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      }`}
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 bg-[var(--role-accent-soft)] text-role-accent">
                            {(t.full_name || "G").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-sm block">
                              {t.full_name}
                            </span>
                            <span className="text-[11px] opacity-60">
                              Guru PJOK
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs opacity-75">
                        {t.email}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-block ${
                            hasSchool ? "badge-tint-role" : "badge-tint-amber"
                          }`}
                        >
                          {t.schools?.name || "Belum Ditempatkan"}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="px-2.5 py-1 rounded-lg text-xs edufit-tabular font-semibold badge-tint-sky">
                          {tClasses.length} Kelas
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openManageTeacherModal(t)}
                          className="px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
                        >
                          <Edit3 size={13} /> Kelola
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ====================================================================
          MODAL 1: TAMBAH / UBAH SEKOLAH
         ==================================================================== */}
      <AnimatePresence>
        {isSchoolModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsSchoolModalOpen(false)}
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
                onClick={() => setIsSchoolModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Data Sekolah Mitra
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
                {editingSchoolId ? "Ubah Sekolah Mitra" : "Tambah Sekolah Baru"}
              </h2>

              <form onSubmit={handleSaveSchool} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 mb-2 block">
                    Jenjang Sekolah
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {(["SMA", "SMK"] as const).map((type) => {
                      const active = schoolType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setSchoolType(type)}
                          className={`py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? "seg-btn-active shadow-sm"
                              : "seg-btn-idle"
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Nama Resmi Sekolah
                  </label>
                  <input
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    type="text"
                    placeholder="Contoh: SMAN 8 Pekanbaru"
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Alamat Sekolah
                  </label>
                  <textarea
                    required
                    value={schoolAddress}
                    onChange={(e) => setSchoolAddress(e.target.value)}
                    placeholder="Tuliskan alamat lengkap sekolah..."
                    rows={3}
                    className="w-full p-3.5 rounded-[16px] text-xs sm:text-sm focus:outline-none resize-none edufit-surface-subtle"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingSchool}
                  className="w-full h-12 font-semibold text-xs shadow-md cursor-pointer disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  {isSubmittingSchool ? "Menyimpan..." : "Simpan Data Sekolah"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 2: BUAT AKUN GURU BARU (AUTENTIKASI BEARER TOKEN)
         ==================================================================== */}
      <AnimatePresence>
        {isTeacherModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsTeacherModalOpen(false)}
            />

            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Pendaftaran Pendidik Baru
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1.5 pr-8">
                Buat Akun Guru PJOK
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5">
                Akun langsung aktif untuk masuk ke Portal Guru sesuai sekolah
                penempatannya.
              </p>

              <form onSubmit={handleAddTeacher} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    required
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    type="text"
                    placeholder="Contoh: Budi Santoso, S.Pd"
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-medium opacity-70 mb-1.5 block">
                      Alamat Email
                    </label>
                    <input
                      required
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      type="email"
                      placeholder="budi@sekolah.sch.id"
                      className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium opacity-70 mb-1.5 block">
                      Kata Sandi Masuk
                    </label>
                    <input
                      required
                      minLength={6}
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      type="text"
                      placeholder="Minimal 6 karakter"
                      className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                </div>

                <div className="relative">
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Penempatan Sekolah
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {selectedSchoolId
                        ? schools.find((s) => s.id === selectedSchoolId)?.name
                        : "Pilih sekolah penempatan..."}
                    </span>
                    <ChevronDown size={16} className="shrink-0 opacity-60" />
                  </button>

                  <AnimatePresence>
                    {isDropdownOpen && (
                      <motion.ul
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="absolute left-0 right-0 top-full mt-2 rounded-[20px] shadow-2xl z-[150] max-h-52 overflow-y-auto no-scrollbar p-1.5 edufit-dropdown-menu"
                      >
                        {schools.map((school) => (
                          <li
                            key={school.id}
                            onClick={() => {
                              setSelectedSchoolId(school.id);
                              setIsDropdownOpen(false);
                            }}
                            className="px-3.5 py-2.5 rounded-xl cursor-pointer flex justify-between items-center text-xs sm:text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <span className="truncate">{school.name}</span>
                            {selectedSchoolId === school.id && (
                              <Check
                                size={15}
                                className="text-role-accent shrink-0"
                              />
                            )}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingTeacher}
                  className="w-full h-12 mt-1 font-semibold text-xs shadow-md disabled:opacity-50 cursor-pointer btn-role-primary edufit-tactile"
                >
                  {isSubmittingTeacher
                    ? "Mendaftarkan Akun..."
                    : "Buat Akun Guru"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 3: KELOLA PROFIL, PENEMPATAN & DAFTAR KELAS GURU
         ==================================================================== */}
      <AnimatePresence>
        {managingTeacher && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setManagingTeacher(null)}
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
                onClick={() => setManagingTeacher(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10">
                Pengaturan Guru PJOK
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
                Kelola Profil Guru
              </h2>

              <form onSubmit={handleUpdateTeacher} className="space-y-4">
                <div>
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Nama Lengkap Guru
                  </label>
                  <input
                    required
                    type="text"
                    value={editTeacherName}
                    onChange={(e) => setEditTeacherName(e.target.value)}
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-semibold focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div className="relative">
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Penempatan Sekolah
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setIsEditSchoolDropdownOpen(!isEditSchoolDropdownOpen)
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {editTeacherSchoolId
                        ? schools.find((s) => s.id === editTeacherSchoolId)
                            ?.name
                        : "Pilih sekolah penempatan..."}
                    </span>
                    <ChevronDown size={16} className="shrink-0 opacity-60" />
                  </button>

                  <AnimatePresence>
                    {isEditSchoolDropdownOpen && (
                      <motion.ul
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="absolute left-0 right-0 top-full mt-2 rounded-[20px] shadow-2xl z-[150] max-h-52 overflow-y-auto no-scrollbar p-1.5 edufit-dropdown-menu"
                      >
                        {schools.map((school) => (
                          <li
                            key={school.id}
                            onClick={() => {
                              setEditTeacherSchoolId(school.id);
                              setIsEditSchoolDropdownOpen(false);
                            }}
                            className="px-3.5 py-2.5 rounded-xl cursor-pointer flex justify-between items-center text-xs sm:text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <span className="truncate">{school.name}</span>
                            {editTeacherSchoolId === school.id && (
                              <Check
                                size={15}
                                className="text-role-accent shrink-0"
                              />
                            )}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>

                <div className="p-4 rounded-[20px] edufit-surface-subtle space-y-2.5">
                  <span className="text-xs font-semibold text-role-accent flex items-center gap-1.5">
                    <Layers size={13} /> Kelas yang Diampu (
                    {managingTeacherClasses.length})
                  </span>
                  {managingTeacherClasses.length === 0 ? (
                    <p className="text-xs opacity-65">
                      Guru ini belum membuat kelas aktif di Portal Guru.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar">
                      {managingTeacherClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className="px-3 py-2 rounded-[14px] edufit-card-primary !rounded-[14px] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold block truncate">
                              Kelas {cls.grade_level} · {cls.name}
                            </span>
                            {cls.class_code && (
                              <span className="text-[10.5px] edufit-tabular opacity-60">
                                Kode: {cls.class_code}
                              </span>
                            )}
                          </div>
                          <span className="px-2 py-0.5 rounded-lg text-[10.5px] edufit-tabular font-semibold badge-tint-sky shrink-0">
                            {classStudentCountMap[cls.id] || 0} Siswa
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingTeacher}
                  className="w-full h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  {isUpdatingTeacher ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: DAFTAR JURUSAN / KELAS SEKOLAH
         ==================================================================== */}
      <AnimatePresence>
        {managingMasterSchool && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setManagingMasterSchool(null)}
            />

            <motion.div
              initial={{ y: 36, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 28, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.26, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl p-5 sm:p-7 md:p-8 relative z-10 max-h-[92vh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setManagingMasterSchool(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-10 truncate">
                {managingMasterSchool.name}
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-5 pr-8">
                Daftar Jurusan &amp; Kelas
              </h2>

              <form onSubmit={handleAddMasterClass} className="space-y-3.5 mb-5">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                  {[10, 11, 12].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setMasterGradeLevel(g)}
                      className={`py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        masterGradeLevel === g
                          ? "seg-btn-active shadow-sm"
                          : "seg-btn-idle"
                      }`}
                    >
                      Kelas {g}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    required
                    type="text"
                    value={masterClassName}
                    onChange={(e) => setMasterClassName(e.target.value)}
                    placeholder="Contoh: MIPA 1 / IPS 2 / TKJ 1"
                    className="flex-1 min-w-0 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium focus:outline-none edufit-surface-subtle"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingMasterClass}
                    className="h-10 px-5 text-xs font-semibold cursor-pointer disabled:opacity-50 btn-role-primary shrink-0 edufit-tactile"
                  >
                    + Tambah
                  </button>
                </div>
              </form>

              <div className="max-h-60 overflow-y-auto no-scrollbar space-y-2">
                {schoolClassesMaster.filter(
                  (scm) =>
                    scm.school_id === managingMasterSchool.id &&
                    Number(scm.grade_level) === masterGradeLevel
                ).length === 0 ? (
                  <p className="py-6 text-center text-xs opacity-60">
                    Belum ada daftar kelas untuk Kelas {masterGradeLevel}.
                  </p>
                ) : (
                  schoolClassesMaster
                    .filter(
                      (scm) =>
                        scm.school_id === managingMasterSchool.id &&
                        Number(scm.grade_level) === masterGradeLevel
                    )
                    .map((scm) => (
                      <div
                        key={scm.id}
                        className="px-4 py-3 rounded-[16px] flex items-center justify-between gap-2 edufit-surface-subtle"
                      >
                        <span className="font-semibold text-xs sm:text-sm edufit-tabular truncate">
                          Kelas {scm.grade_level} — {scm.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteMasterClass(scm.id, scm.name)
                          }
                          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80 shrink-0 edufit-tactile"
                          title="Hapus Kelas"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 5: KONFIRMASI HAPUS SEKOLAH
         ==================================================================== */}
      <AnimatePresence>
        {deleteSchoolTarget && (
          <div className="edufit-admin-theme fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => !isDeletingSchool && setDeleteSchoolTarget(null)}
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
                  disabled={isDeletingSchool}
                  onClick={() => setDeleteSchoolTarget(null)}
                  className="w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-rose-500 block">
                  {deleteSchoolTarget.school_type || "Sekolah Mitra"}
                </span>
                <h3 className="text-xl font-semibold tracking-tight">
                  Hapus Sekolah Mitra?
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
                  Data <strong>{deleteSchoolTarget.name}</strong> akan dihapus
                  permanen dari daftar sekolah mitra.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isDeletingSchool}
                  onClick={() => setDeleteSchoolTarget(null)}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer edufit-surface-subtle edufit-tactile"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeletingSchool}
                  onClick={handleConfirmDeleteSchool}
                  className="h-12 rounded-full text-xs font-semibold cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-md disabled:opacity-50 edufit-tactile"
                >
                  {isDeletingSchool ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}