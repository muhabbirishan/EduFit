import {
    isValidEmail,
    isValidUuid,
    normalizeBirthDate,
    normalizeGender,
    requireApiRole,
} from "@/lib/serverAuth";
import { NextResponse } from "next/server";

interface CreateStudentBody {
  email?: unknown;
  password?: unknown;
  full_name?: unknown;
  school_id?: unknown;
  class_id?: unknown;
  gender?: unknown;
  birth_date?: unknown;
}

export async function POST(req: Request) {
  const guard = await requireApiRole(req, ["guru", "admin"]);
  if (!guard.ok) return guard.response;

  const { caller, supabaseAdmin } = guard;

  let body: CreateStudentBody;
  try {
    body = (await req.json()) as CreateStudentBody;
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullName =
    typeof body.full_name === "string" ? body.full_name.trim() : "";
  const classId =
    typeof body.class_id === "string" ? body.class_id.trim() : "";
  const requestedSchoolId =
    typeof body.school_id === "string" ? body.school_id.trim() : "";

  const gender = normalizeGender(body.gender);
  const hasRawBirthDate =
    typeof body.birth_date === "string" && body.birth_date.trim().length > 0;
  const birthDate = normalizeBirthDate(body.birth_date);

  if (!fullName || fullName.length < 2) {
    return NextResponse.json(
      { error: "Nama lengkap siswa wajib diisi minimal 2 karakter." },
      { status: 400 }
    );
  }

  if (!email || !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Format alamat email siswa tidak valid." },
      { status: 400 }
    );
  }

  if (!password || password.length < 6) {
    return NextResponse.json(
      { error: "Kata sandi minimal 6 karakter." },
      { status: 400 }
    );
  }

  if (!classId || !isValidUuid(classId)) {
    return NextResponse.json(
      { error: "Ruang kelas tujuan wajib dipilih secara valid." },
      { status: 400 }
    );
  }

  if (hasRawBirthDate && !birthDate) {
    return NextResponse.json(
      { error: "Format tanggal lahir harus YYYY-MM-DD dengan tahun usia pelajar yang valid." },
      { status: 400 }
    );
  }

  let createdUserId: string | null = null;

  try {
    // Verifikasi kelas tujuan dan kepemilikan oleh Guru
    const { data: classRow, error: classLookupError } = await supabaseAdmin
      .from("classes")
      .select("id, name, guru_id, school_id, grade_level")
      .eq("id", classId)
      .maybeSingle();

    if (classLookupError) {
      throw new Error(
        `Gagal memverifikasi ruang kelas: ${classLookupError.message}`
      );
    }

    if (!classRow) {
      return NextResponse.json(
        { error: "Ruang kelas tujuan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (caller.role === "guru" && String(classRow.guru_id) !== caller.id) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya dapat menambahkan siswa ke kelas yang Anda ampu.",
        },
        { status: 403 }
      );
    }

    const resolvedSchoolId =
      (classRow.school_id ? String(classRow.school_id) : null) ??
      caller.school_id ??
      (isValidUuid(requestedSchoolId) ? requestedSchoolId : null);

    // 1. Buat akun Auth siswa (langsung aktif)
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: "siswa",
        },
      });

    if (authError) {
      const lower = authError.message.toLowerCase();
      if (
        lower.includes("already") ||
        lower.includes("registered") ||
        lower.includes("exists")
      ) {
        return NextResponse.json(
          { error: "Email siswa tersebut sudah terdaftar pada akun lain." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: `Gagal membuat akun siswa: ${authError.message}` },
        { status: 400 }
      );
    }

    if (!authData.user?.id) {
      throw new Error("Gagal mendapatkan ID akun siswa baru.");
    }

    createdUserId = authData.user.id;

    // 2. Simpan profil lengkap siswa (termasuk gender & birth_date langsung dalam 1 transaksi)
    const profilePayload: Record<string, unknown> = {
      id: createdUserId,
      full_name: fullName,
      email,
      school_id: resolvedSchoolId,
      role: "siswa",
      updated_at: new Date().toISOString(),
    };

    if (gender) profilePayload.gender = gender;
    if (birthDate) profilePayload.birth_date = birthDate;

    const { error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .upsert(profilePayload, { onConflict: "id" });

    if (profileError) {
      throw new Error(`Gagal menyimpan profil siswa: ${profileError.message}`);
    }

    // 3. Tautkan siswa ke ruang kelas
    const { error: enrollError } = await supabaseAdmin
      .from("student_classes")
      .insert({
        student_id: createdUserId,
        class_id: classRow.id,
      });

    if (enrollError) {
      throw new Error(
        `Gagal memasukkan siswa ke kelas: ${enrollError.message}`
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Akun siswa berhasil dibuat dan dimasukkan ke kelas.",
        user: {
          id: createdUserId,
          email,
          full_name: fullName,
          role: "siswa",
          school_id: resolvedSchoolId,
          class_id: classRow.id,
          gender,
          birth_date: birthDate,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    // Rollback penuh: hapus relasi kelas, profil, dan akun Auth jika gagal di tengah jalan
    if (createdUserId) {
      await supabaseAdmin
        .from("student_classes")
        .delete()
        .eq("student_id", createdUserId);
      await supabaseAdmin
        .from("user_profiles")
        .delete()
        .eq("id", createdUserId);
      await supabaseAdmin.auth.admin.deleteUser(createdUserId);
    }

    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat membuat akun siswa.";
    console.error("[API /api/create-student] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}