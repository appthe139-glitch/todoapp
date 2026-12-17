"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, LogOut, Mail, X } from "lucide-react";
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
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const supabase = getSupabaseBrowserClient();

  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setError(null);

    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (authError) throw authError;

      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "ईमेल भेजने में समस्या आई।"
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
      setSent(false);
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
              {language === "hi" ? "अकाउंट लॉगिन" : "Account Sign In"}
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
        ) : !sent ? (
          <form onSubmit={handleSendLink} className="space-y-3">
            <p className="text-xs text-stone-600 leading-relaxed">
              {language === "hi"
                ? "अपना ईमेल डालें। हम आपके ईमेल पर एक कन्फर्मेशन लिंक भेजेंगे, जिस पर क्लिक करते ही आपका अकाउंट लॉगिन हो जाएगा।"
                : "Enter your email. We will send a confirmation link — click it to sign in automatically."}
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
              {language === "hi" ? "कन्फर्मेशन लिंक भेजें" : "Send Confirmation Link"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 leading-relaxed">
                {language === "hi" ? (
                  <>
                    <strong className="font-semibold">{email.trim()}</strong> पर
                    कन्फर्मेशन ईमेल भेज दी गई है। कृपया अपना ईमेल खोलें और
                    कन्फर्म लिंक पर क्लिक करें — आपका अकाउंट लॉगिन हो जाएगा।
                  </>
                ) : (
                  <>
                    A confirmation email has been sent to{" "}
                    <strong className="font-semibold">{email.trim()}</strong>.
                    Open your inbox and click the confirmation link to sign in.
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSent(false);
                setError(null);
              }}
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              {language === "hi" ? "दूसरा ईमेल डालें" : "Use another email"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
