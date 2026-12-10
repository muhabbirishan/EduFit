import {
    isValidEmail,
    isValidUuid,
    requireApiRole,
} from "@/lib/serverAuth";
import { NextResponse } from "next/server";

interface CreateTeacherBody {
  email?: unknown;
  password?: unknown;
  full_name?: unknown;
  school_id?: unknown;
}

export async function POST(req: Request) {
  const guard = await requireApiRole(req, ["admin"]);
  if (!guard.ok) return guard.response;

  const { supabaseAdmin } = guard;

  let body: CreateTeacherBody;
  try {
    body = (await req.json()) as CreateTeacherBody;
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
  const schoolId =
    typeof body.school_id === "string" ? body.school_id.trim() : "";

  if (!fullName || fullName.length < 2) {
    return NextResponse.json(
      { error: "Nama lengkap guru wajib diisi minimal 2 karakter." },
      { status: 400 }
    );
  }

  if (!email || !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Format alamat email guru tidak valid." },
      { status: 400 }
    );
  }

  if (!password || password.length < 6) {
    return NextResponse.json(
      { error: "Kata sandi minimal 6 karakter." },
      { status: 400 }
    );
  }

  if (!schoolId || !isValidUuid(schoolId)) {
    return NextResponse.json(
      { error: "Sekolah tujuan wajib dipilih secara valid." },
      { status: 400 }
    );
  }

  let createdUserId: string | null = null;

  try {
    // Pastikan sekolah tujuan benar-benar ada
    const { data: schoolRow, error: schoolError } = await supabaseAdmin
      .from("schools")
      .select("id, name")
      .eq("id", schoolId)
      .maybeSingle();

    if (schoolError) {
      throw new Error(`Gagal memverifikasi sekolah: ${schoolError.message}`);
    }

    if (!schoolRow) {
      return NextResponse.json(
        { error: "Sekolah tujuan tidak ditemukan di database." },
        { status: 404 }
      );
    }

    // 1. Buat user di Supabase Auth (langsung terverifikasi)
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: "guru",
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
          { error: "Email tersebut sudah terdaftar pada akun lain." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: `Gagal membuat akun autentikasi: ${authError.message}` },
        { status: 400 }
      );
    }

    if (!authData.user?.id) {
      throw new Error("Gagal mendapatkan ID akun autentikasi baru.");
    }

    createdUserId = authData.user.id;

    // 2. Simpan profil guru ke public.user_profiles
    const { error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .upsert(
        {
          id: createdUserId,
          school_id: schoolRow.id,
          full_name: fullName,
          email,
          role: "guru",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      throw new Error(`Gagal menyimpan profil guru: ${profileError.message}`);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Akun guru berhasil dibuat.",
        user: {
          id: createdUserId,
          email,
          full_name: fullName,
          role: "guru",
          school_id: schoolRow.id,
          school_name: schoolRow.name,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    // Rollback penuh agar tidak ada akun yatim di Auth
    if (createdUserId) {
      await supabaseAdmin.from("user_profiles").delete().eq("id", createdUserId);
      await supabaseAdmin.auth.admin.deleteUser(createdUserId);
    }

    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan saat membuat akun guru.";
    console.error("[API /api/create-teacher] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}