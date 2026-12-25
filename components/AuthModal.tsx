"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { Language } from "@/lib/types";
import { NityaLogo } from "./NityaLogo";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  userEmail: string | null;
  fullscreen?: boolean;
  initialMode?: "signin" | "signup";
  onBackToSplash?: () => void;
  recoveryMode?: boolean;
  onRecoveryComplete?: () => void;
}

export function AuthModal({
  open,
  onClose,
  language,
  userEmail,
  fullscreen = false,
  initialMode = "signin",
  onBackToSplash,
  recoveryMode = false,
  onRecoveryComplete,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(initialMode);
  const [changingPassword, setChangingPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!open) return null;

  const supabase = getSupabaseBrowserClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setError(null);
    setInfo(null);

    try {
      if (mode === "forgot") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
          }
        );
        if (resetError) throw resetError;

        setInfo(
          language === "hi"
            ? `${email.trim()} पर पासवर्ड रीसेट लिंक भेज दिया गया है। ईमेल खोलकर लिंक पर क्लिक करें और नया पासवर्ड सेट करें।`
            : `Password reset link sent to ${email.trim()}. Open your email and click the link to set a new password.`
        );
        return;
      }

      if (!password) return;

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
      } else if (
        lower.includes("already been registered") ||
        lower.includes("already registered")
      ) {
        setError(
          language === "hi"
            ? "यह ईमेल पहले से रजिस्टर्ड है। कृपया 'लॉगिन' चुनें।"
            : "This email is already registered. Please Sign In."
        );
      } else if (lower.includes("rate limit")) {
        setError(
          language === "hi"
            ? "ईमेल भेजने की सीमा पूरी हो गई है। कृपया 1 घंटे बाद पुनः प्रयास करें।"
            : "Email rate limit exceeded. Please try again in an hour."
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || password.length < 6) return;
    if (password !== confirmPassword) {
      setError(
        language === "hi"
          ? "दोनों पासवर्ड एक जैसे नहीं हैं।"
          : "Passwords do not match."
      );
      return;
    }

    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;

      setPassword("");
      setConfirmPassword("");
      setChangingPassword(false);
      setInfo(
        language === "hi"
          ? "पासवर्ड सफलतापूर्वक बदल दिया गया है!"
          : "Password updated successfully!"
      );
      if (recoveryMode) {
        onRecoveryComplete?.();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password"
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
      setChangingPassword(false);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const showPasswordForm = recoveryMode || (Boolean(userEmail) && changingPassword);

  const card = (
    <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-stone-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          {fullscreen && !showPasswordForm ? (
            <NityaLogo size={38} />
          ) : (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              {showPasswordForm ? (
                <KeyRound className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
            </span>
          )}
          <div>
            <h3 className="font-bold text-stone-900">
              {showPasswordForm
                ? language === "hi"
                  ? "नया पासवर्ड सेट करें"
                  : "Set New Password"
                : fullscreen
                  ? "Nitya"
                  : language === "hi"
                    ? "अकाउंट"
                    : "Account"}
            </h3>
            {fullscreen && !showPasswordForm && (
              <p className="text-[11px] text-stone-500">
                {language === "hi"
                  ? "शुरू करने के लिए लॉगिन या नया अकाउंट बनाएँ"
                  : "Sign in or create an account to continue"}
              </p>
            )}
          </div>
        </div>
        {fullscreen && onBackToSplash && !recoveryMode && (
          <button
            type="button"
            onClick={onBackToSplash}
            className="text-xs font-semibold text-stone-500 hover:text-stone-800"
          >
            ← {language === "hi" ? "वापस" : "Back"}
          </button>
        )}
        {!fullscreen && !recoveryMode && (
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
      ) : showPasswordForm ? (
        <form onSubmit={handleUpdatePassword} className="space-y-3">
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
                  ? "नया पासवर्ड (कम से कम 6 अक्षर)"
                  : "New password (min 6 chars)"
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

          <div className="relative">
            <KeyRound className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={
                language === "hi"
                  ? "नया पासवर्ड दोबारा डालें"
                  : "Confirm new password"
              }
              className="w-full rounded-2xl border border-stone-200 bg-stone-50 pl-10 pr-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || password.length < 6 || confirmPassword.length < 6}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {language === "hi" ? "पासवर्ड सेव करें" : "Save New Password"}
          </button>

          {!recoveryMode && (
            <button
              type="button"
              onClick={() => {
                setChangingPassword(false);
                setError(null);
              }}
              className="w-full text-center text-xs text-stone-500 hover:text-stone-800"
            >
              {language === "hi" ? "वापस जाएँ" : "Cancel"}
            </button>
          )}
        </form>
      ) : userEmail ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-900">
                {language === "hi" ? "अकाउंट लॉगिन है" : "Signed In"}
              </p>
              <p className="truncate text-xs text-emerald-800">{userEmail}</p>
            </div>
          </div>

          {info && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {info}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setChangingPassword(true);
              setError(null);
              setInfo(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            <KeyRound className="h-4 w-4" />
            {language === "hi" ? "पासवर्ड बदलें" : "Change Password"}
          </button>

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
      ) : mode === "forgot" ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <p className="text-xs text-stone-600 leading-relaxed">
            {language === "hi"
              ? "अपना रजिस्टर्ड ईमेल डालें। हम आपको नया पासवर्ड बनाने का लिंक भेजेंगे।"
              : "Enter your registered email. We will send a link to reset your password."}
          </p>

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

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          {info && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800 leading-relaxed">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !email.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {language === "hi" ? "रीसेट लिंक भेजें" : "Send Reset Link"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setInfo(null);
            }}
            className="w-full text-center text-xs text-stone-500 hover:text-stone-800"
          >
            {language === "hi" ? "लॉगिन पर वापस जाएँ" : "Back to Sign In"}
          </button>
        </form>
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

            {mode === "signin" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-xs font-medium text-amber-700 hover:underline"
                >
                  {language === "hi" ? "पासवर्ड भूल गए?" : "Forgot password?"}
                </button>
              </div>
            )}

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
