"use client";

import { useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Globe,
  HelpCircle,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { submitFeatureRequest } from "@/lib/storage";
import { Language } from "@/lib/types";

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  userEmail: string | null;
  onToggleLanguage: () => void;
  onOpenAccount: () => void;
  onOpenReminders: () => void;
  onOpenTour: () => void;
}

export function MenuDrawer({
  open,
  onClose,
  language,
  userEmail,
  onToggleLanguage,
  onOpenAccount,
  onOpenReminders,
  onOpenTour,
}: MenuDrawerProps) {
  const [section, setSection] = useState<"main" | "help" | "feature">("main");
  const [reqTitle, setReqTitle] = useState("");
  const [reqDetails, setReqDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

  if (!open) return null;

  const handleClose = () => {
    setSection("main");
    setSentOk(false);
    setReqError(null);
    onClose();
  };

  const handleSubmitFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    setSending(true);
    setReqError(null);
    setSentOk(false);
    try {
      await submitFeatureRequest(reqTitle, reqDetails, userEmail);
      setReqTitle("");
      setReqDetails("");
      setSentOk(true);
    } catch (err) {
      setReqError(
        err instanceof Error ? err.message : "Failed to submit request"
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
        onClick={handleClose}
      />

      {/* Slide-in Drawer */}
      <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[#FAF8F5] shadow-2xl border-r border-stone-200">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-4">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Dharma & Discipline
            </h2>
            <p className="truncate text-[11px] text-stone-500 max-w-[200px]">
              {userEmail || (language === "hi" ? "अकाउंट मेन्यू" : "App Menu")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {section === "main" && (
            <>
              {/* Account */}
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenAccount();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-white p-3.5 text-left shadow-2xs hover:bg-stone-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <User className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {language === "hi" ? "अकाउंट" : "Account"}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {language === "hi"
                        ? "पासवर्ड बदलें या लॉगआउट करें"
                        : "Change password or sign out"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>

              {/* Reminders & Settings */}
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenReminders();
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-white p-3.5 text-left shadow-2xs hover:bg-stone-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {language === "hi"
                        ? "अलार्म व सेटिंग्स"
                        : "Reminders & Settings"}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {language === "hi"
                        ? "पुश नोटिफिकेशन व दान प्रतिशत"
                        : "Push alerts & Partner Share %"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>

              {/* Language */}
              <button
                type="button"
                onClick={onToggleLanguage}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-white p-3.5 text-left shadow-2xs hover:bg-stone-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {language === "hi" ? "भाषा (Language)" : "Language"}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {language === "hi" ? "अभी: हिन्दी" : "Current: English"}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">
                  {language === "hi" ? "EN" : "हिन्दी"}
                </span>
              </button>

              {/* Help Section */}
              <button
                type="button"
                onClick={() => setSection("help")}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-white p-3.5 text-left shadow-2xs hover:bg-stone-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                    <HelpCircle className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {language === "hi" ? "मदद (Help & Guide)" : "Help & Guide"}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {language === "hi"
                        ? "ऐप इस्तेमाल करने का तरीका"
                        : "How to use voice, alarms & list"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>

              {/* Feature Request */}
              <button
                type="button"
                onClick={() => {
                  setSection("feature");
                  setSentOk(false);
                  setReqError(null);
                }}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-200/80 bg-white p-3.5 text-left shadow-2xs hover:bg-stone-50"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                    <Lightbulb className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {language === "hi"
                        ? "नया फीचर सुझाएँ"
                        : "Request a Feature"}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {language === "hi"
                        ? "बताएँ ऐप में और क्या होना चाहिए"
                        : "Share ideas to improve the app"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {/* HELP VIEW */}
          {section === "help" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSection("main")}
                className="text-xs font-semibold text-amber-700 hover:underline"
              >
                ← {language === "hi" ? "मेन्यू पर वापस" : "Back to Menu"}
              </button>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3 text-xs text-stone-700 leading-relaxed">
                <h3 className="text-sm font-bold text-stone-900">
                  {language === "hi" ? "ऐप कैसे इस्तेमाल करें" : "Quick Help Guide"}
                </h3>
                <div>
                  <p className="font-semibold text-stone-900">
                    1. {language === "hi" ? "बोलकर हिसाब लिखें" : "Voice Ledger"}
                  </p>
                  <p className="text-stone-600">
                    {language === "hi"
                      ? "नीचे बीच वाले माइक बटन को दबाएँ और आय-व्यय एक साथ बोलें। हर आय का तय हिस्सा दान खाते में जुड़ जाता है।"
                      : "Tap the center Mic button and speak income/expenses together."}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-stone-900">
                    2. {language === "hi" ? "दैनिक शेड्यूल व अलार्म" : "Schedule & Alarms"}
                  </p>
                  <p className="text-stone-600">
                    {language === "hi"
                      ? "नियम → मेरा शेड्यूल में बोलकर अपना दिन तय करें। काम से 30m, 15m, 5m, 2m पहले आवाज़ और पॉप-अप मिलेगा।"
                      : "Speak your daily schedule and receive spoken + push reminders before tasks."}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-stone-900">
                    3. {language === "hi" ? "घर का सामान लिस्ट" : "Market Shopping List"}
                  </p>
                  <p className="text-stone-600">
                    {language === "hi"
                      ? "सामान टैब में बोलकर वह चीज़ें नोट करें जो घर में खत्म हो गई हैं।"
                      : "Speak items that ran out at home so you never forget at the store."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenTour();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {language === "hi" ? "ऐप टूर दोबारा देखें" : "Replay App Tour"}
                </button>
              </div>
            </div>
          )}

          {/* FEATURE REQUEST VIEW */}
          {section === "feature" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSection("main")}
                className="text-xs font-semibold text-amber-700 hover:underline"
              >
                ← {language === "hi" ? "मेन्यू पर वापस" : "Back to Menu"}
              </button>

              <form
                onSubmit={handleSubmitFeature}
                className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3"
              >
                <h3 className="text-sm font-bold text-stone-900">
                  {language === "hi"
                    ? "नया फीचर रिक्वेस्ट भेजें"
                    : "Submit a Feature Request"}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {language === "hi"
                    ? "आप अपने सुझाव यहाँ लिखें — हम उन्हें अगले अपडेट में जोड़ने की कोशिश करेंगे।"
                    : "Tell us what feature would help you most."}
                </p>

                <input
                  type="text"
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder={
                    language === "hi"
                      ? "फीचर का नाम (जैसे: PDF बिल, बजट अलर्ट)"
                      : "Feature title (e.g. Budget alert, PDF)"
                  }
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={reqDetails}
                  onChange={(e) => setReqDetails(e.target.value)}
                  placeholder={
                    language === "hi"
                      ? "विस्तार से बताएं (वैकल्पिक)..."
                      : "Describe how it should work (optional)..."
                  }
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                />

                {reqError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {reqError}
                  </p>
                )}

                {sentOk && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {language === "hi"
                        ? "धन्यवाद! आपकी फीचर रिक्वेस्ट सेव हो गई है।"
                        : "Thank you! Your feature request has been saved."}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending || !reqTitle.trim()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {language === "hi" ? "रिक्वेस्ट भेजें" : "Submit Request"}
                </button>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
