"use client";

import { AlarmClock, ArrowRight, HandHeart, Mic, ShoppingBag } from "lucide-react";
import { Language } from "@/lib/types";
import { NityaLogo } from "./NityaLogo";

interface SplashScreenProps {
  language: Language;
  onToggleLanguage: () => void;
  onGetStarted: () => void;
  onSignIn: () => void;
}

export function SplashScreen({
  language,
  onToggleLanguage,
  onGetStarted,
  onSignIn,
}: SplashScreenProps) {
  const features =
    language === "hi"
      ? [
          {
            icon: <AlarmClock className="h-4 w-4 text-amber-600" />,
            title: "बोलकर शेड्यूल और अलार्म",
            desc: "समय से पहले आवाज़ व पॉप-अप से याद दिलाना",
          },
          {
            icon: <Mic className="h-4 w-4 text-emerald-600" />,
            title: "बोलकर आय-व्यय व दान खाता",
            desc: "हर आय से भगवान का हिस्सा अपने आप अलग",
          },
          {
            icon: <ShoppingBag className="h-4 w-4 text-orange-600" />,
            title: "घर का सामान व बाज़ार लिस्ट",
            desc: "जो खत्म हो तुरंत बोलकर नोट करें",
          },
        ]
      : [
          {
            icon: <AlarmClock className="h-4 w-4 text-amber-600" />,
            title: "Voice Schedule & Smart Alarms",
            desc: "Spoken & pop-up reminders before every task",
          },
          {
            icon: <Mic className="h-4 w-4 text-emerald-600" />,
            title: "Voice Expense & Partner Fund",
            desc: "Automatically sets aside your Seva share",
          },
          {
            icon: <ShoppingBag className="h-4 w-4 text-orange-600" />,
            title: "Voice Home & Market List",
            desc: "Never forget what ran out at home",
          },
        ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between px-5 py-6">
      {/* Top Language Toggle */}
      <div className="mx-auto flex w-full max-w-md justify-end">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50"
        >
          {language === "hi" ? "English" : "हिन्दी"}
        </button>
      </div>

      {/* Center Brand Hero */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center my-auto py-6">
        <div className="relative mb-5">
          <div className="absolute -inset-3 rounded-full bg-amber-400/20 blur-xl" />
          <div className="relative rounded-3xl shadow-xl">
            <NityaLogo size={88} />
          </div>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-stone-900">
          Nitya
        </h1>
        <p className="mt-1.5 text-sm font-medium text-amber-800">
          {language === "hi"
            ? "संकल्प, समय और हिसाब का दैनिक साथी"
            : "Your daily companion for discipline, time & mindful finance"}
        </p>

        {/* Feature Highlights */}
        <div className="mt-7 w-full space-y-2.5 text-left">
          {features.map((f, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white px-4 py-3 shadow-2xs"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-50 border border-stone-100">
                {f.icon}
              </span>
              <div>
                <p className="text-xs font-bold text-stone-900">{f.title}</p>
                <p className="text-[11px] text-stone-500">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="mx-auto w-full max-w-md space-y-3 pb-2">
        <button
          type="button"
          onClick={onGetStarted}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-600/25 transition hover:bg-amber-700 active:scale-[0.99]"
        >
          <span>{language === "hi" ? "Get Started — शुरू करें" : "Get Started"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onSignIn}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <HandHeart className="h-3.5 w-3.5 text-amber-600" />
          {language === "hi"
            ? "पहले से अकाउंट है? लॉगिन करें"
            : "Already have an account? Sign In"}
        </button>
      </div>
    </div>
  );
}
