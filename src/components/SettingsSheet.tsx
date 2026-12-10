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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#E6E3DD] bg-white shadow-2xl dark:border-white/10 dark:bg-[#161618] max-h-[90vh] overflow-y-auto pb-safe">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6E3DD] bg-white/95 px-5 py-4 backdrop-blur dark:border-white/10 dark:bg-[#161618]/95">
          <div>
            <h2 className="font-display text-base font-extrabold tracking-tight">
              {t.settings.title}
            </h2>
            <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7]">
              {t.settings.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6B6864] hover:bg-black/5 dark:text-[#BFC2C7] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Local Storage Stats */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] p-3.5 dark:border-white/10 dark:bg-[#0F0F10]">
            <div className="flex items-center gap-3 min-w-0">
              <Database className="h-5 w-5 shrink-0 text-[#FF5A1F]" />
              <div className="min-w-0">
                <p className="text-xs font-bold">{t.settings.localStorageTitle}</p>
                <p className="text-[11px] text-[#6B6864] dark:text-[#BFC2C7]">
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
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FF5A1F]/15 px-3 py-1.5 text-[11px] font-extrabold text-[#FF5A1F] hover:bg-[#FF5A1F]/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.settings.loadDemo}
            </button>
          </div>

          {/* Language Switcher */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
              <Languages className="h-3.5 w-3.5 text-[#FF5A1F]" />
              {t.settings.language}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeLang("en")}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  lang === "en"
                    ? "border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]"
                    : "border-[#E6E3DD] text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7]"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang("ml")}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  lang === "ml"
                    ? "border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]"
                    : "border-[#E6E3DD] text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7]"
                }`}
              >
                മലയാളം (Malayalam)
              </button>
            </div>
          </div>

          {/* Theme Switcher */}
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
              {t.settings.appearance}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "dark", label: t.settings.themeDark, icon: Moon },
                  { id: "light", label: t.settings.themeLight, icon: Sun },
                  { id: "system", label: t.settings.themeAuto, icon: Sparkles },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = settings.theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyTheme(item.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                      active
                        ? "border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]"
                        : "border-[#E6E3DD] text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7]"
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
          <div className="rounded-xl border border-[#E6E3DD] p-4 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Lock className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">{t.settings.appLockTitle}</p>
                  <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7]">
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
                  className="shrink-0 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-500"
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
                className="h-10 flex-1 rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3 text-sm tracking-widest outline-none focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#0F0F10]"
              />
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 text-xs font-extrabold text-[#161311] hover:bg-[#FF7548]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {settings.pinEnabled ? t.settings.change : t.settings.enable}
              </button>
            </form>
            {pinStatus && (
              <p className="mt-2 text-xs font-semibold text-[#FF5A1F]">
                {pinStatus}
              </p>
            )}
          </div>

          {/* Reminder Notifications */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E3DD] p-4 dark:border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
              <div className="min-w-0">
                <p className="text-sm font-bold">{t.settings.alertsTitle}</p>
                <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                  {t.settings.alertsDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleNotifications}
              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                settings.notificationsEnabled
                  ? "bg-emerald-500/15 text-emerald-500"
                  : "bg-[#FF5A1F] text-[#161311]"
              }`}
            >
              {settings.notificationsEnabled
                ? t.settings.enabled
                : t.settings.enable}
            </button>
          </div>

          {/* Google OAuth + Supabase Metadata Sync */}
          <div className="rounded-xl border border-[#E6E3DD] p-4 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <Cloud className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
              <div>
                <p className="text-sm font-bold">{t.settings.googleSyncTitle}</p>
                <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                  {t.settings.googleSyncDesc}
                </p>
              </div>
            </div>

            {supabaseConfigured ? (
              <div className="mt-3 space-y-2.5">
                {userEmail ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-2 text-xs">
                      <span className="truncate font-semibold text-emerald-600 dark:text-emerald-400">
                        {t.settings.signedInAs}: {userEmail}
                      </span>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="ml-2 inline-flex shrink-0 items-center gap-1 font-bold text-rose-500"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {t.settings.signOut}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleSync}
                      disabled={syncing}
                      className="h-10 w-full rounded-xl bg-[#FF5A1F] text-xs font-extrabold text-[#161311] hover:bg-[#FF7548] disabled:opacity-60"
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
                      className="flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] text-xs font-bold text-[#171718] transition hover:border-[#FF5A1F]/40 dark:border-white/15 dark:bg-[#0F0F10] dark:text-white"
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
                    <p className="text-[11px] text-[#6B6864] dark:text-[#BFC2C7]">
                      {t.settings.guestModeHint}
                    </p>
                  </>
                )}

                {syncMessage && (
                  <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                    {syncMessage}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-[#F8F7F5] p-2.5 text-[11px] text-[#6B6864] dark:bg-[#0F0F10] dark:text-[#BFC2C7]">
                Supabase env vars not configured.
              </p>
            )}
          </div>

          {/* Configurable Affiliate Renewal URLs */}
          <div className="rounded-xl border border-[#E6E3DD] p-4 dark:border-white/10">
            <div className="mb-3 flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-[#FF5A1F]" />
              <p className="text-sm font-bold">{t.settings.affiliateTitle}</p>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-[#6B6864] dark:text-[#BFC2C7]">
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
                  className="h-10 w-full rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3 outline-none focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#0F0F10]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-[#6B6864] dark:text-[#BFC2C7]">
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
                  className="h-10 w-full rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3 outline-none focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#0F0F10]"
                />
              </div>
            </div>
          </div>

          {/* AdSense-compliant Legal Links */}
          <div className="border-t border-[#E6E3DD] pt-4 dark:border-white/10">
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
              {t.settings.legalLinksLabel}
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-bold text-[#FF5A1F]">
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
