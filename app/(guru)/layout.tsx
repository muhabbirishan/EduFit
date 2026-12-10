"use client";

import NavbarGuru from "@/components/guru/NavbarGuru";
import { supabase } from "@/lib/supabase";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function GuruLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAllowed, setIsAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyTeacherAccess = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (userError || !user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        const role = String(profile?.role ?? "")
          .trim()
          .toLowerCase();

        if (profileError || role !== "guru") {
          if (role === "admin") {
            router.replace("/admin");
          } else if (role === "siswa") {
            router.replace("/dashboard-siswa");
          } else {
            router.replace("/login");
          }
          return;
        }

        setIsAllowed(true);
      } catch {
        if (active) router.replace("/login");
      }
    };

    verifyTeacherAccess();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && active) {
        setIsAllowed(false);
        router.replace("/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (!isAllowed) {
    return (
      <div className="edufit-guru-theme fixed inset-0 bg-[var(--ref-canvas-bg)]" />
    );
  }

  const isLiveStudio = pathname?.startsWith("/guru/live-asesmen");

  return (
    <div className="edufit-guru-theme min-h-screen transition-colors duration-300 relative overflow-x-clip flex flex-col bg-[var(--ref-canvas-bg)] text-[var(--ref-text-primary)]">
      <NavbarGuru />

      {/* Tanpa z-index pada <main> agar modal z-[100] tetap tampil di atas sticky navbar */}
      <main
        className={`flex-1 w-full max-w-[1600px] mx-auto px-3 min-[375px]:px-4 sm:px-6 lg:px-12 pb-16 ${
          isLiveStudio ? "pt-4 sm:pt-6 lg:pt-8" : "pt-5 sm:pt-6 lg:pt-8"
        }`}
      >
        {children}
      </main>
    </div>
  );
}