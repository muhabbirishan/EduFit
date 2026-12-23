"use client";

import Sidebar from "@/components/dashboard/Sidebar";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isAllowed, setIsAllowed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyAdminAccess = async () => {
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

        if (profileError || role !== "admin") {
          await supabase.auth.signOut();
          if (active) {
            setIsAllowed(false);
            router.replace("/login");
          }
          return;
        }

        setIsAllowed(true);
      } catch {
        if (active) {
          setIsAllowed(false);
          router.replace("/login");
        }
      }
    };

    verifyAdminAccess();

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
      <div className="edufit-admin-theme fixed inset-0 bg-[var(--ref-canvas-bg)]" />
    );
  }

  return (
    <div className="edufit-admin-theme min-h-screen transition-colors duration-300 relative overflow-x-clip flex flex-col bg-[var(--ref-canvas-bg)] text-[var(--ref-text-primary)]">
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        closeMobile={() => setIsMobileMenuOpen(false)}
        isCollapsed={isDesktopCollapsed}
        setIsCollapsed={setIsDesktopCollapsed}
      />

      {/* Tanpa z-index pada <main> agar modal z-[100] tetap tampil di atas sticky navbar */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-12 pt-5 sm:pt-6 lg:pt-8 pb-16">
        {children}
      </main>
    </div>
  );
}
