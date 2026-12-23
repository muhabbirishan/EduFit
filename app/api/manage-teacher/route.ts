import {
    isValidEmail,
    isValidUuid,
    requireApiRole,
} from "@/lib/serverAuth";
import { NextResponse } from "next/server";

interface UpdateTeacherBody {
  teacher_id?: unknown;
  full_name?: unknown;
  email?: unknown;
  password?: unknown;
  school_id?: unknown;
}

interface DeleteTeacherBody {
  teacher_id?: unknown;
}

export async function PATCH(req: Request) {
  const guard = await requireApiRole(req, ["admin"]);
  if (!guard.ok) return guard.response;

  const { supabaseAdmin } = guard;

  let body: UpdateTeacherBody;
  try {
    body = (await req.json()) as UpdateTeacherBody;
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const teacherId =
    typeof body.teacher_id === "string" ? body.teacher_id.trim() : "";
  const fullName =
    typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const schoolId =
    body.school_id === null || body.school_id === ""
      ? null
      : typeof body.school_id === "string"
      ? body.school_id.trim()
      : null;

  if (!teacherId || !isValidUuid(teacherId)) {
    return NextResponse.json(
      { error: "ID akun guru tidak valid." },
      { status: 400 }
    );
  }

  if (!fullName || fullName.length < 2) {
    return NextResponse.json(
      { error: "Nama lengkap guru wajib diisi minimal 2 karakter." },
      { status: 400 }
    );
  }

  if (email && !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Format alamat email guru tidak valid." },
      { status: 400 }
    );
  }

  if (password && password.length < 6) {
    return NextResponse.json(
      { error: "Kata sandi baru minimal 6 karakter." },
      { status: 400 }
    );
  }

  if (schoolId && !isValidUuid(schoolId)) {
    return NextResponse.json(
      { error: "ID sekolah penempatan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const { data: existingProfile, error: existingErr } = await supabaseAdmin
      .from("user_profiles")
      .select("id, role, email, full_name, school_id")
      .eq("id", teacherId)
      .maybeSingle();

    if (existingErr) throw new Error(existingErr.message);
    if (!existingProfile) {
      return NextResponse.json(
        { error: "Akun guru tidak ditemukan di database." },
        { status: 404 }
      );
    }

    if (String(existingProfile.role || "").toLowerCase() !== "guru") {
      return NextResponse.json(
        { error: "Endpoint ini hanya mengizinkan pengelolaan akun berrole Guru." },
        { status: 403 }
      );
    }

    if (schoolId) {
      const { data: schoolRow, error: schErr } = await supabaseAdmin
        .from("schools")
        .select("id")
        .eq("id", schoolId)
        .maybeSingle();
      if (schErr) throw new Error(schErr.message);
      if (!schoolRow) {
        return NextResponse.json(
          { error: "Sekolah penempatan tidak ditemukan." },
          { status: 404 }
        );
      }
    }

    const nextEmail = email || String(existingProfile.email || "").toLowerCase();
    const emailChanged =
      Boolean(email) &&
      nextEmail !== String(existingProfile.email || "").toLowerCase();

    // Update Auth Supabase jika nama metadata, email, atau kata sandi berubah
    const authPayload: {
      email?: string;
      email_confirm?: boolean;
      password?: string;
      user_metadata: { full_name: string; role: string };
    } = {
      user_metadata: {
        full_name: fullName,
        role: "guru",
      },
    };

    if (emailChanged) {
      authPayload.email = nextEmail;
      authPayload.email_confirm = true;
    }
    if (password) {
      authPayload.password = password;
    }

    const { error: authUpdateErr } =
      await supabaseAdmin.auth.admin.updateUserById(teacherId, authPayload);

    if (authUpdateErr) {
      const lower = authUpdateErr.message.toLowerCase();
      if (lower.includes("already") || lower.includes("exists")) {
        return NextResponse.json(
          { error: "Alamat email baru sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: `Gagal memperbarui kredensial Auth: ${authUpdateErr.message}` },
        { status: 400 }
      );
    }

    const { error: profileUpdateErr } = await supabaseAdmin
      .from("user_profiles")
      .update({
        full_name: fullName,
        email: nextEmail,
        school_id: schoolId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", teacherId);

    if (profileUpdateErr) {
      throw new Error(`Gagal memperbarui profil guru: ${profileUpdateErr.message}`);
    }

    return NextResponse.json(
      {
        success: true,
        password_reset: Boolean(password),
        user: {
          id: teacherId,
          full_name: fullName,
          email: nextEmail,
          school_id: schoolId,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memperbarui data guru.";
    console.error("[API PATCH /api/manage-teacher] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await requireApiRole(req, ["admin"]);
  if (!guard.ok) return guard.response;

  const { supabaseAdmin, caller } = guard;

  let body: DeleteTeacherBody;
  try {
    body = (await req.json()) as DeleteTeacherBody;
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const teacherId =
    typeof body.teacher_id === "string" ? body.teacher_id.trim() : "";

  if (!teacherId || !isValidUuid(teacherId)) {
    return NextResponse.json(
      { error: "ID akun guru tidak valid." },
      { status: 400 }
    );
  }

  if (teacherId === caller.id) {
    return NextResponse.json(
      { error: "Anda tidak dapat menghapus akun yang sedang digunakan." },
      { status: 400 }
    );
  }

  try {
    const { data: existingProfile, error: existingErr } = await supabaseAdmin
      .from("user_profiles")
      .select("id, role, full_name")
      .eq("id", teacherId)
      .maybeSingle();

    if (existingErr) throw new Error(existingErr.message);
    if (!existingProfile) {
      return NextResponse.json(
        { error: "Akun guru tidak ditemukan." },
        { status: 404 }
      );
    }

    if (String(existingProfile.role || "").toLowerCase() !== "guru") {
      return NextResponse.json(
        { error: "Hanya akun berrole Guru yang boleh dihapus dari menu ini." },
        { status: 403 }
      );
    }

    // Proteksi: cegah penghapusan jika guru masih mengampu ruang kelas aktif
    const { count: classCount, error: clsErr } = await supabaseAdmin
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("guru_id", teacherId);

    if (clsErr) throw new Error(clsErr.message);

    if ((classCount ?? 0) > 0) {
      return NextResponse.json(
        {
          error: `Guru ini masih mengampu ${classCount} ruang kelas aktif. Alihkan pengampu atau hapus ruang kelasnya terlebih dahulu di tab Ruang Kelas.`,
        },
        { status: 409 }
      );
    }

    // Bersihkan profil terlebih dahulu lalu hapus dari Supabase Auth
    const { error: delProfileErr } = await supabaseAdmin
      .from("user_profiles")
      .delete()
      .eq("id", teacherId);

    if (delProfileErr) {
      throw new Error(`Gagal menghapus profil guru: ${delProfileErr.message}`);
    }

    const { error: delAuthErr } =
      await supabaseAdmin.auth.admin.deleteUser(teacherId);

    if (delAuthErr) {
      throw new Error(`Profil terhapus, namun gagal menghapus Auth: ${delAuthErr.message}`);
    }

    return NextResponse.json(
      {
        success: true,
        message: `Akun guru ${existingProfile.full_name} berhasil dihapus permanen.`,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghapus akun guru.";
    console.error("[API DELETE /api/manage-teacher] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}