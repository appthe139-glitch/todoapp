"use client";

import { useMemo } from "react";
import { BarChart3, Download, Share2 } from "lucide-react";
import {
  calculateDisciplineScore,
  DailyDiscipline,
  Language,
  Transaction,
} from "@/lib/types";

interface AnalyticsPanelProps {
  transactions: Transaction[];
  disciplineMap: Record<string, DailyDiscipline>;
  language: Language;
  totalPartnerFund: number;
  totalSevaPaid: number;
}

export function AnalyticsPanel({
  transactions,
  disciplineMap,
  language,
  totalPartnerFund,
  totalSevaPaid,
}: AnalyticsPanelProps) {
  const { last7Days, categoryTotals, monthlyIncome, monthlyExpense } =
    useMemo(() => {
      const days: { label: string; score: number }[] = [];
      const cursor = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(cursor);
        d.setDate(cursor.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(d.getDate()).padStart(2, "0")}`;
        const label = d.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", {
          weekday: "short",
        });
        const entry = disciplineMap[key];
        days.push({
          label,
          score: entry ? calculateDisciplineScore(entry) : 0,
        });
      }

      const now = new Date();
      const monthPrefix = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, "0")}`;

      let mInc = 0;
      let mExp = 0;
      const cats: Record<string, number> = {};

      for (const tx of transactions) {
        if (tx.createdAt.slice(0, 7) === monthPrefix) {
          if (tx.type === "income") mInc += tx.amount;
          else if (tx.type === "expense") {
            mExp += tx.amount;
            cats[tx.category] = (cats[tx.category] || 0) + tx.amount;
          }
        }
      }

      const sortedCats = Object.entries(cats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      return {
        last7Days: days,
        categoryTotals: sortedCats,
        monthlyIncome: mInc,
        monthlyExpense: mExp,
      };
    }, [transactions, disciplineMap, language]);

  const handleExportCsv = () => {
    const header = "Date,Type,Category,Amount,PartnerShare,Note\n";
    const rows = transactions
      .map(
        (t) =>
          `${t.createdAt.slice(0, 10)},${t.type},"${t.category.replace(
            /"/g,
            '""'
          )}",${t.amount},${t.partnerShareAmount},"${t.note.replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dharma-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleWhatsAppShare = () => {
    const text =
      language === "hi"
        ? `*Dharma & Discipline मासिक रिपोर्ट*\n• कुल आय (इस माह): ₹${monthlyIncome.toLocaleString(
            "en-IN"
          )}\n• कुल खर्च (इस माह): ₹${monthlyExpense.toLocaleString(
            "en-IN"
          )}\n• कुल दान किया: ₹${totalSevaPaid.toLocaleString(
            "en-IN"
          )}\n• शेष दान खाता: ₹${totalPartnerFund.toLocaleString("en-IN")}`
        : `*Dharma & Discipline Monthly Summary*\n• Monthly Income: ₹${monthlyIncome.toLocaleString(
            "en-IN"
          )}\n• Monthly Expenses: ₹${monthlyExpense.toLocaleString(
            "en-IN"
          )}\n• Total Seva Donated: ₹${totalSevaPaid.toLocaleString(
            "en-IN"
          )}\n• Available Partner Fund: ₹${totalPartnerFund.toLocaleString(
            "en-IN"
          )}`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const maxCat = categoryTotals[0]?.[1] || 1;

  return (
    <div className="space-y-4">
      {/* Monthly Overview + Export */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-stone-900">
              {language === "hi" ? "मासिक विश्लेषण" : "Monthly Analytics"}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
            >
              <Download className="h-3 w-3" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
            >
              <Share2 className="h-3 w-3" />
              WhatsApp
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <p className="text-[11px] text-emerald-800">
              {language === "hi" ? "इस माह की आय" : "Monthly Income"}
            </p>
            <p className="mt-0.5 text-base font-bold text-emerald-900">
              ₹{monthlyIncome.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl bg-rose-50 p-3">
            <p className="text-[11px] text-rose-800">
              {language === "hi" ? "इस माह का खर्च" : "Monthly Expense"}
            </p>
            <p className="mt-0.5 text-base font-bold text-rose-900">
              ₹{monthlyExpense.toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* 7-Day Discipline Bar Chart */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs">
        <h3 className="mb-3 text-sm font-semibold text-stone-900">
          {language === "hi"
            ? "पिछले 7 दिनों का अनुशासन (%)"
            : "7-Day Discipline Consistency (%)"}
        </h3>
        <div className="flex items-end justify-between gap-2 h-28 pt-2">
          {last7Days.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-medium text-stone-500">
                {d.score}%
              </span>
              <div className="w-full max-w-[24px] h-16 rounded-t-lg bg-stone-100 flex items-end overflow-hidden">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-amber-600 to-emerald-500 transition-all"
                  style={{ height: `${Math.max(4, d.score)}%` }}
                />
              </div>
              <span className="text-[10px] text-stone-600">{d.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Category Breakdown */}
      {categoryTotals.length > 0 && (
        <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs space-y-2.5">
          <h3 className="text-sm font-semibold text-stone-900">
            {language === "hi"
              ? "खर्च की प्रमुख श्रेणियाँ"
              : "Top Expense Categories"}
          </h3>
          {categoryTotals.map(([cat, amt]) => (
            <div key={cat} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-stone-700">{cat}</span>
                <span className="font-semibold text-stone-900">
                  ₹{amt.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{ width: `${Math.round((amt / maxCat) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
