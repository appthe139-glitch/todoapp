import { Language } from "./types";

export const COPY: Record<
  Language,
  {
    appName: string;
    subtitle: string;
    tabs: {
      dashboard: string;
      discipline: string;
      ledger: string;
      reminders: string;
    };
    stats: {
      todayIncome: string;
      todayExpense: string;
      netBalance: string;
      partnerFund: string;
      disciplineScore: string;
      streak: string;
      days: string;
    };
    voice: {
      tapToSpeak: string;
      listening: string;
      processing: string;
      placeholder: string;
      exampleHint: string;
      addManual: string;
      parseButton: string;
      micUnsupported: string;
    };
    checklist: {
      title: string;
      morningPlanning: string;
      morningDesc: string;
      top3Title: string;
      taskPlaceholder: string;
      appreciationTitle: string;
      appreciationDesc: string;
      zeroGossip: string;
      zeroGossipDesc: string;
      selfUpgrade: string;
      selfUpgradePlaceholder: string;
      nightReview: string;
      nightReviewDesc: string;
    };
    reminders: {
      title: string;
      enablePush: string;
      pushEnabled: string;
      pushBlocked: string;
      testNotification: string;
      morningLabel: string;
      afternoonLabel: string;
      nightLabel: string;
      partnerShareLabel: string;
      savedNote: string;
      installTitle: string;
      installDesc: string;
    };
    ledger: {
      recentTransactions: string;
      noTransactions: string;
      income: string;
      expense: string;
      partnerCut: string;
      amount: string;
      category: string;
      note: string;
      save: string;
    };
  }
