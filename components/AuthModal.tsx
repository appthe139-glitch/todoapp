"use client";

import { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, LogOut, Mail, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Language } from "@/lib/types";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  userEmail: string | null;
}

export function AuthModal({
  open,
  onClose,
  language,
  userEmail,
}: AuthModalProps) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!open) return null;

  const supabase = getSupabaseBrowserClient();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setError(null);
    setInfo(null);

    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (otpError) throw otpError;

      setStep("otp");
      setInfo(
        language === "hi"
          ? `${email.trim()} पर लॉगिन लिंक भेज दिया गया है! ईमेल खोलकर लिंक पर टैप करें (अपने आप लॉगिन हो जाएगा), या OTP कोड मिला हो तो नीचे डालें।`
          : `Login link sent to ${email.trim()}! Tap the link in your email to sign in automatically, or enter an OTP code below.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send OTP"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !otp.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (verifyError) throw verifyError;

      setOtp("");
      setStep("email");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid or expired OTP"
      );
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl border border-stone-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Mail className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-stone-900">
              {language === "hi"
                ? "ईमेल OTP अकाउंट (Cloud Sync)"
                : "Email OTP Account (Cloud Sync)"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!supabase ? (
          <p className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900">
            {language === "hi"
              ? "Supabase कॉन्फ़िगर नहीं है। .env.local में Supabase URL और Key जोड़ें।"
              : "Supabase is not configured."}
          </p>
        ) : userEmail ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-900">
                  {language === "hi" ? "लॉगिन सक्रिय है" : "Signed in & Synced"}
                </p>
                <p className="truncate text-xs text-emerald-800">{userEmail}</p>
              </div>
            </div>

            <p className="text-xs text-stone-500">
              {language === "hi"
                ? "आपका पूरा शेड्यूल, हिसाब और चेकलिस्ट आपके इस ईमेल अकाउंट से सुरक्षित जुड़ा है। किसी भी नए फोन में इसी ईमेल से OTP डालकर डेटा वापस पा सकते हैं।"
                : "Your schedule, ledger, and checklist are synced to this email across devices."}
            </p>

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
        ) : step === "email" ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <p className="text-xs text-stone-500">
              {language === "hi"
                ? "अपना ईमेल डालें — हम आपके ईमेल पर 6-अंकों का OTP भेजेंगे ताकि आपका डेटा हमेशा सुरक्षित रहे।"
                : "Enter your email to receive a 6-digit OTP and sync your data across devices."}
            </p>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !email.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              {language === "hi" ? "लॉगिन लिंक / OTP भेजें" : "Send Login Link / OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            {info && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {info}
              </p>
            )}

            <div className="relative">
              <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={
                  language === "hi" ? "6-अंकों का OTP डालें" : "Enter 6-digit OTP"
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 pl-10 pr-3.5 py-2.5 text-sm font-semibold tracking-widest text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !otp.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {language === "hi" ? "OTP वेरिफाई करें" : "Verify & Sign In"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError(null);
              }}
              className="w-full text-center text-xs text-stone-500 hover:text-stone-800"
            >
              {language === "hi" ? "ईमेल बदलें" : "Change email"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
