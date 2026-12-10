import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export type EdufitRole = "admin" | "guru" | "siswa";

export interface VerifiedApiCaller {
  id: string;
  email: string;
  full_name: string;
  role: EdufitRole;
  school_id: string | null;
}

export type AuthGuardResult =
  | {
      ok: true;
      caller: VerifiedApiCaller;
      supabaseAdmin: SupabaseClient;
    }
  | {
      ok: false;
      response: NextResponse;
    };

let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Konfigurasi server tidak lengkap: NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diatur."
    );
  }

  cachedAdminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return cachedAdminClient;
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function isValidUuid(raw: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    raw.trim()
  );
}

export function normalizeGender(raw: unknown): "L" | "P" | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim().toUpperCase();
  if (clean === "L" || clean === "PUTRA" || clean === "LAKI-LAKI") return "L";
  if (clean === "P" || clean === "PUTRI" || clean === "PEREMPUAN") return "P";
  return null;
}

export function normalizeBirthDate(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const clean = raw.trim();
  if (!clean) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;

  const parsed = new Date(`${clean}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  const year = parsed.getUTCFullYear();
  const currentYear = new Date().getUTCFullYear();
  if (year < 1990 || year > currentYear - 8) return null;

  return clean;
}

export async function requireApiRole(
  req: Request,
  allowedRoles: EdufitRole[]
): Promise<AuthGuardResult> {
  let supabaseAdmin: SupabaseClient;
  try {
    supabaseAdmin = getSupabaseAdminClient();
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Konfigurasi server bermasalah.";
    return {
      ok: false,
      response: NextResponse.json({ error: message }, { status: 500 }),
    };
  }

  const authHeader =
    req.headers.get("authorization") ?? req.headers.get("Authorization") ?? "";
  const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const accessToken = tokenMatch?.[1]?.trim() ?? "";

  if (!accessToken) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akses ditolak: sesi autentikasi tidak ditemukan." },
        { status: 401 }
      ),
    };
  }

  const { data: userData, error: userError } =
    await supabaseAdmin.auth.getUser(accessToken);

  if (userError || !userData?.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sesi tidak valid atau telah kedaluwarsa. Silakan masuk ulang." },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("user_profiles")
    .select("id, email, full_name, role, school_id")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Profil pengguna tidak terdaftar di sistem EduFit." },
        { status: 403 }
      ),
    };
  }

  const normalizedRole = String(profile.role ?? "")
    .trim()
    .toLowerCase() as EdufitRole;

  if (!allowedRoles.includes(normalizedRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Akses ditolak: akun Anda tidak memiliki izin untuk menjalankan tindakan ini.",
        },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    supabaseAdmin,
    caller: {
      id: String(profile.id),
      email: String(profile.email ?? userData.user.email ?? ""),
      full_name: String(profile.full_name ?? ""),
      role: normalizedRole,
      school_id: profile.school_id ? String(profile.school_id) : null,
    },
  };
}