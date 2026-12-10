"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell,
  Cloud,
  Database,
  ExternalLink,
  KeyRound,
  Languages,
  Lock,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { VaultSettings } from "@/types/vault";
import { hashPin } from "@/lib/storage/indexedDb";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { enableBackgroundWebPush } from "@/lib/notifications/webPushClient";
import { TRANSLATIONS, type AppLanguage } from "@/lib/i18n/translations";

interface SettingsSheetProps {
  open: boolean;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  userEmail: string | null;
  settings: VaultSettings;
  storageBytes: number;
  documentCount: number;
  onClose: () => void;
  onUpdateSettings: (next: VaultSettings) => Promise<void>;
  onSyncNow: () => Promise<{ syncedCount: number; error?: string }>;
  onLoadDemoDocs: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsSheet({
  open,
  lang,
  onChangeLang,
  userEmail,
  settings,
  storageBytes,
  documentCount,
  onClose,
  onUpdateSettings,
  onSyncNow,
  onLoadDemoDocs,
  onSignOut,
}: SettingsSheetProps) {
  const [pinDraft, setPinDraft] = useState("");
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  if (!open) return null;

  const t = TRANSLATIONS[lang];
  const supabaseConfigured = isSupabaseConfigured();

  const applyTheme = async (theme: VaultSettings["theme"]) => {
    try {
      localStorage.setItem("yawmatic_theme", theme);
      const isDark =
        theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // Ignore storage restrictions
    }
    await onUpdateSettings({ ...settings, theme });
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      setPinStatus("Enter exactly 4 digits.");
      return;
    }
    const digest = await hashPin(pinDraft);
    await onUpdateSettings({
      ...settings,
      pinEnabled: true,
      pinHash: digest,
    });
    setPinDraft("");
    setPinStatus("4-digit App Lock enabled locally.");
  };

  const handleDisablePin = async () => {
    await onUpdateSettings({
      ...settings,
      pinEnabled: false,
      pinHash: null,
    });
    setPinStatus("App Lock turned off.");
  };

  const handleToggleNotifications = async () => {
    if (!settings.notificationsEnabled) {
      const result = await enableBackgroundWebPush();
      await onUpdateSettings({
        ...settings,
        notificationsEnabled: result.permission === "granted",
      });
    } else {
      await onUpdateSettings({ ...settings, notificationsEnabled: false });
    }
  };

  const handleGoogleSignIn = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setSyncing(true);
    setSyncMessage(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      setSyncing(false);
      setSyncMessage(error.message);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    const result = await onSyncNow();
    setSyncing(false);
    setSyncMessage(
      result.error
        ? result.error
        : `Synced ${result.syncedCount} document metadata record(s) to Supabase.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[90vh] overflow-y-auto pb-safe">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div>
            <h2 className="text-base font-bold">{t.settings.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.settings.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Local Storage Stats */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-100/80 p-3.5 dark:bg-slate-800/70">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-sky-500" />
              <div>
                <p className="text-xs font-bold">{t.settings.localStorageTitle}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {documentCount} doc(s) •{" "}
                  {(storageBytes / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onLoadDemoDocs();
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 px-3 py-1.5 text-[11px] font-bold text-sky-600 hover:bg-sky-500/25 dark:text-sky-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.settings.loadDemo}
            </button>
          </div>

          {/* Language Switcher */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Languages className="h-3.5 w-3.5 text-sky-500" />
              {t.settings.language}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeLang("en")}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  lang === "en"
                    ? "border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                    : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang("ml")}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  lang === "ml"
                    ? "border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                    : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                മലയാളം (Malayalam)
              </button>
            </div>
          </div>

          {/* Theme Switcher */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              {t.settings.appearance}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "system", label: t.settings.themeAuto, icon: Sparkles },
                  { id: "light", label: t.settings.themeLight, icon: Sun },
                  { id: "dark", label: t.settings.themeDark, icon: Moon },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = settings.theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyTheme(item.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                      active
                        ? "border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                        : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Digit App Lock */}
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-indigo-500" />
                <div>
                  <p className="text-sm font-bold">{t.settings.appLockTitle}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {settings.pinEnabled
                      ? t.settings.appLockActive
                      : t.settings.appLockInactive}
                  </p>
                </div>
              </div>
              {settings.pinEnabled && (
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400"
                >
                  {t.settings.disable}
                </button>
              )}
            </div>

            <form onSubmit={handleSetPin} className="mt-3 flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm tracking-widest outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {settings.pinEnabled ? t.settings.change : t.settings.enable}
              </button>
            </form>
            {pinStatus && (
              <p className="mt-2 text-xs font-medium text-sky-600 dark:text-sky-400">
                {pinStatus}
              </p>
            )}
          </div>

          {/* Reminder Notifications */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-amber-500" />
              <div>
                <p className="text-sm font-bold">{t.settings.alertsTitle}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.settings.alertsDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleNotifications}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                settings.notificationsEnabled
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {settings.notificationsEnabled
                ? t.settings.enabled
                : t.settings.enable}
            </button>
          </div>

          {/* Google OAuth + Supabase Metadata Sync */}
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <Cloud className="h-4 w-4 text-sky-500" />
              <div>
                <p className="text-sm font-bold">{t.settings.googleSyncTitle}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.settings.googleSyncDesc}
                </p>
              </div>
            </div>

            {supabaseConfigured ? (
              <div className="mt-3 space-y-2.5">
                {userEmail ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-2 text-xs">
                      <span className="truncate font-semibold text-emerald-700 dark:text-emerald-300">
                        {t.settings.signedInAs}: {userEmail}
                      </span>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="ml-2 inline-flex shrink-0 items-center gap-1 font-bold text-rose-600 dark:text-rose-400"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {t.settings.signOut}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleSync}
                      disabled={syncing}
                      className="w-full rounded-xl bg-sky-500 py-2.5 text-xs font-bold text-white hover:bg-sky-400 disabled:opacity-60"
                    >
                      {syncing ? t.settings.syncing : t.settings.syncNow}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={syncing}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                      {t.settings.continueWithGoogle}
                    </button>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.settings.guestModeHint}
                    </p>
                  </>
                )}

                {syncMessage && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {syncMessage}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-slate-100 p-2.5 text-[11px] text-slate-600 dark:bg-slate-800/70 dark:text-slate-400">
                Supabase env vars not configured.
              </p>
            )}
          </div>

          {/* Configurable Affiliate Renewal URLs */}
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="mb-3 flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-emerald-500" />
              <p className="text-sm font-bold">{t.settings.affiliateTitle}</p>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-500">
                  {t.settings.vehicleAffiliateLabel}
                </label>
                <input
                  type="url"
                  value={settings.affiliateUrls.vehicleInsurance}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      affiliateUrls: {
                        ...settings.affiliateUrls,
                        vehicleInsurance: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-500">
                  {t.settings.warrantyAffiliateLabel}
                </label>
                <input
                  type="url"
                  value={settings.affiliateUrls.warranty}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      affiliateUrls: {
                        ...settings.affiliateUrls,
                        warranty: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
          </div>

          {/* AdSense-compliant Legal Links */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {t.settings.legalLinksLabel}
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-sky-600 dark:text-sky-400">
              <Link href="/about" className="hover:underline">
                {t.legal.about}
              </Link>
              <Link href="/privacy" className="hover:underline">
                {t.legal.privacy}
              </Link>
              <Link href="/terms" className="hover:underline">
                {t.legal.terms}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