> = {
  hi: {
    appName: "Dharma & Discipline",
    subtitle: "संकल्प, सेवा और हिसाब का दैनिक साथी",
    tabs: {
      dashboard: "डैशबोर्ड",
      discipline: "नियम",
      ledger: "हिसाब",
      reminders: "अलार्म",
    },
    stats: {
      todayIncome: "आज की आय",
      todayExpense: "आज का खर्च",
      netBalance: "शुद्ध बचत",
      partnerFund: "भगवान का हिस्सा / दान खाता",
      disciplineScore: "आज का अनुशासन",
      streak: "लगातार स्ट्रीक",
      days: "दिन",
    },
    voice: {
      tapToSpeak: "बोलकर लिखें",
      listening: "सुन रहा हूँ... बोलिए",
      processing: "AI समझ रहा है...",
      placeholder:
        'जैसे: "आज क्लाइंट से 15,000 रुपये आए और 450 रुपये पेट्रोल में खर्च हुए"',
      exampleHint:
        'बोलें या लिखें: "15000 income from client, 450 petrol expense"',
      addManual: "मैन्युअल जोड़ें",
      parseButton: "AI से जोड़ें",
      micUnsupported:
        "इस ब्राउज़र में Voice API उपलब्ध नहीं है — नीचे टाइप करके AI से जोड़ें।",
    },
    checklist: {
      title: "दैनिक धर्म और अनुशासन चेकलिस्ट",
      morningPlanning: "सुबह 30-मिनट प्लानिंग और विज़ुअलाइज़ेशन",
      morningDesc: "दिन की शुरुआत शांत मन और स्पष्ट लक्ष्य के साथ",
      top3Title: "आज के टॉप 3 ज़रूरी काम (Top 3 Priorities)",
      taskPlaceholder: "ज़रूरी काम लिखें...",
      appreciationTitle: "प्रशंसा और कृतज्ञता (5 लोगों को धन्यवाद/सराहना)",
      appreciationDesc: "हर दिन कम से कम 5 लोगों के अच्छे गुणों की सराहना करें",
      zeroGossip: "ज़ीरो गॉसिप / निंदा-रहित दिन",
      zeroGossipDesc: "आज किसी की बुराई या नकारात्मक चर्चा नहीं की",
      selfUpgrade: "1% डेली सेल्फ-अपग्रेड नोट",
      selfUpgradePlaceholder: "आज मैंने क्या नया सीखा या सुधारा?",
      nightReview: "रात्रि समीक्षा और कल का To-Do सेटअप",
      nightReviewDesc: "सोने से पहले हिसाब और अगले दिन की तैयारी",
    },
    reminders: {
      title: "स्मार्ट पुश रिमाइंडर और सेटिंग्स",
      enablePush: "बैकग्राउंड नोटिफिकेशन चालू करें",
      pushEnabled: "नोटिफिकेशन चालू हैं",
      pushBlocked: "ब्राउज़र में नोटिफिकेशन ब्लॉक हैं — सेटिंग्स से अनुमति दें",
      testNotification: "टेस्ट नोटिफिकेशन भेजें",
      morningLabel: "सुबह (प्लानिंग व लक्ष्य)",
      afternoonLabel: "दोपहर (सकारात्मकता व सराहना चेक)",
      nightLabel: "रात (समीक्षा व हिसाब-किताब)",
      partnerShareLabel: "भगवान का हिस्सा / दान प्रतिशत (%)",
      savedNote: "सेटिंग्स सुरक्षित हो गईं",
      installTitle: "मोबाइल ऐप की तरह इंस्टॉल करें (PWA)",
      installDesc:
        'Android Chrome में ⋮ मेन्यू -> "Add to Home Screen" और iPhone Safari में Share -> "Add to Home Screen" चुनें।',
    },
    ledger: {
      recentTransactions: "हाल के लेन-देन",
      noTransactions: "अभी कोई एंट्री नहीं है। माइक दबाकर बोलें या मैन्युअल जोड़ें।",
      income: "आय (Income)",
      expense: "खर्च (Expense)",
      partnerCut: "दान हिस्सा",
      amount: "रकम (₹)",
      category: "कैटेगरी",
      note: "विवरण",
      save: "जोड़ें",
    },
  },
  en: {
    appName: "Dharma & Discipline",
    subtitle: "Daily clarity, gratitude & mindful finance",
    tabs: {
      dashboard: "Home",
      discipline: "Checklist",
      ledger: "Ledger",
      reminders: "Reminders",
    },
    stats: {
      todayIncome: "Today's Income",
      todayExpense: "Today's Expenses",
      netBalance: "Net Balance",
      partnerFund: "God's Partner / Charity Fund",
      disciplineScore: "Today's Discipline",
      streak: "Active Streak",
      days: "days",
    },
    voice: {
      tapToSpeak: "Tap Mic to Log",
      listening: "Listening... speak naturally",
      processing: "Parsing with AI...",
      placeholder:
        'e.g. "Received 15,000 from client and spent 450 on petrol"',
      exampleHint: 'Try saying: "15000 client income, 450 petrol expense"',
      addManual: "Add Manually",
      parseButton: "Parse & Save",
      micUnsupported:
        "Web Speech API is unavailable in this browser — type below instead.",
    },
    checklist: {
      title: "Daily Discipline & Universal Laws",
      morningPlanning: "Morning 30-Min Planning & Visualization",
      morningDesc: "Start the day with calm intention and clear focus",
      top3Title: "Top 3 Priority Tasks",
      taskPlaceholder: "Write priority task...",
      appreciationTitle: "Giving & Appreciation Log (Up to 5 People)",
      appreciationDesc: "Genuinely appreciate 5 people today",
      zeroGossip: "Zero-Gossip & Negativity Streak",
      zeroGossipDesc: "Avoided criticism, gossip, and complaint today",
      selfUpgrade: "1% Daily Self-Upgrade Note",
      selfUpgradePlaceholder: "What did I learn or improve today?",
      nightReview: "Night Review & Next-Day To-Do Setup",
      nightReviewDesc: "Log expenses, reflect, and prepare tomorrow",
    },
    reminders: {
      title: "Smart Push Reminders & Settings",
      enablePush: "Enable Background Notifications",
      pushEnabled: "Push Notifications Active",
      pushBlocked: "Notifications blocked — allow them in browser settings",
      testNotification: "Send Test Notification",
      morningLabel: "Morning (Planning & Visualization)",
      afternoonLabel: "Afternoon (Giving & Positivity Check)",
      nightLabel: "Night (Daily Review & Expense Log)",
      partnerShareLabel: "Partner / Charity Share (%)",
      savedNote: "Settings saved",
      installTitle: "Install as Mobile App (PWA)",
      installDesc:
        'On Android Chrome tap ⋮ -> "Add to Home Screen". On iPhone Safari (iOS 16.4+) tap Share -> "Add to Home Screen".',
    },
    ledger: {
      recentTransactions: "Recent Transactions",
      noTransactions: "No entries yet. Tap the mic to speak or add manually.",
      income: "Income",
      expense: "Expense",
      partnerCut: "Partner Share",
      amount: "Amount (₹)",
      category: "Category",
      note: "Note",
      save: "Save Entry",
    },
  },
};
