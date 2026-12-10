"use client";

import { useState } from "react";
import {
  BellRing,
  CheckCircle2,
  ChevronRight,
  Languages,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { TRANSLATIONS, type AppLanguage } from "@/lib/i18n/translations";

interface OnboardingModalProps {
  open: boolean;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  onEnableAlerts: () => Promise<boolean>;
  onComplete: () => void;
}

export function OnboardingModal({
  open,
  lang,
  onChangeLang,
  onEnableAlerts,
  onComplete,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0); // 0, 1, 2 = 3 steps; 3 = notification prompt
  const [alertsGranted, setAlertsGranted] = useState(false);
  const [requesting, setRequesting] = useState(false);

  if (!open) return null;

  const t = TRANSLATIONS[lang];

  const steps = [
    {
      icon: Upload,
      accent: "from-sky-500 to-cyan-500",
      title: t.onboarding.step1Title,
      desc: t.onboarding.step1Desc,
    },
    {
      icon: Sparkles,
      accent: "from-indigo-500 to-violet-500",
      title: t.onboarding.step2Title,
      desc: t.onboarding.step2Desc,
    },
    {
      icon: BellRing,
      accent: "from-amber-500 to-rose-500",
      title: t.onboarding.step3Title,
      desc: t.onboarding.step3Desc,
    },
  ];

  const handleEnableNotifications = async () => {
    setRequesting(true);
    try {
      const ok = await onEnableAlerts();
      setAlertsGranted(ok);
      if (ok) {
        setTimeout(onComplete, 650);
      }
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-0 sm:p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 pb-safe">
        {/* Top bar: Language Toggle + Skip */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeLang(lang === "en" ? "ml" : "en")}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <Languages className="h-3.5 w-3.5 text-sky-500" />
            {lang === "en" ? "മലയാളം" : "English"}
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            {t.onboarding.skip}
          </button>
        </div>

        {step < 3 ? (
          <div className="mt-6 text-center">
            {(() => {
              const current = steps[step];
              const Icon = current.icon;
              return (
                <>
                  <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br ${current.accent} text-white shadow-lg`}
                  >
                    <Icon className="h-8 w-8" />
                  </div>
                  <h2 className="mt-5 text-lg font-extrabold tracking-tight">
                    {current.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {current.desc}
                  </p>
                </>
              );
            })()}

            {/* Progress Dots */}
            <div className="mt-6 flex items-center justify-center gap-2">
              {[0, 1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-2 rounded-full transition-all ${
                    step === dot
                      ? "w-6 bg-sky-500"
                      : "w-2 bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>

            <div className="mt-6 flex items-center gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  {t.onboarding.back}
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25"
              >
                {t.onboarding.next}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white shadow-lg">
              {alertsGranted ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : (
                <ShieldCheck className="h-8 w-8" />
              )}
            </div>
            <h2 className="mt-5 text-lg font-extrabold tracking-tight">
              {t.onboarding.notifyTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.onboarding.notifyDesc}
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={requesting || alertsGranted}
                onClick={handleEnableNotifications}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-amber-500/25 disabled:opacity-70"
              >
                <BellRing className="h-4 w-4" />
                {alertsGranted
                  ? t.onboarding.alertsEnabledLabel
                  : t.onboarding.allowAlertsBtn}
              </button>

              <button
                type="button"
                onClick={onComplete}
                className="w-full rounded-2xl bg-slate-100 py-3 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                {t.onboarding.finish}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
