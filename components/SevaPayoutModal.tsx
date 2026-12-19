"use client";

import { useState } from "react";
import { HandHeart, Loader2, X } from "lucide-react";
import { Language } from "@/lib/types";

interface SevaPayoutModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  availableBalance: number;
  onSaveSeva: (amount: number, note: string) => Promise<void>;
}

export function SevaPayoutModal({
  open,
  onClose,
  language,
  availableBalance,
  onSaveSeva,
}: SevaPayoutModalProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    setSaving(true);
    try {
      await onSaveSeva(
        num,
        note.trim() || (language === "hi" ? "सेवा / दान" : "Seva / Charity")
      );
      setAmount("");
      setNote("");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl border border-stone-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <HandHeart className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-stone-900">
              {language === "hi"
                ? "दान / सेवा भुगतान दर्ज करें"
                : "Log Seva / Charity Paid"}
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

        <p className="mb-3 rounded-2xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {language === "hi"
            ? `उपलब्ध दान खाता बैलेंस: ₹${availableBalance.toLocaleString("en-IN")}`
            : `Available Partner Fund: ₹${availableBalance.toLocaleString("en-IN")}`}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="number"
            required
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={language === "hi" ? "दान की राशि (₹)" : "Amount donated (₹)"}
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              language === "hi"
                ? "कहाँ सेवा / दान किया (जैसे: गौशाला, भोजन, मंदिर)"
                : "Where donated (e.g. Food drive, Temple, NGO)"
            }
            className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving || !amount}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {language === "hi" ? "सेवा दर्ज करें" : "Save Seva Entry"}
          </button>
        </form>
      </div>
    </div>
  );
}
