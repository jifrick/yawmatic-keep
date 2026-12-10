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
  const [step, setStep] = useState(0);
  const [alertsGranted, setAlertsGranted] = useState(false);
  const [requesting, setRequesting] = useState(false);

  if (!open) return null;

  const t = TRANSLATIONS[lang];

  const steps = [
    {
      icon: Upload,
      kicker: "01 / CAPTURE",
      title: t.onboarding.step1Title,
      desc: t.onboarding.step1Desc,
    },
    {
      icon: Sparkles,
      kicker: "02 / AI EXTRACTION",
      title: t.onboarding.step2Title,
      desc: t.onboarding.step2Desc,
    },
    {
      icon: BellRing,
      kicker: "03 / AUTO ALERTS",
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-md">
      <div className="yawmatic-card-glow w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-white/10 bg-[#0F0F10] p-6 text-[#F2F2F2] shadow-2xl pb-safe">
        {/* Top bar: Language Toggle + Skip */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeLang(lang === "en" ? "ml" : "en")}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-bold text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
          >
            <Languages className="h-3.5 w-3.5 text-[#FF5A1F]" />
            {lang === "en" ? "മലയാളം" : "English"}
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-semibold text-[#BFC2C7] transition hover:text-[#FF5A1F]"
          >
            {t.onboarding.skip}
          </button>
        </div>

        {step < 3 ? (
          <div className="mt-7 text-center">
            {(() => {
              const current = steps[step];
              const Icon = current.icon;
              return (
                <>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#FF5A1F]/30 bg-[#FF5A1F]/15 text-[#FF5A1F]">
                    <Icon className="h-7 w-7" />
                  </div>
                  <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF5A1F]">
                    {current.kicker}
                  </p>
                  <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight">
                    {current.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#BFC2C7]">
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
                  className={`h-1.5 rounded-full transition-all ${
                    step === dot ? "w-6 bg-[#FF5A1F]" : "w-2 bg-white/15"
                  }`}
                />
              ))}
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="rounded-xl border border-white/15 px-4 py-3 text-xs font-bold text-[#BFC2C7] transition hover:border-white/30"
                >
                  {t.onboarding.back}
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FF5A1F] py-3.5 text-sm font-extrabold text-[#161311] shadow-[0_10px_24px_rgba(255,90,31,0.28)] transition hover:bg-[#FF7548]"
              >
                {t.onboarding.next}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#FF5A1F]/30 bg-[#FF5A1F]/15 text-[#FF5A1F]">
              {alertsGranted ? (
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
              ) : (
                <ShieldCheck className="h-7 w-7" />
              )}
            </div>
            <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF5A1F]">
              04 / STAY READY
            </p>
            <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight">
              {t.onboarding.notifyTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#BFC2C7]">
              {t.onboarding.notifyDesc}
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={requesting || alertsGranted}
                onClick={handleEnableNotifications}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-3.5 text-sm font-extrabold text-[#161311] shadow-[0_10px_24px_rgba(255,90,31,0.28)] transition hover:bg-[#FF7548] disabled:opacity-70"
              >
                <BellRing className="h-4 w-4" />
                {alertsGranted
                  ? t.onboarding.alertsEnabledLabel
                  : t.onboarding.allowAlertsBtn}
              </button>

              <button
                type="button"
                onClick={onComplete}
                className="w-full rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-[#F2F2F2] transition hover:border-white/30"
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
