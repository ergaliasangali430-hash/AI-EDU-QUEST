"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Spinner } from "@/components/ui";
import { useApp } from "@/components/providers";

/** OAuth / email-confirmation landing: Supabase finishes the session from the URL, then we route by role. */
export default function AuthCallback() {
  const { profile, loading, tr } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (loading) return;
    if (!profile) {
      const t = setTimeout(() => router.replace("/login"), 4000);
      return () => clearTimeout(t);
    }
    router.replace(!profile.role ? "/auth/complete" : profile.role === "teacher" ? "/teacher" : "/student");
  }, [profile, loading, router]);
  return <Spinner label={tr("Кіру орындалуда...", "Выполняется вход...")} />;
}
