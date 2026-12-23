"use client";

import DynamicIsland, {
  useDynamicIsland,
} from "@/components/shared/DynamicIsland";
import { downloadCsvFile, getAuthBearerHeaders } from "@/lib/edufitRules";
import { supabase } from "@/lib/supabase";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  School,
  Search,
  SlidersHorizontal,
  Trash2,
  Unlock,
  UsersRound,
  X,
} from "lucide-react";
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

interface ClassRow {
  id: string;
  school_id?: string | null;
  guru_id?: string | null;
  grade_level: number;
  name: string;
  class_code?: string | null;
  is_join_locked?: boolean | null;
  created_at?: string | null;
}

interface MasterSchoolClassRow {
  id: string;
  school_id: string;
  grade_level: number;
  name: string;
}

type DeleteTarget =
  | { kind: "school"; item: SchoolRow }
  | { kind: "teacher"; item: TeacherRow }
  | { kind: "class"; item: ClassRow }
  | null;

function generateUniqueClassCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export default function InstitusiPage() {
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

  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [allClasses, setAllClasses] = useState<ClassRow[]>([]);
  const [schoolClassesMaster, setSchoolClassesMaster] = useState<
    MasterSchoolClassRow[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Filter & Navigasi
  const [filterType, setFilterType] = useState<"ALL" | "SMA" | "SMK">("ALL");
  const [filterSchoolId, setFilterSchoolId] = useState<string>("all");
  const [barMetricMode, setBarMetricMode] = useState<"guru" | "jurusan">(
    "guru"
  );
  const [gaugeTab, setGaugeTab] = useState<"guru" | "jurusan">("guru");
  const [directoryTab, setDirectoryTab] = useState<"teachers" | "classes">(
    "teachers"
  );
  const [directorySearch, setDirectorySearch] = useState<string>("");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement>(null);

  // Modal 1: Tambah / Edit Sekolah
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [schoolType, setSchoolType] = useState<"SMA" | "SMK">("SMA");
  const [isSubmittingSchool, setIsSubmittingSchool] = useState(false);

  // Modal 2: Registrasi Guru Baru
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSubmittingTeacher, setIsSubmittingTeacher] = useState(false);

  // Modal 3: Kelola Profil, Email, Reset Sandi & Penempatan Guru
  const [managingTeacher, setManagingTeacher] = useState<TeacherRow | null>(
    null
  );
  const [editTeacherName, setEditTeacherName] = useState("");
  const [editTeacherEmail, setEditTeacherEmail] = useState("");
  const [editTeacherNewPassword, setEditTeacherNewPassword] = useState("");
  const [editTeacherSchoolId, setEditTeacherSchoolId] = useState<string | null>(
    null
  );
  const [isEditSchoolDropdownOpen, setIsEditSchoolDropdownOpen] =
    useState(false);
  const [isUpdatingTeacher, setIsUpdatingTeacher] = useState(false);

  // Modal 4: Kelola Daftar Jurusan / Kelas Master (Full CRUD + Bulk Insert + Inline Edit)
  const [managingMasterSchool, setManagingMasterSchool] =
    useState<SchoolRow | null>(null);
  const [masterGradeLevel, setMasterGradeLevel] = useState<number>(10);
  const [masterClassName, setMasterClassName] = useState<string>("");
  const [isSubmittingMasterClass, setIsSubmittingMasterClass] = useState(false);
  const [editingMasterId, setEditingMasterId] = useState<string | null>(null);
  const [editingMasterName, setEditingMasterName] = useState<string>("");
  const [editingMasterGrade, setEditingMasterGrade] = useState<number>(10);

  // Modal 5: Tambah / Edit Ruang Kelas Aktif (`classes`)
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classForm, setClassForm] = useState({
    school_id: "",
    guru_id: "",
    grade_level: 10,
    name: "",
    class_code: "",
    is_join_locked: false,
  });
  const [classModalDropdown, setClassModalDropdown] = useState<
    "school" | "guru" | null
  >(null);
  const [isSubmittingClass, setIsSubmittingClass] = useState(false);
  const [togglingLockClassId, setTogglingLockClassId] = useState<string | null>(
    null
  );

  // Modal 6: Konfirmasi Hapus Universal (Sekolah / Guru / Ruang Kelas)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(e.target as Node)
      ) {
        setIsFilterDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFilterDropdownOpen(false);
        setClassModalDropdown(null);
        setIsSchoolModalOpen(false);
        setIsTeacherModalOpen(false);
        setManagingTeacher(null);
        setManagingMasterSchool(null);
        setIsClassModalOpen(false);
        if (!isDeleting) setDeleteTarget(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDeleting]);

  const fetchAllData = useCallback(
    async (notifySuccess = false) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const [sRes, tRes, cRes, scMasterRes] = await Promise.all([
          supabase
            .from("schools")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("user_profiles")
            .select("*, schools(name)")
            .eq("role", "guru")
            .order("created_at", { ascending: false }),
          supabase
            .from("classes")
            .select(
              "id, school_id, guru_id, grade_level, name, class_code, is_join_locked, created_at"
            )
            .order("grade_level", { ascending: true })
            .order("created_at", { ascending: false }),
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
        setAllClasses((cRes.data as ClassRow[]) || []);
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
        setFetchError(msg);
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

  // Lookup Maps
  const schoolById = useMemo(() => {
    const map = new Map<string, SchoolRow>();
    schools.forEach((s) => map.set(s.id, s));
    return map;
  }, [schools]);

  const teacherById = useMemo(() => {
    const map = new Map<string, TeacherRow>();
    teachers.forEach((t) => map.set(t.id, t));
    return map;
  }, [teachers]);

  const schoolMetricsMap = useMemo(() => {
    const map: Record<
      string,
      { guru: number; classes: number; masterClasses: number }
    > = {};
    schools.forEach((s) => {
      map[s.id] = { guru: 0, classes: 0, masterClasses: 0 };
    });
    teachers.forEach((t) => {
      if (t.school_id && map[t.school_id]) map[t.school_id].guru += 1;
    });
    allClasses.forEach((c) => {
      if (c.school_id && map[c.school_id]) map[c.school_id].classes += 1;
    });
    schoolClassesMaster.forEach((scm) => {
      if (scm.school_id && map[scm.school_id]) {
        map[scm.school_id].masterClasses += 1;
      }
    });
    return map;
  }, [schools, teachers, allClasses, schoolClassesMaster]);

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

  const filteredClasses = useMemo(() => {
    return allClasses.filter((c) => {
      const matchSchool =
        filterSchoolId === "all" && filterType === "ALL"
          ? true
          : Boolean(c.school_id && visibleSchoolIds.has(c.school_id));
      if (!matchSchool) return false;

      if (!directorySearch.trim()) return true;
      const q = directorySearch.toLowerCase();
      const schName = c.school_id
        ? schoolById.get(c.school_id)?.name || ""
        : "";
      const guruName = c.guru_id
        ? teacherById.get(c.guru_id)?.full_name || ""
        : "";
      return (
        String(c.name || "").toLowerCase().includes(q) ||
        String(c.class_code || "").toLowerCase().includes(q) ||
        schName.toLowerCase().includes(q) ||
        guruName.toLowerCase().includes(q)
      );
    });
  }, [
    allClasses,
    filterSchoolId,
    filterType,
    visibleSchoolIds,
    directorySearch,
    schoolById,
    teacherById,
  ]);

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

  const schoolsWithTeacherCount = useMemo(
    () =>
      visibleSchools.filter((s) => (schoolMetricsMap[s.id]?.guru || 0) > 0)
        .length,
    [visibleSchools, schoolMetricsMap]
  );

  const schoolsWithMasterClassCount = useMemo(
    () =>
      visibleSchools.filter(
        (s) => (schoolMetricsMap[s.id]?.masterClasses || 0) > 0
      ).length,
    [visibleSchools, schoolMetricsMap]
  );

  const schoolReadinessPct = useMemo(() => {
    if (visibleSchools.length === 0) return 0;
    return Math.round((schoolsWithTeacherCount / visibleSchools.length) * 100);
  }, [visibleSchools.length, schoolsWithTeacherCount]);

  const masterClassReadinessPct = useMemo(() => {
    if (visibleSchools.length === 0) return 0;
    return Math.round(
      (schoolsWithMasterClassCount / visibleSchools.length) * 100
    );
  }, [visibleSchools.length, schoolsWithMasterClassCount]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      const matchSchool =
        filterSchoolId === "all" || t.school_id === filterSchoolId;
      if (!matchSchool) return false;

      if (filterType !== "ALL") {
        const sch = t.school_id ? schoolById.get(t.school_id) : null;
        if (
          !sch ||
          String(sch.school_type || "SMA").toUpperCase() !== filterType
        ) {
          return false;
        }
      }

      if (!directorySearch.trim()) return true;
      const q = directorySearch.toLowerCase();
      return (
        String(t.full_name || "").toLowerCase().includes(q) ||
        String(t.email || "").toLowerCase().includes(q) ||
        String(t.schools?.name || "").toLowerCase().includes(q)
      );
    });
  }, [teachers, filterSchoolId, filterType, schoolById, directorySearch]);

  // ========================================================================
  // HANDLERS CRUD SEKOLAH
  // ========================================================================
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

  // ========================================================================
  // HANDLERS CRUD DAFTAR KELAS MASTER (SATUAN, MASSAL KOMA, EDIT INLINE, HAPUS)
  // ========================================================================
  const handleAddMasterClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !managingMasterSchool ||
      !masterClassName.trim() ||
      isSubmittingMasterClass
    ) {
      return;
    }

    const entries = masterClassName
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (entries.length === 0) return;

    setIsSubmittingMasterClass(true);
    try {
      const rows = entries.map((name) => ({
        school_id: managingMasterSchool.id,
        grade_level: masterGradeLevel,
        name,
      }));
      const { error } = await supabase.from("school_classes").insert(rows);
      if (error) throw error;

      triggerDynamicIsland(
        entries.length > 1
          ? `${entries.length} Daftar Kelas Ditambahkan`
          : "Daftar Kelas Ditambahkan",
        `Kelas ${masterGradeLevel} (${entries.join(", ")}) ditambahkan ke ${managingMasterSchool.name}.`,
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

  const handleSaveMasterClassEdit = async () => {
    if (!editingMasterId || !editingMasterName.trim()) return;
    try {
      const { error } = await supabase
        .from("school_classes")
        .update({
          name: editingMasterName.trim(),
          grade_level: editingMasterGrade,
        })
        .eq("id", editingMasterId);
      if (error) throw error;

      setEditingMasterId(null);
      triggerDynamicIsland(
        "Daftar Kelas Diperbarui",
        `Kelas ${editingMasterGrade} — ${editingMasterName.trim()} tersimpan.`,
        "success"
      );
      await fetchAllData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui kelas master.";
      triggerDynamicIsland("Gagal Memperbarui Kelas", msg, "error");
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
      if (editingMasterId === id) setEditingMasterId(null);
      triggerDynamicIsland(
        "Daftar Kelas Dihapus",
        `${name} telah dihapus.`,
        "info"
      );
      fetchAllData(false);
    }
  };

  // ========================================================================
  // HANDLERS CRUD AKUN GURU (CREATE, UPDATE + RESET PASSWORD, DELETE)
  // ========================================================================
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
        `${registeredName} sudah bisa masuk melalui Aplikasi Mobile EduFit.`,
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
    setEditTeacherEmail(teacher.email || "");
    setEditTeacherNewPassword("");
    setEditTeacherSchoolId(teacher.school_id || null);
    setIsEditSchoolDropdownOpen(false);
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingTeacher || isUpdatingTeacher) return;

    if (editTeacherNewPassword && editTeacherNewPassword.length < 6) {
      triggerDynamicIsland(
        "Kata Sandi Terlalu Pendek",
        "Kata sandi baru minimal 6 karakter (atau kosongkan jika tidak diubah).",
        "error"
      );
      return;
    }

    setIsUpdatingTeacher(true);
    try {
      const headers = await getAuthBearerHeaders(supabase);
      const res = await fetch("/api/manage-teacher", {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          teacher_id: managingTeacher.id,
          full_name: editTeacherName.trim(),
          email: editTeacherEmail.trim().toLowerCase(),
          password: editTeacherNewPassword || undefined,
          school_id: editTeacherSchoolId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui akun guru");

      triggerDynamicIsland(
        data.password_reset
          ? "Profil & Sandi Guru Diperbarui"
          : "Profil Guru Diperbarui",
        data.password_reset
          ? `${editTeacherName.trim()} dapat langsung login dengan kata sandi baru.`
          : `Perubahan data ${editTeacherName.trim()} telah disimpan.`,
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

  // ========================================================================
  // HANDLERS CRUD RUANG KELAS AKTIF (`classes`)
  // ========================================================================
  const openCreateClassModal = (prefillTeacher?: TeacherRow) => {
    const defaultSchoolId =
      prefillTeacher?.school_id ||
      (filterSchoolId !== "all" ? filterSchoolId : schools[0]?.id || "");
    const defaultGuruId =
      prefillTeacher?.id ||
      teachers.find((t) => t.school_id === defaultSchoolId)?.id ||
      teachers[0]?.id ||
      "";

    setEditingClassId(null);
    setClassForm({
      school_id: defaultSchoolId,
      guru_id: defaultGuruId,
      grade_level: 10,
      name: "",
      class_code: generateUniqueClassCode(),
      is_join_locked: false,
    });
    setClassModalDropdown(null);
    setIsClassModalOpen(true);
  };

  const openEditClassModal = (cls: ClassRow) => {
    setEditingClassId(cls.id);
    setClassForm({
      school_id: cls.school_id || "",
      guru_id: cls.guru_id || "",
      grade_level: Number(cls.grade_level) || 10,
      name: cls.name || "",
      class_code: cls.class_code || generateUniqueClassCode(),
      is_join_locked: Boolean(cls.is_join_locked),
    });
    setClassModalDropdown(null);
    setIsClassModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingClass) return;

    if (!classForm.school_id) {
      triggerDynamicIsland(
        "Sekolah Belum Dipilih",
        "Pilih sekolah asal ruang kelas terlebih dahulu.",
        "error"
      );
      return;
    }
    if (!classForm.guru_id) {
      triggerDynamicIsland(
        "Guru Pengampu Belum Dipilih",
        "Pilih Guru PJOK pengampu ruang kelas terlebih dahulu.",
        "error"
      );
      return;
    }
    if (!classForm.name.trim()) {
      triggerDynamicIsland(
        "Nama Kelas Kosong",
        "Isi nama ruang kelas terlebih dahulu.",
        "error"
      );
      return;
    }

    setIsSubmittingClass(true);
    try {
      const cleanCode =
        classForm.class_code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") ||
        generateUniqueClassCode();

      const payload = {
        school_id: classForm.school_id,
        guru_id: classForm.guru_id,
        grade_level: Number(classForm.grade_level),
        name: classForm.name.trim(),
        class_code: cleanCode,
        is_join_locked: Boolean(classForm.is_join_locked),
      };

      if (editingClassId) {
        const { error } = await supabase
          .from("classes")
          .update(payload)
          .eq("id", editingClassId);
        if (error) throw error;
        triggerDynamicIsland(
          "Ruang Kelas Diperbarui",
          `Kelas ${payload.grade_level} ${payload.name} (${cleanCode}) tersimpan.`,
          "success"
        );
      } else {
        const { error } = await supabase.from("classes").insert([payload]);
        if (error) throw error;
        triggerDynamicIsland(
          "Ruang Kelas Dibuat",
          `Kode gabung siswa: ${cleanCode}.`,
          "success"
        );
      }

      setIsClassModalOpen(false);
      await fetchAllData(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Kode kelas mungkin sudah digunakan. Coba regenerasi kode.";
      triggerDynamicIsland("Gagal Menyimpan Ruang Kelas", msg, "error");
    } finally {
      setIsSubmittingClass(false);
    }
  };

  const handleToggleClassLock = async (cls: ClassRow) => {
    if (togglingLockClassId) return;
    setTogglingLockClassId(cls.id);
    const nextLocked = !Boolean(cls.is_join_locked);
    try {
      const { error } = await supabase
        .from("classes")
        .update({ is_join_locked: nextLocked })
        .eq("id", cls.id);
      if (error) throw error;

      setAllClasses((prev) =>
        prev.map((c) =>
          c.id === cls.id ? { ...c, is_join_locked: nextLocked } : c
        )
      );
      triggerDynamicIsland(
        nextLocked ? "Akses Gabung Dikunci" : "Akses Gabung Dibuka",
        `${cls.name} (${cls.class_code || "-"}) kini ${
          nextLocked ? "terkunci untuk siswa baru" : "terbuka untuk siswa bergabung"
        }.`,
        "info"
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengubah status kunci kelas.";
      triggerDynamicIsland("Gagal Mengubah Kunci", msg, "error");
    } finally {
      setTogglingLockClassId(null);
    }
  };

  const handleCopyClassCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      triggerDynamicIsland(
        "Kode Kelas Disalin",
        `Kode ${code} siap dibagikan ke siswa.`,
        "success"
      );
    } catch {
      triggerDynamicIsland("Kode Kelas", `Salin manual kode: ${code}`, "info");
    }
  };

  // ========================================================================
  // HANDLER KONFIRMASI HAPUS UNIVERSAL (SEKOLAH / GURU / RUANG KELAS)
  // ========================================================================
  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.kind === "school") {
        const target = deleteTarget.item;
        const { error } = await supabase
          .from("schools")
          .delete()
          .eq("id", target.id);
        if (error) {
          throw new Error(
            "Sekolah ini masih memiliki kelas atau akun guru aktif."
          );
        }
        if (filterSchoolId === target.id) setFilterSchoolId("all");
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Sekolah Dihapus",
          `${target.name} telah dihapus dari daftar mitra.`,
          "info"
        );
        await fetchAllData(false);
      } else if (deleteTarget.kind === "teacher") {
        const target = deleteTarget.item;
        const headers = await getAuthBearerHeaders(supabase);
        const res = await fetch("/api/manage-teacher", {
          method: "DELETE",
          headers,
          body: JSON.stringify({ teacher_id: target.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal menghapus akun guru");

        if (managingTeacher?.id === target.id) setManagingTeacher(null);
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Akun Guru Dihapus",
          `${target.full_name} berhasil dihapus permanen.`,
          "info"
        );
        await fetchAllData(false);
      } else if (deleteTarget.kind === "class") {
        const target = deleteTarget.item;
        const { error } = await supabase
          .from("classes")
          .delete()
          .eq("id", target.id);
        if (error) {
          throw new Error(
            "Ruang kelas masih terhubung dengan data siswa atau sesi live."
          );
        }
        setDeleteTarget(null);
        triggerDynamicIsland(
          "Ruang Kelas Dihapus",
          `Kelas ${target.grade_level} · ${target.name} telah dihapus.`,
          "info"
        );
        await fetchAllData(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal menghapus data. Periksa keterkaitan data terlebih dahulu.";
      triggerDynamicIsland("Tidak Dapat Menghapus", msg, "error");
    } finally {
      setIsDeleting(false);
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
          "Daftar Jurusan/Kelas",
          "Ruang Kelas Aktif",
        ],
        ...visibleSchools.map((s) => {
          const m = schoolMetricsMap[s.id] || {
            guru: 0,
            classes: 0,
            masterClasses: 0,
          };
          return [
            s.name || "",
            s.school_type || "SMA",
            s.address || "",
            m.guru,
            m.masterClasses,
            m.classes,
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
    filterSchoolId === "all" ? null : schoolById.get(filterSchoolId) || null;

  const maxSchoolBarVal = Math.max(
    1,
    ...typeScopedSchools.map((s) =>
      barMetricMode === "guru"
        ? schoolMetricsMap[s.id]?.guru || 0
        : schoolMetricsMap[s.id]?.masterClasses || 0
    )
  );

  const activeGaugePct =
    gaugeTab === "guru" ? schoolReadinessPct : masterClassReadinessPct;
  const gaugeRadius = 50;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, activeGaugePct)) / 100) * gaugeCircumference;

  const managingTeacherClasses = managingTeacher
    ? teacherClassesMap[managingTeacher.id] || []
    : [];

  const classModalTeachers = classForm.school_id
    ? teachers.filter((t) => t.school_id === classForm.school_id)
    : teachers;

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
          ZONA 1: COMMAND HEADER & 3 KPI UTAMA (RALLYO CLUB EDITORIAL)
         ==================================================================== */}
      <motion.div
        {...staggerReveal(0)}
        className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-5 sm:gap-7 pb-6 mb-6 border-b border-hairline relative z-10"
      >
        <div className="max-w-3xl min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-3">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border-strong)] bg-[var(--ref-card-solid)]/80 px-3 py-1 text-[11px] font-medium">
              Sekolah &amp; Tenaga Pendidik
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] px-3 py-1 text-[11px] text-[var(--ref-text-secondary)] min-w-0">
              <School size={12.5} className="text-role-accent shrink-0" />
              <span className="truncate">
                {activeSchoolObj
                  ? `${activeSchoolObj.name} (${activeSchoolObj.school_type || "SMA"})`
                  : "Jaringan Sekolah Mitra, Guru PJOK & Ruang Kelas"}
              </span>
            </span>
            <button
              type="button"
              onClick={() => fetchAllData(true)}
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
            Sekolah &amp;{" "}
            <span className="text-role-accent">Guru PJOK</span>
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 min-[375px]:gap-5 sm:flex sm:gap-10 md:gap-12 items-start sm:items-baseline w-full xl:w-auto shrink-0">
          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading ? "—" : visibleSchools.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Sekolah Mitra
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-[#c76d45] dark:text-[#df865e]">
              {isLoading ? "—" : filteredTeachers.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-65 mt-2 truncate">
              Guru PJOK
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-2xl min-[375px]:text-3xl sm:text-5xl font-medium edufit-tabular tracking-[-0.035em] leading-none text-role-accent">
              {isLoading ? "—" : filteredClasses.length}
            </div>
            <div className="text-[11px] sm:text-xs font-medium opacity-60 mt-2 truncate">
              Ruang Kelas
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
                Data Sekolah &amp; Guru Gagal Dimuat
              </p>
              <p className="text-xs opacity-85 mt-0.5 break-words">
                {fetchError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAllData(true)}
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
            <span className="truncate">Jenjang Mitra</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              {filterType === "ALL" ? "SMA & SMK" : filterType}
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 flex items-center justify-between gap-2 telemetry-bar-primary">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight truncate">
              {isLoading ? "—" : `${smaCount} SMA · ${smkCount} SMK`}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-[11px] font-medium text-[#f6c8a8] shrink-0">
              Aktif
            </span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1.5 min-w-0">
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Sekolah Berguru</span>
            <span className="edufit-tabular text-[#c76d45] dark:text-[#df865e] font-semibold shrink-0">
              Akses Mobile
            </span>
          </div>
          <div
            style={SWOOSH_BG_STYLE}
            className="min-h-[58px] py-3 px-4 sm:px-5 rounded-[20px] bg-[#c76d45] text-white flex items-center justify-between gap-2 shadow-sm"
          >
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading
                ? "—"
                : `${schoolsWithTeacherCount}/${visibleSchools.length}`}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-black/25 border border-white/25 text-[11px] font-medium shrink-0 edufit-tabular">
              {isLoading ? "—" : `${schoolReadinessPct}%`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDirectoryTab("classes")}
          className="lg:col-span-4 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Daftar Jurusan &amp; Ruang Kelas</span>
            <span className="edufit-tabular text-role-accent font-semibold shrink-0">
              Kelola Kelas
            </span>
          </div>
          <div className="min-h-[58px] py-3 px-4 sm:px-5 relative overflow-hidden flex items-center justify-between gap-2 telemetry-bar-striped">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight relative z-10">
              {isLoading ? "—" : `${scopedMasterClassesCount} Master`}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#2c705c] text-white relative z-10 shrink-0 edufit-tabular">
              {isLoading ? "—" : `${filteredClasses.length} Ruang Aktif`}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsTeacherModalOpen(true)}
          className="lg:col-span-2 space-y-1.5 text-left cursor-pointer group min-w-0 edufit-tactile"
        >
          <div className="flex justify-between items-center gap-2 text-xs font-medium opacity-75 px-1">
            <span className="truncate">Akun Pendidik</span>
            <span className="text-role-accent font-semibold shrink-0">
              + Baru
            </span>
          </div>
          <div className="min-h-[58px] py-3 pl-4 pr-3 flex items-center justify-between gap-2 edufit-card-primary !rounded-[20px]">
            <span className="text-lg sm:text-xl font-medium edufit-tabular tracking-tight">
              {isLoading ? "—" : filteredTeachers.length}
            </span>
            <span className="w-8 h-8 rounded-full bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] group-hover:bg-[#2c705c] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
              <GraduationCap size={14.5} />
            </span>
          </div>
        </button>
      </motion.div>

      {/* ====================================================================
          ZONA 3: TRIO BENTO 3 KOLOM SEJAJAR
         ==================================================================== */}
      <div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 mb-8 relative z-20 items-stretch"
        ref={filterDropdownRef}
      >
        {/* BENTO 1: KENDALI INSTITUSI & FILTER */}
        <motion.section
          {...staggerReveal(2)}
          className="xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-visible min-w-0"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px]">
                <SlidersHorizontal size={12.5} className="text-role-accent" />
                <span>Saring Institusi</span>
              </span>
              <button
                type="button"
                onClick={handleExportInstitusiCSV}
                disabled={isLoading || visibleSchools.length === 0}
                className="px-3 py-1 rounded-full text-[11px] font-medium badge-tint-role inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 edufit-tactile"
              >
                <Download size={12} /> Unduh CSV
              </button>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
                Kelola Sekolah &amp; Guru
              </h2>
              <p className="text-xs sm:text-[13px] opacity-65 mt-1 leading-relaxed">
                Daftarkan sekolah mitra, kelola jurusan master, buat atau reset
                akun Guru PJOK, serta atur ruang kelas aktif.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-full edufit-surface-subtle">
              {(["ALL", "SMA", "SMK"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setFilterType(type);
                    setFilterSchoolId("all");
                  }}
                  className={`py-2 px-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    filterType === type
                      ? "seg-btn-active font-semibold shadow-2xs"
                      : "seg-btn-idle"
                  }`}
                >
                  {type === "ALL" ? "Semua" : type}
                </button>
              ))}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={isFilterDropdownOpen}
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                className={`w-full py-2.5 text-sm sm:text-base font-medium cursor-pointer flex items-center justify-between gap-2 text-left edufit-underline-select ${
                  isFilterDropdownOpen ? "edufit-underline-select-active" : ""
                }`}
              >
                <span className="truncate">
                  {activeSchoolObj
                    ? activeSchoolObj.name
                    : `Semua Sekolah (${typeScopedSchools.length})`}
                </span>
                <ChevronDown
                  size={17}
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
                    <button
                      type="button"
                      onClick={() => {
                        setFilterSchoolId("all");
                        setIsFilterDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 ${
                        filterSchoolId === "all"
                          ? "text-role-accent font-semibold"
                          : ""
                      }`}
                    >
                      Semua Sekolah ({typeScopedSchools.length})
                    </button>
                    {typeScopedSchools.map((sch) => {
                      const m = schoolMetricsMap[sch.id] || {
                        guru: 0,
                        masterClasses: 0,
                      };
                      return (
                        <button
                          key={sch.id}
                          type="button"
                          onClick={() => {
                            setFilterSchoolId(sch.id);
                            setIsFilterDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer flex items-center justify-between gap-2 hover:bg-black/5 dark:hover:bg-white/5 ${
                            filterSchoolId === sch.id
                              ? "text-role-accent font-semibold"
                              : ""
                          }`}
                        >
                          <span className="truncate">{sch.name}</span>
                          <span className="edufit-tabular text-[11px] opacity-60 shrink-0">
                            {m.guru}G · {m.masterClasses}K
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={openCreateSchoolModal}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-forest-contrast inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Plus size={14} strokeWidth={2.3} className="shrink-0" />
                <span className="truncate">Sekolah</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsTeacherModalOpen(true)}
              className="group h-11 pl-4 pr-1.5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center justify-between gap-2 cursor-pointer edufit-tactile"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <GraduationCap size={14} className="shrink-0" />
                <span className="truncate">Akun Guru</span>
              </span>
              <span className="w-7 h-7 rounded-full bg-white text-[#2c705c] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12">
                <ArrowUpRight size={13} strokeWidth={2.1} />
              </span>
            </button>
          </div>
        </motion.section>

        {/* BENTO 2: SEBARAN GURU & JURUSAN PER SEKOLAH */}
        <motion.section
          {...staggerReveal(3)}
          className="xl:col-span-4 edufit-card-secondary p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] text-[11px] font-medium min-w-0">
              <BarChart3 size={13} className="text-[#c76d45] shrink-0" />
              <span className="truncate">Sebaran per Sekolah</span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--ref-card-solid)] border border-hairline shrink-0">
              {(
                [
                  { key: "guru", label: "Guru" },
                  { key: "jurusan", label: "Kelas" },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setBarMetricMode(m.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    barMetricMode === m.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-medium edufit-tabular tracking-[-0.035em] leading-none">
              {isLoading
                ? "—"
                : barMetricMode === "guru"
                ? filteredTeachers.length
                : scopedMasterClassesCount}
            </span>
            <span className="text-xs sm:text-sm font-medium opacity-65">
              {barMetricMode === "guru"
                ? "Akun Guru Terdaftar"
                : "Daftar Kelas Master"}
            </span>
          </div>

          <div className="edufit-card-primary !rounded-[20px] p-4 h-44 overflow-x-auto no-scrollbar">
            {isLoading ? (
              <div className="grid grid-cols-4 gap-3 items-end h-full px-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-full bg-[var(--ref-card-subtle)] animate-pulse mx-auto w-7"
                  />
                ))}
              </div>
            ) : typeScopedSchools.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs opacity-55">
                Belum ada sekolah mitra
              </div>
            ) : (
              <div
                className="grid gap-3 items-end h-full"
                style={{
                  gridTemplateColumns: `repeat(${typeScopedSchools.length}, minmax(48px, 1fr))`,
                }}
              >
                {typeScopedSchools.map((sch, idx) => {
                  const m = schoolMetricsMap[sch.id] || {
                    guru: 0,
                    masterClasses: 0,
                  };
                  const val =
                    barMetricMode === "guru" ? m.guru : m.masterClasses;
                  const pct =
                    val <= 0
                      ? 8
                      : Math.max(20, Math.round((val / maxSchoolBarVal) * 100));
                  const isSel = filterSchoolId === sch.id;
                  const isDimmed = filterSchoolId !== "all" && !isSel;
                  const shortCode = sch.name
                    .replace(/SMAN|SMKN|SMA|SMK/gi, "")
                    .trim()
                    .split(" ")[0];

                  return (
                    <button
                      key={sch.id}
                      type="button"
                      onClick={() =>
                        setFilterSchoolId(isSel ? "all" : sch.id)
                      }
                      className="flex flex-col items-center justify-end h-full gap-1.5 cursor-pointer group focus:outline-none min-w-0"
                      title={`${sch.name}: ${m.guru} Guru · ${m.masterClasses} Daftar Kelas`}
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
                        {val}
                      </span>
                      <div className="w-7 flex-1 rounded-full chart-track-pill flex items-end overflow-hidden p-0.5">
                        <motion.div
                          initial={false}
                          animate={{
                            height: `${pct}%`,
                            opacity: isDimmed ? 0.35 : 1,
                          }}
                          transition={{
                            duration: prefersReduced ? 0 : 0.45,
                            ease: MOBILE_FLUID_EASE,
                          }}
                          className={`w-full rounded-full transition-colors ${
                            isSel
                              ? "bg-[#c76d45]"
                              : barMetricMode === "guru"
                              ? "bg-[#2c705c] group-hover:bg-[#c76d45]"
                              : "bg-[#597a32] group-hover:bg-[#c76d45]"
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-medium truncate max-w-full ${
                          isSel
                            ? "text-[#c76d45] dark:text-[#df865e] font-semibold"
                            : "opacity-70"
                        }`}
                      >
                        {shortCode || `S${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* BENTO 3: KESIAPAN JARINGAN MITRA (WARM RADIAL DIAL) */}
        <motion.section
          {...staggerReveal(4)}
          className="md:col-span-2 xl:col-span-4 edufit-card-primary p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-secondary)] text-[11px] font-medium min-w-0">
              <Activity size={13} className="text-role-accent shrink-0" />
              <span className="truncate">Kesiapan Jaringan</span>
            </div>

            <div className="inline-flex items-center gap-0.5 p-1 rounded-full edufit-surface-subtle shrink-0">
              {(
                [
                  { key: "guru", label: "Guru" },
                  { key: "jurusan", label: "Kelas" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setGaugeTab(t.key)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                    gaugeTab === t.key
                      ? "seg-btn-active font-semibold"
                      : "seg-btn-idle"
                  }`}
                >
                  {t.label}
                </button>
              ))}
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
                    id="institusiDialWarm"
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
                    id="institusiDialTeal"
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
                  r={gaugeRadius}
                  fill="none"
                  strokeWidth="10"
                  className="gauge-circle-track"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={gaugeRadius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  stroke={
                    gaugeTab === "guru"
                      ? "url(#institusiDialWarm)"
                      : "url(#institusiDialTeal)"
                  }
                  strokeDasharray={gaugeCircumference}
                  initial={false}
                  animate={{
                    strokeDashoffset: isLoading
                      ? gaugeCircumference
                      : gaugeDashOffset,
                  }}
                  transition={{
                    duration: prefersReduced ? 0 : 0.65,
                    ease: MOBILE_FLUID_EASE,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl sm:text-3xl font-medium edufit-tabular tracking-tight leading-none">
                  {isLoading ? "—" : `${activeGaugePct}%`}
                </span>
                <span className="text-[10px] opacity-60 mt-1">
                  {gaugeTab === "guru" ? "Berguru" : "Berkelas"}
                </span>
              </div>
            </div>

            <p className="text-xs opacity-65 text-center mt-2">
              {gaugeTab === "guru"
                ? `${schoolsWithTeacherCount} dari ${visibleSchools.length} sekolah terhubung akun Guru`
                : `${schoolsWithMasterClassCount} dari ${visibleSchools.length} sekolah memiliki daftar kelas`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline text-center text-xs edufit-tabular">
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : smaCount}
              </span>
              <span className="text-[11px] opacity-60">SMA</span>
            </div>
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : smkCount}
              </span>
              <span className="text-[11px] opacity-60">SMK</span>
            </div>
            <div>
              <span className="font-semibold block">
                {isLoading ? "—" : filteredClasses.length}
              </span>
              <span className="text-[11px] opacity-60">Ruang Aktif</span>
            </div>
          </div>
        </motion.section>
      </div>

      {/* ====================================================================
          ZONA 4: DIREKTORI SEKOLAH MITRA (FULL CRUD)
         ==================================================================== */}
      <div className="mb-8 relative z-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-4 gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[var(--ref-border)] bg-[var(--ref-card-solid)] px-3 py-0.5 text-[11px] font-medium mb-1.5">
              Direktori Institusi
            </span>
            <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
              Sekolah Terdaftar ({visibleSchools.length})
            </h3>
            <p className="text-xs opacity-65 mt-0.5">
              Ketuk kartu sekolah untuk menyaring guru &amp; ruang kelas di
              bawah, atau kelola jurusan master.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(filterSchoolId !== "all" || filterType !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setFilterSchoolId("all");
                  setFilterType("ALL");
                }}
                className="h-9 px-4 rounded-full text-xs font-medium cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                Tampilkan Semua
              </button>
            )}
            <button
              type="button"
              onClick={openCreateSchoolModal}
              className="h-9 px-4 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Plus size={14} /> Tambah Sekolah
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[215px] rounded-[24px] animate-pulse edufit-surface-subtle"
              />
            ))}
          </div>
        ) : visibleSchools.length === 0 ? (
          <div className="p-10 text-center rounded-[24px] border border-dashed border-hairline space-y-3">
            <p className="text-sm opacity-65">
              Belum ada sekolah mitra pada pilihan ini.
            </p>
            <button
              type="button"
              onClick={openCreateSchoolModal}
              className="h-10 px-5 rounded-full text-xs font-medium btn-role-primary inline-flex items-center gap-1.5 cursor-pointer edufit-tactile"
            >
              <Plus size={14} /> Tambah Sekolah Mitra
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleSchools.map((school, idx) => {
              const m = schoolMetricsMap[school.id] || {
                guru: 0,
                classes: 0,
                masterClasses: 0,
              };
              const isSelected = filterSchoolId === school.id;
              const isSmk =
                String(school.school_type || "").toUpperCase() === "SMK";
              const bentoClass =
                BENTO_SHOWCASE_CLASSES[idx % BENTO_SHOWCASE_CLASSES.length];

              return (
                <article
                  key={school.id}
                  onClick={() =>
                    setFilterSchoolId(isSelected ? "all" : school.id)
                  }
                  className={`p-5 sm:p-6 rounded-[24px] flex flex-col justify-between min-h-[215px] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 ${bentoClass} ${
                    isSelected ? "bento-showcase-selected" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-medium ${
                            isSmk ? "badge-tint-amber" : "badge-tint-role"
                          }`}
                        >
                          {school.school_type || "SMA"}
                        </span>
                        {m.guru === 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium badge-tint-rose">
                            Belum Ada Guru
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => openEditSchoolModal(school, e)}
                          className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10 hover:bg-[var(--role-panel-bg)] hover:text-white transition-colors cursor-pointer"
                          title="Ubah Sekolah"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({ kind: "school", item: school });
                          }}
                          className="w-8 h-8 rounded-full flex items-center justify-center badge-tint-rose hover:opacity-80 cursor-pointer"
                          title="Hapus Sekolah"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-base sm:text-lg font-medium tracking-[-0.02em] leading-snug mb-1 line-clamp-1">
                      {school.name}
                    </h4>
                    <div className="flex items-start gap-1.5 text-xs opacity-65">
                      <MapPin size={12.5} className="shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {school.address || "Alamat belum diisi"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-3 pt-4 mt-5 border-t border-black/8 dark:border-white/10 edufit-tabular">
                    <div>
                      <span className="text-[11px] opacity-60 block">
                        Daftar Kelas · Aktif
                      </span>
                      <span className="text-xs sm:text-sm font-medium mt-0.5 block">
                        {m.masterClasses} Master · {m.classes} Ruang
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setManagingMasterSchool(school);
                          setEditingMasterId(null);
                        }}
                        className="h-8 px-3 rounded-full text-[11px] font-medium bg-[var(--role-panel-bg)] text-[var(--role-panel-text)] hover:bg-[#2c705c] hover:text-white transition-colors cursor-pointer"
                      >
                        Daftar Kelas
                      </button>
                      <div className="text-right">
                        <span className="text-[10.5px] opacity-60 block">
                          Guru
                        </span>
                        <span className="text-lg font-medium text-role-accent leading-none">
                          {m.guru}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ====================================================================
          ZONA 5: TAB DIREKTORI FULL CRUD (AKUN GURU PJOK & RUANG KELAS AKTIF)
         ==================================================================== */}
      <section className="edufit-card-primary p-5 sm:p-6 relative z-10 overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-end gap-4 mb-5 pb-4 border-b border-hairline">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-role-accent mb-1">
              <UsersRound size={14} className="shrink-0" />
              <span>Pengelolaan Akun &amp; Ruang Kelas Aktif</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em]">
              {directoryTab === "teachers"
                ? `Guru PJOK Terdaftar (${filteredTeachers.length})`
                : `Ruang Kelas Aktif (${filteredClasses.length})`}
            </h2>

            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => setDirectoryTab("teachers")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  directoryTab === "teachers"
                    ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                    : "edufit-surface-subtle opacity-75 hover:opacity-100"
                }`}
              >
                Akun Guru PJOK ({filteredTeachers.length})
              </button>
              <button
                type="button"
                onClick={() => setDirectoryTab("classes")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  directoryTab === "classes"
                    ? "bg-[var(--role-nav-active-bg)] text-[var(--role-nav-active-text)]"
                    : "edufit-surface-subtle opacity-75 hover:opacity-100"
                }`}
              >
                Ruang Kelas Aktif ({filteredClasses.length})
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
              <input
                type="text"
                value={directorySearch}
                onChange={(e) => setDirectorySearch(e.target.value)}
                placeholder={
                  directoryTab === "teachers"
                    ? "Cari nama, email, sekolah..."
                    : "Cari kelas, kode, guru..."
                }
                className="w-full pl-10 pr-8 py-2.5 rounded-full text-xs font-medium outline-none edufit-surface-subtle"
              />
              {directorySearch && (
                <button
                  type="button"
                  onClick={() => setDirectorySearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {directoryTab === "teachers" ? (
              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(true)}
                className="h-10 px-5 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary shrink-0 edufit-tactile"
              >
                <Plus size={15} strokeWidth={2.4} /> Buat Akun Guru
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openCreateClassModal()}
                className="h-10 px-5 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer shadow-sm btn-role-primary shrink-0 edufit-tactile"
              >
                <Plus size={15} strokeWidth={2.4} /> Buat Ruang Kelas
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: TABEL AKUN GURU PJOK (CREATE, UPDATE, RESET SANDI, DELETE) */}
        {directoryTab === "teachers" ? (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                  <th className="py-3 px-3">Nama Guru</th>
                  <th className="py-3 px-3">Alamat Email</th>
                  <th className="py-3 px-3">Penempatan Sekolah</th>
                  <th className="py-3 px-3 text-center">Ruang Kelas</th>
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
                              <span className="font-medium text-sm block">
                                {t.full_name}
                              </span>
                              <span className="text-[11px] opacity-60">
                                Guru PJOK (Mobile)
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs opacity-75">
                          {t.email}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium inline-block ${
                              hasSchool ? "badge-tint-role" : "badge-tint-amber"
                            }`}
                          >
                            {t.schools?.name || "Belum Ditempatkan"}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="px-2.5 py-1 rounded-full text-xs edufit-tabular font-medium badge-tint-sky">
                            {tClasses.length} Kelas
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openManageTeacherModal(t)}
                              className="px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer edufit-surface-subtle hover:opacity-85 edufit-tactile"
                            >
                              <Edit3 size={13} /> Ubah / Sandi
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ kind: "teacher", item: t })
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                              title="Hapus Akun Guru"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* TAB 2: TABEL RUANG KELAS AKTIF (CREATE, UPDATE, LOCK/UNLOCK, COPY CODE, DELETE) */
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold opacity-60">
                  <th className="py-3 px-3">Ruang Kelas</th>
                  <th className="py-3 px-3">Sekolah &amp; Pengampu</th>
                  <th className="py-3 px-3 text-center">Kode Gabung</th>
                  <th className="py-3 px-3 text-center">Akses Siswa</th>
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
                      Memuat daftar ruang kelas...
                    </td>
                  </tr>
                ) : filteredClasses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-12 text-center opacity-55 text-sm"
                    >
                      Belum ada ruang kelas aktif pada pilihan ini.
                    </td>
                  </tr>
                ) : (
                  filteredClasses.map((cls) => {
                    const sch = cls.school_id
                      ? schoolById.get(cls.school_id)
                      : null;
                    const guru = cls.guru_id
                      ? teacherById.get(cls.guru_id)
                      : null;
                    const isLocked = Boolean(cls.is_join_locked);

                    return (
                      <tr
                        key={cls.id}
                        className="border-b border-hairline hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold edufit-tabular badge-tint-role">
                              Kls {cls.grade_level}
                            </span>
                            <span className="font-medium text-sm">
                              {cls.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-xs font-medium">
                            {sch?.name || "Sekolah belum terhubung"}
                          </div>
                          <div className="text-[11px] opacity-65">
                            Pengampu: {guru?.full_name || "Belum ditetapkan"}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          {cls.class_code ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyClassCode(cls.class_code || "")
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs edufit-tabular font-semibold edufit-surface-subtle hover:opacity-80 cursor-pointer"
                              title="Salin kode gabung"
                            >
                              <span>{cls.class_code}</span>
                              <Copy size={11.5} className="opacity-65" />
                            </button>
                          ) : (
                            <span className="text-xs opacity-50">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            type="button"
                            disabled={togglingLockClassId === cls.id}
                            onClick={() => handleToggleClassLock(cls)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-opacity disabled:opacity-50 ${
                              isLocked
                                ? "badge-tint-amber"
                                : "badge-tint-emerald"
                            }`}
                            title="Klik untuk membuka/mengunci akses gabung siswa"
                          >
                            {isLocked ? (
                              <Lock size={11.5} />
                            ) : (
                              <Unlock size={11.5} />
                            )}
                            <span>{isLocked ? "Terkunci" : "Terbuka"}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditClassModal(cls)}
                              className="px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer edufit-surface-subtle edufit-tactile"
                            >
                              <Edit3 size={13} /> Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({ kind: "class", item: cls })
                              }
                              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose edufit-tactile"
                              title="Hapus Ruang Kelas"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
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
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-lg p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsSchoolModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Data Sekolah Mitra
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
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
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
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
          MODAL 2: BUAT AKUN GURU BARU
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
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-2xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pendaftaran Pendidik Baru
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1.5 pr-10">
                Buat Akun Guru PJOK
              </h2>
              <p className="text-xs sm:text-sm opacity-65 mb-5">
                Akun langsung aktif untuk masuk melalui Aplikasi Mobile EduFit
                sesuai sekolah penempatannya.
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
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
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
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {selectedSchoolId
                        ? schoolById.get(selectedSchoolId)?.name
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
          MODAL 3: KELOLA PROFIL, EMAIL, RESET SANDI & KELAS GURU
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
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setManagingTeacher(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Pengaturan Akun Guru PJOK
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                Kelola Profil &amp; Kredensial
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
                    className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-medium opacity-70 mb-1.5 block">
                      Email Login
                    </label>
                    <input
                      required
                      type="email"
                      value={editTeacherEmail}
                      onChange={(e) => setEditTeacherEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium opacity-70 mb-1.5 flex items-center gap-1">
                      <KeyRound size={12} className="text-role-accent" />
                      <span>Reset Kata Sandi (Opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={editTeacherNewPassword}
                      onChange={(e) =>
                        setEditTeacherNewPassword(e.target.value)
                      }
                      placeholder="Kosongkan jika tetap"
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
                    onClick={() =>
                      setIsEditSchoolDropdownOpen(!isEditSchoolDropdownOpen)
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {editTeacherSchoolId
                        ? schoolById.get(editTeacherSchoolId)?.name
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-role-accent flex items-center gap-1.5">
                      <Layers size={13} /> Ruang Kelas Diampu (
                      {managingTeacherClasses.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const t = managingTeacher;
                        setManagingTeacher(null);
                        openCreateClassModal(t);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium badge-tint-role cursor-pointer"
                    >
                      + Tambah Kelas
                    </button>
                  </div>
                  {managingTeacherClasses.length === 0 ? (
                    <p className="text-xs opacity-65">
                      Guru ini belum mengampu ruang kelas aktif.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                      {managingTeacherClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className="px-3 py-2 rounded-[14px] edufit-card-primary !rounded-[14px] flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-medium truncate">
                            Kelas {cls.grade_level} · {cls.name}
                          </span>
                          {cls.class_code && (
                            <span className="px-2 py-0.5 rounded-full text-[10.5px] edufit-tabular font-semibold badge-tint-sky shrink-0">
                              {cls.class_code}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "teacher",
                        item: managingTeacher,
                      })
                    }
                    className="h-12 rounded-full text-xs font-semibold cursor-pointer badge-tint-rose edufit-tactile"
                  >
                    Hapus Akun
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingTeacher}
                    className="sm:col-span-2 h-12 font-semibold text-xs cursor-pointer shadow-md disabled:opacity-50 btn-role-primary inline-flex items-center justify-center gap-2 edufit-tactile"
                  >
                    <Save size={14} />
                    <span>
                      {isUpdatingTeacher ? "Menyimpan..." : "Simpan Perubahan"}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 4: DAFTAR JURUSAN / KELAS MASTER (BULK + INLINE EDIT + DELETE)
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
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setManagingMasterSchool(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12 truncate">
                {managingMasterSchool.name}
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-1 pr-10">
                Daftar Jurusan &amp; Kelas Master
              </h2>
              <p className="text-xs opacity-65 mb-4">
                Pisahkan dengan koma untuk menambahkan banyak kelas sekaligus
                (contoh: MIPA 1, MIPA 2, IPS 1).
              </p>

              <form onSubmit={handleAddMasterClass} className="space-y-3.5 mb-5">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                  {[10, 11, 12].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setMasterGradeLevel(g);
                        setEditingMasterId(null);
                      }}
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
                    placeholder="Contoh: MIPA 1, MIPA 2, TKJ 1"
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

              <div className="max-h-64 overflow-y-auto no-scrollbar space-y-2">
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
                    .map((scm) => {
                      const isEditing = editingMasterId === scm.id;
                      return (
                        <div
                          key={scm.id}
                          className="px-4 py-2.5 rounded-[16px] flex items-center justify-between gap-2 edufit-surface-subtle"
                        >
                          {isEditing ? (
                            <div className="flex-1 flex flex-wrap items-center gap-2 min-w-0">
                              <div className="inline-flex p-0.5 rounded-full bg-[var(--ref-card-solid)] border border-hairline">
                                {[10, 11, 12].map((g) => (
                                  <button
                                    key={g}
                                    type="button"
                                    onClick={() => setEditingMasterGrade(g)}
                                    className={`px-2 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${
                                      editingMasterGrade === g
                                        ? "seg-btn-active"
                                        : "seg-btn-idle"
                                    }`}
                                  >
                                    {g}
                                  </button>
                                ))}
                              </div>
                              <input
                                type="text"
                                value={editingMasterName}
                                onChange={(e) =>
                                  setEditingMasterName(e.target.value)
                                }
                                className="flex-1 min-w-[110px] px-3 py-1.5 rounded-full text-xs font-medium outline-none edufit-card-primary !rounded-full"
                              />
                              <button
                                type="button"
                                onClick={handleSaveMasterClassEdit}
                                className="h-8 px-3 rounded-full text-[11px] font-semibold btn-role-primary cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingMasterId(null)}
                                className="w-8 h-8 rounded-full flex items-center justify-center edufit-card-primary !rounded-full cursor-pointer"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="font-medium text-xs sm:text-sm edufit-tabular truncate">
                                Kelas {scm.grade_level} — {scm.name}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMasterId(scm.id);
                                    setEditingMasterName(scm.name);
                                    setEditingMasterGrade(
                                      Number(scm.grade_level) || 10
                                    );
                                  }}
                                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer edufit-card-primary !rounded-full hover:opacity-80 edufit-tactile"
                                  title="Ubah Kelas"
                                >
                                  <Edit3 size={12.5} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteMasterClass(scm.id, scm.name)
                                  }
                                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer badge-tint-rose hover:opacity-80 edufit-tactile"
                                  title="Hapus Kelas"
                                >
                                  <Trash2 size={12.5} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 5: TAMBAH / UBAH RUANG KELAS AKTIF (`classes`)
         ==================================================================== */}
      <AnimatePresence>
        {isClassModalOpen && (
          <div className="edufit-admin-theme fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 edufit-modal-open">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setIsClassModalOpen(false)}
            />

            <motion.div
              initial={
                prefersReduced ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.98 }
              }
              transition={{ duration: 0.24, ease: MOBILE_FLUID_EASE }}
              className="w-full sm:max-w-xl p-5 sm:p-7 md:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] relative z-10 max-h-[92dvh] overflow-y-auto no-scrollbar edufit-sheet-modal"
            >
              <div className="sm:hidden w-11 h-1 rounded-full bg-current opacity-20 mx-auto mb-4" />

              <button
                type="button"
                onClick={() => setIsClassModalOpen(false)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer edufit-surface-subtle edufit-tactile"
              >
                <X size={17} />
              </button>

              <span className="text-xs font-semibold text-role-accent block mb-1 pr-12">
                Manajemen Ruang Kelas Aktif
              </span>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] mb-5 pr-10">
                {editingClassId ? "Ubah Ruang Kelas" : "Buat Ruang Kelas Baru"}
              </h2>

              <form onSubmit={handleSaveClass} className="space-y-4">
                {/* Pilih Sekolah */}
                <div className="relative">
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Sekolah Mitra
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setClassModalDropdown(
                        classModalDropdown === "school" ? null : "school"
                      )
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {classForm.school_id
                        ? schoolById.get(classForm.school_id)?.name
                        : "Pilih sekolah..."}
                    </span>
                    <ChevronDown size={16} className="shrink-0 opacity-60" />
                  </button>

                  <AnimatePresence>
                    {classModalDropdown === "school" && (
                      <motion.ul
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="absolute left-0 right-0 top-full mt-2 rounded-[20px] shadow-2xl z-[150] max-h-48 overflow-y-auto no-scrollbar p-1.5 edufit-dropdown-menu"
                      >
                        {schools.map((sch) => (
                          <li
                            key={sch.id}
                            onClick={() => {
                              const firstGuru =
                                teachers.find((t) => t.school_id === sch.id)
                                  ?.id || "";
                              setClassForm({
                                ...classForm,
                                school_id: sch.id,
                                guru_id: firstGuru,
                              });
                              setClassModalDropdown(null);
                            }}
                            className="px-3.5 py-2.5 rounded-xl cursor-pointer flex justify-between items-center text-xs sm:text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <span className="truncate">{sch.name}</span>
                            {classForm.school_id === sch.id && (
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

                {/* Pilih Guru Pengampu */}
                <div className="relative">
                  <label className="text-xs font-medium opacity-70 mb-1.5 block">
                    Guru PJOK Pengampu
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setClassModalDropdown(
                        classModalDropdown === "guru" ? null : "guru"
                      )
                    }
                    className="w-full px-4 py-3 rounded-[16px] text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer edufit-surface-subtle"
                  >
                    <span className="truncate">
                      {classForm.guru_id
                        ? teacherById.get(classForm.guru_id)?.full_name
                        : classModalTeachers.length === 0
                        ? "Belum ada guru di sekolah ini"
                        : "Pilih guru pengampu..."}
                    </span>
                    <ChevronDown size={16} className="shrink-0 opacity-60" />
                  </button>

                  <AnimatePresence>
                    {classModalDropdown === "guru" && (
                      <motion.ul
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="absolute left-0 right-0 top-full mt-2 rounded-[20px] shadow-2xl z-[150] max-h-48 overflow-y-auto no-scrollbar p-1.5 edufit-dropdown-menu"
                      >
                        {(classModalTeachers.length > 0
                          ? classModalTeachers
                          : teachers
                        ).map((t) => (
                          <li
                            key={t.id}
                            onClick={() => {
                              setClassForm({ ...classForm, guru_id: t.id });
                              setClassModalDropdown(null);
                            }}
                            className="px-3.5 py-2.5 rounded-xl cursor-pointer flex justify-between items-center text-xs sm:text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            <span className="truncate">{t.full_name}</span>
                            {classForm.guru_id === t.id && (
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

                {/* Jenjang Kelas */}
                <div>
                  <label className="text-xs font-medium opacity-70 mb-2 block">
                    Jenjang Kelas
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full edufit-surface-subtle">
                    {[10, 11, 12].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          setClassForm({ ...classForm, grade_level: g })
                        }
                        className={`py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          classForm.grade_level === g
                            ? "seg-btn-active shadow-sm"
                            : "seg-btn-idle"
                        }`}
                      >
                        Kelas {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Nama Kelas & Kode Gabung */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7">
                    <label className="text-xs font-medium opacity-70 mb-1.5 block">
                      Nama Rombel / Kelas
                    </label>
                    <input
                      required
                      type="text"
                      value={classForm.name}
                      onChange={(e) =>
                        setClassForm({ ...classForm, name: e.target.value })
                      }
                      placeholder="Contoh: X MIPA 1"
                      className="w-full px-4 py-3 rounded-[16px] text-sm font-medium focus:outline-none edufit-surface-subtle"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="text-xs font-medium opacity-70 mb-1.5 block">
                      Kode Gabung Siswa
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        required
                        type="text"
                        maxLength={10}
                        value={classForm.class_code}
                        onChange={(e) =>
                          setClassForm({
                            ...classForm,
                            class_code: e.target.value.toUpperCase(),
                          })
                        }
                        className="w-full px-3.5 py-3 rounded-[16px] text-sm font-semibold edufit-tabular uppercase focus:outline-none edufit-surface-subtle"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setClassForm({
                            ...classForm,
                            class_code: generateUniqueClassCode(),
                          })
                        }
                        className="w-11 h-11 rounded-[14px] edufit-surface-subtle flex items-center justify-center shrink-0 cursor-pointer edufit-tactile"
                        title="Buat Kode Acak Baru"
                      >
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Toggle Kunci Gabung */}
                <button
                  type="button"
                  onClick={() =>
                    setClassForm({
                      ...classForm,
                      is_join_locked: !classForm.is_join_locked,
                    })
                  }
                  className="w-full p-4 rounded-[18px] edufit-surface-subtle flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-semibold block">
                      Kunci Akses Gabung Siswa Baru
                    </span>
                    <span className="text-[11px] opacity-65 block mt-0.5">
                      Aktifkan jika seluruh siswa sudah masuk ke kelas ini.
                    </span>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      classForm.is_join_locked
                        ? "badge-tint-amber"
                        : "badge-tint-emerald"
                    }`}
                  >
                    {classForm.is_join_locked ? "Terkunci" : "Terbuka"}
                  </span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingClass}
                  className="w-full h-12 font-semibold text-xs shadow-md cursor-pointer disabled:opacity-50 btn-role-primary edufit-tactile"
                >
                  {isSubmittingClass ? "Menyimpan..." : "Simpan Ruang Kelas"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================================
          MODAL 6: KONFIRMASI HAPUS UNIVERSAL (SEKOLAH / GURU / RUANG KELAS)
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
                prefersReduced ? { opacity: 0 } : { y: 28, opacity: 0, scale: 0.98 }
              }
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={
                prefersReduced ? { opacity: 0 } : { y: 20, opacity: 0, scale: 0.98 }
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
                  {deleteTarget.kind === "school"
                    ? deleteTarget.item.school_type || "Sekolah Mitra"
                    : deleteTarget.kind === "teacher"
                    ? "Akun Guru PJOK"
                    : `Ruang Kelas ${deleteTarget.item.grade_level}`}
                </span>
                <h3 className="text-xl font-medium tracking-tight">
                  {deleteTarget.kind === "school"
                    ? "Hapus Sekolah Mitra?"
                    : deleteTarget.kind === "teacher"
                    ? "Hapus Akun Guru Permanen?"
                    : "Hapus Ruang Kelas?"}
                </h3>
                <p className="text-xs sm:text-sm opacity-70 leading-relaxed">
                  {deleteTarget.kind === "school" ? (
                    <>
                      Data <strong>{deleteTarget.item.name}</strong> akan
                      dihapus permanen dari daftar sekolah mitra.
                    </>
                  ) : deleteTarget.kind === "teacher" ? (
                    <>
                      Akun autentikasi dan profil{" "}
                      <strong>{deleteTarget.item.full_name}</strong> akan
                      dihapus permanen dari sistem EduFit.
                    </>
                  ) : (
                    <>
                      Ruang kelas <strong>{deleteTarget.item.name}</strong>{" "}
                      (Kode: {deleteTarget.item.class_code || "-"}) akan dihapus
                      dari daftar kelas aktif.
                    </>
                  )}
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