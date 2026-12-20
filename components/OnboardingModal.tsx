"use client";

import { useState } from "react";
import { AlarmClock, ArrowRight, HandHeart, Mic, Sparkles, X } from "lucide-react";
import { Language } from "@/lib/types";

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export function OnboardingModal({
  open,
  onClose,
  language,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const slides =
    language === "hi"
      ? [
          {
            icon: <Mic className="h-7 w-7 text-amber-600" />,
            title: "बोलकर हिसाब लिखें",
            desc: "नीचे बीच वाले माइक बटन को दबाकर बोलें — जैसे '15,000 क्लाइंट से आए और 450 पेट्रोल खर्च'। आय, खर्च और भगवान का हिस्सा अपने आप अलग हो जाएगा।",
          },
          {
            icon: <AlarmClock className="h-7 w-7 text-amber-600" />,
            title: "बोलकर पूरा शेड्यूल और अलार्म बनाएँ",
            desc: "नियम टैब में अपना पूरा दिन एक साथ बोल दें। काम से 30m, 15m, 5m और 2m पहले ऐप आपको बोलकर व पॉप-अप से याद दिलाएगा।",
          },
          {
            icon: <HandHeart className="h-7 w-7 text-amber-600" />,
            title: "भगवान का हिस्सा (सेवा/दान खाता)",
            desc: "हर आय का तय प्रतिशत (10%) अलग दान खाते में जुड़ता है, और आप कभी भी 'दान दर्ज करें' से अपनी सेवा का हिसाब रख सकते हैं।",
          },
        ]
      : [
          {
            icon: <Mic className="h-7 w-7 text-amber-600" />,
            title: "Log Expenses by Voice",
            desc: "Tap the center Mic button and speak naturally. Income, expenses, and God's Partner Share are separated automatically.",
          },
          {
            icon: <AlarmClock className="h-7 w-7 text-amber-600" />,
            title: "Voice Schedule & Pre-Reminders",
            desc: "Speak your entire daily routine in one go and get spoken + pop-up alerts 30m, 15m, 5m, and 2m before every task.",
          },
          {
            icon: <HandHeart className="h-7 w-7 text-amber-600" />,
            title: "God's Partner / Seva Fund",
            desc: "Every income sets aside your chosen % for charity/seva, and you can log donations anytime to track your balance.",
          },
        ];

  const current = slides[step];
  const isLast = step === slides.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-stone-200">
        <div className="flex items-center justify-between mb-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            <Sparkles className="h-3 w-3" />
            {step + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-stone-400 hover:bg-stone-100"
            aria-label="Skip onboarding"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center py-3">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200">
            {current.icon}
          </div>
          <h3 className="text-base font-bold text-stone-900">{current.title}</h3>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            {current.desc}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {slides.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? "w-5 bg-amber-600" : "w-1.5 bg-stone-200"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            {isLast
              ? language === "hi"
                ? "शुरू करें"
                : "Get Started"
              : language === "hi"
                ? "आगे"
                : "Next"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
