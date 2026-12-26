"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/storefront/LogoMark";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    setError("");

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    router.push("/admin");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#DCE0D9] px-4 py-12 text-[#222222]">
      <div className="w-full max-w-md rounded-xl border border-[#C1BCAC] bg-[#E7EAE4] p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-3 border-b border-[#C1BCAC] pb-5">
          <LogoMark className="h-11 w-11 rounded-xl object-contain" />
          <div>
            <div className="font-serif text-2xl font-bold text-[#222222] leading-none">
              HINDUSTAN
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#878472]">
              Admin CMS Portal · Est. 1971
            </div>
          </div>
        </div>

        {!supabase && (
          <div className="mt-5 rounded-xl border border-[#C1BCAC] bg-[#222222] p-3.5 text-xs text-[#E7EAE4]">
            <p className="font-semibold text-[#C1BCAC]">
              Supabase Connection Required
            </p>
            <p className="mt-1 text-[#C1BCAC]">
              Configure <code className="font-mono">.env.local</code> with your
              Supabase project URL and anon key, run{" "}
              <code className="font-mono">supabase/schema.sql</code>, and create
              an Admin user in Supabase Authentication.
            </p>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#494331] mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hindustansawmill@gmail.com"
              className="w-full rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#494331] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#494331] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#C1BCAC] bg-[#DCE0D9]/60 px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#494331] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#222222] px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#E7EAE4] hover:bg-[#494331] transition-colors disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5 text-[#C1BCAC]" />
            <span>{loading ? "Signing In..." : "Sign In to Admin CMS"}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[#C1BCAC] pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#494331] hover:text-[#222222]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Timber Catalog</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
