"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Language } from "@/lib/types";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  userEmail: string | null;
  fullscreen?: boolean;
}

export function AuthModal({
  open,
  onClose,
  language,
  userEmail,
  fullscreen = false,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const supabase = getSupabaseBrowserClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim() || !password) return;
    setBusy(true);
    setError(null);

    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Signup failed");
        }

        if (data.fallbackToClient) {
          const { error: signUpError } = await supabase.auth.signUp({
            email: email.trim(),
            password,
          });
          if (signUpError) throw signUpError;
        }
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;

      setPassword("");
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      const lower = msg.toLowerCase();
      if (lower.includes("invalid login credentials")) {
        setError(
          language === "hi"
            ? "ईमेल या पासवर्ड गलत है। पहली बार आ रहे हैं तो 'नया अकाउंट' चुनें।"
            : "Invalid email or password. Switch to Create Account if you are new."
        );
      } else if (lower.includes("already been registered") || lower.includes("already registered")) {
        setError(
          language === "hi"
            ? "यह ईमेल पहले से रजिस्टर्ड है। कृपया 'लॉगिन' चुनें।"
            : "This email is already registered. Please Sign In."
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setBusy(true);
    try {
      await supabase.auth.signOut();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const card = (
    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-bold text-stone-900">
              {fullscreen
                ? "Dharma & Discipline"
                : language === "hi"
                  ? "अकाउंट"
                  : "Account"}
            </h3>
            {fullscreen && (
              <p className="text-[11px] text-stone-500">
                {language === "hi"
                  ? "शुरू करने के लिए लॉगिन या नया अकाउंट बनाएँ"
                  : "Sign in or create an account to continue"}
              </p>
            )}
          </div>
        </div>
        {!fullscreen && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {!supabase ? (
        <p className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900">
          {language === "hi"
            ? "Supabase कॉन्फ़िगर नहीं है।"
            : "Supabase is not configured."}
        </p>
      ) : userEmail ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-900">
                {language === "hi" ? "अकाउंट लॉगिन है" : "Signed In"}
              </p>
              <p className="truncate text-xs text-emerald-800">{userEmail}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
          >
            <LogOut className="h-4 w-4" />
            {language === "hi" ? "लॉगआउट करें" : "Sign Out"}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "signin"
                  ? "bg-white text-stone-900 shadow-2xs"
                  : "text-stone-600"
              }`}
            >
              {language === "hi" ? "लॉगिन" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-amber-700 shadow-2xs"
                  : "text-stone-600"
              }`}
            >
              {language === "hi" ? "नया अकाउंट" : "Create Account"}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={language === "hi" ? "आपका ईमेल" : "Your email"}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 pl-10 pr-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  language === "hi"
                    ? "पासवर्ड (कम से कम 6 अक्षर)"
                    : "Password (min 6 characters)"
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 pl-10 pr-10 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 p-0.5 text-stone-400 hover:text-stone-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !email.trim() || password.length < 6}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signin"
                ? language === "hi"
                  ? "लॉगिन करें"
                  : "Sign In"
                : language === "hi"
                  ? "अकाउंट बनाएँ"
                  : "Create Account"}
            </button>
          </form>
        </div>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
        {card}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4">
      {card}
    </div>
  );
}
