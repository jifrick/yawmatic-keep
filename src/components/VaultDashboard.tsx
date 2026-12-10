"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  Camera,
  Car,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  FolderLock,
  Home,
  IdCard,
  Languages,
  Lock,
  Plus,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  Wifi,
  WifiOff,
  Wrench,
} from "lucide-react";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type QuickPinSlot,
  type VaultDocumentRecord,
  type VaultSettings,
} from "@/types/vault";
import {
  calculateVaultStorageBytes,
  DEFAULT_SETTINGS,
  deleteVaultDocument,
  getVaultSettings,
  listVaultDocuments,
  saveVaultDocument,
  saveVaultSettings,
  updateQuickPinSlot,
  updateVaultDocumentMetadata,
} from "@/lib/storage/indexedDb";
import {
  buildReminderRules,
  daysUntilExpiry,
  formatCountdownLabel,
  formatReadableDate,
  getTodayIsoDate,
  getUrgencyLevel,
  subtractDaysIso,
} from "@/lib/utils/dates";
import {
  dispatchDueNotifications,
  registerServiceWorker,
} from "@/lib/notifications/reminderEngine";
import {
  enableBackgroundWebPush,
  getExistingPushSubscription,
  syncPushSubscriptionToCloud,
} from "@/lib/notifications/webPushClient";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  deleteSyncedDocumentMetadata,
  syncDocumentMetadataToSupabase,
} from "@/lib/supabase/sync";
import { shareVaultDocument } from "@/lib/utils/share";
import { TRANSLATIONS, type AppLanguage } from "@/lib/i18n/translations";
import { AdBannerSlot } from "@/components/AdBannerSlot";
import {
  DocumentViewerModal,
  getRenewAffiliateUrl,
} from "@/components/DocumentViewerModal";
import { OnboardingModal } from "@/components/OnboardingModal";
import { PinLockScreen } from "@/components/PinLockScreen";
import { SettingsSheet } from "@/components/SettingsSheet";
import { UploadConfirmModal } from "@/components/UploadConfirmModal";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const CATEGORY_ICONS: Record<DocumentCategory, typeof Car> = {
  Vehicle: Car,
  "ID & Travel": IdCard,
  "Home & Bills": Home,
  Warranties: Wrench,
  Other: FileText,
};

const QUICK_PIN_SLOTS: Array<{
  slot: QuickPinSlot;
  label: string;
  subtitle: string;
}> = [
  { slot: "rc", label: "RC", subtitle: "Registration" },
  { slot: "license", label: "License", subtitle: "Driving DL" },
  { slot: "insurance", label: "Insurance", subtitle: "Motor Policy" },
];

type ActiveTab = "vault" | "reminders";

export function VaultDashboard() {
  const [documents, setDocuments] = useState<VaultDocumentRecord[]>([]);
  const [settings, setSettings] = useState<VaultSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const [lang, setLang] = useState<AppLanguage>("en");
  const [activeTab, setActiveTab] = useState<ActiveTab>("vault");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<
    DocumentCategory | "All"
  >("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [viewingDoc, setViewingDoc] = useState<VaultDocumentRecord | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[lang];

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3400);
  }, []);

  const handleChangeLang = useCallback((nextLang: AppLanguage) => {
    setLang(nextLang);
    try {
      localStorage.setItem("yawmatic_lang", nextLang);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const loadVault = useCallback(async () => {
    try {
      const [docs, savedSettings] = await Promise.all([
        listVaultDocuments(),
        getVaultSettings(),
      ]);
      setDocuments(docs);
      setSettings(savedSettings);
      if (savedSettings.pinEnabled && savedSettings.pinHash) {
        setLocked(true);
      }
      if (savedSettings.notificationsEnabled) {
        const triggered = await dispatchDueNotifications(docs);
        if (triggered.length > 0) {
          showToast(
            `${triggered.length} expiry alert(s): ${triggered[0].title}`
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadVault();
    registerServiceWorker();

    if (typeof window !== "undefined") {
      try {
        const savedLang = localStorage.getItem("yawmatic_lang");
        if (savedLang === "ml" || savedLang === "en") setLang(savedLang);
        const onboarded = localStorage.getItem("yawmatic_onboarding_done");
        if (!onboarded) setShowOnboarding(true);
      } catch {
        // Ignore storage restrictions
      }

      setIsOnline(navigator.onLine);
      const onOnline = () => setIsOnline(true);
      const onOffline = () => setIsOnline(false);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);

      const onBeforeInstall = (e: Event) => {
        e.preventDefault();
        setInstallPrompt(e as BeforeInstallPromptEvent);
      };
      window.addEventListener("beforeinstallprompt", onBeforeInstall);

      const ua = navigator.userAgent.toLowerCase();
      const isIos = /iphone|ipad|ipod/.test(ua);
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as { standalone?: boolean }).standalone);
      if (isIos && !isStandalone) {
        setShowIosInstallHint(true);
      }

      getExistingPushSubscription().then((sub) => {
        setPushSubscribed(Boolean(sub));
      });

      const supabase = getSupabaseClient();
      let authSub: { unsubscribe: () => void } | undefined;
      if (supabase) {
        supabase.auth.getUser().then(({ data: { user } }) => {
          setUserEmail(user?.email ?? null);
        });
        const { data } = supabase.auth.onAuthStateChange(
          async (_event, session) => {
            const email = session?.user?.email ?? null;
            setUserEmail(email);
            if (session?.user) {
              const latestDocs = await listVaultDocuments();
              if (latestDocs.length > 0) {
                await syncDocumentMetadataToSupabase(latestDocs);
              }
              await syncPushSubscriptionToCloud();
            }
          }
        );
        authSub = data.subscription;
      }

      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
        authSub?.unsubscribe();
      };
    }
  }, [loadVault]);

  const handleCompleteOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem("yawmatic_onboarding_done", "1");
    } catch {
      // Ignore
    }
  };

  const handleEnablePushFromUi = async (): Promise<boolean> => {
    const res = await enableBackgroundWebPush();
    if (res.permission === "granted") {
      const nextSettings: VaultSettings = {
        ...settings,
        notificationsEnabled: true,
      };
      await saveVaultSettings(nextSettings);
      setSettings(nextSettings);
      setPushSubscribed(res.subscribed);
      showToast(
        res.subscribed
          ? "Background expiry alerts active!"
          : "Browser notifications enabled!"
      );
      return true;
    }
    showToast("Notification permission was not granted.");
    return false;
  };

  const handleSendTestPush = async () => {
    const sub = await getExistingPushSubscription();
    if (!sub) {
      const granted = await handleEnablePushFromUi();
      if (!granted) return;
    }
    const latestSub = await getExistingPushSubscription();
    if (!latestSub) {
      showToast("Push subscription unavailable in this browser.");
      return;
    }
    const res = await fetch("/api/push/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: latestSub.toJSON() }),
    });
    if (res.ok) {
      showToast("Test background push sent!");
    } else {
      showToast("Could not deliver test push.");
    }
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      showToast("YAWMATIC Keep installed!");
    }
  };

  const handleSaveNewDoc = async (record: VaultDocumentRecord) => {
    await saveVaultDocument(record);
    const updatedDocs = await listVaultDocuments();
    setDocuments(updatedDocs);
    if (userEmail) {
      syncDocumentMetadataToSupabase(updatedDocs).catch(() => undefined);
    }
    showToast(`Saved "${record.title}" offline to YAWMATIC Keep.`);
  };

  const handleDeleteDoc = async (id: string) => {
    await deleteVaultDocument(id);
    await deleteSyncedDocumentMetadata(id);
    const updatedDocs = await listVaultDocuments();
    setDocuments(updatedDocs);
    showToast("Document removed from local vault.");
  };

  const handleUpdateQuickPin = async (
    docId: string,
    slot: QuickPinSlot | null
  ) => {
    await updateQuickPinSlot(docId, slot);
    const updatedDocs = await listVaultDocuments();
    setDocuments(updatedDocs);
    const refreshed = updatedDocs.find((d) => d.id === docId) ?? null;
    setViewingDoc(refreshed);
    showToast(
      slot
        ? `Pinned to Checkpoint ${slot.toUpperCase()} slot.`
        : "Unpinned from Checkpoint bar."
    );
  };

  const handleUpdateExpiry = async (
    docId: string,
    newExpiry: string | null
  ) => {
    const updated = await updateVaultDocumentMetadata(docId, {
      expiryDate: newExpiry,
      reminders: buildReminderRules(newExpiry),
    });
    const updatedDocs = await listVaultDocuments();
    setDocuments(updatedDocs);
    if (updated) setViewingDoc(updated);
    if (userEmail) {
      syncDocumentMetadataToSupabase(updatedDocs).catch(() => undefined);
    }
    showToast("Expiry date & 7/3/1-day alerts updated.");
  };

  const handleUpdateSettings = async (next: VaultSettings) => {
    await saveVaultSettings(next);
    setSettings(next);
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    showToast("Signed out. Local vault remains active offline.");
  };

  const handleLoadDemoDocs = async () => {
    const today = getTodayIsoDate();
    const plus2Days = subtractDaysIso(today, -2);
    const plus6Days = subtractDaysIso(today, -6);
    const plus180Days = subtractDaysIso(today, -180);

    const makeSampleBlob = (heading: string, body: string) =>
      new Blob([`${heading}\n\n${body}`], { type: "text/plain" });

    const now = new Date().toISOString();
    const samples: VaultDocumentRecord[] = [
      {
        id: "demo-insurance-activa",
        title: "Honda Activa Insurance",
        category: "Vehicle",
        expiryDate: plus2Days,
        reminders: buildReminderRules(plus2Days),
        quickPinSlot: "insurance",
        extractedText: `Policy No: ACK-8829104\nVehicle: Honda Activa 6G KA01AB1234\nValid Upto: ${plus2Days}`,
        fileName: "honda-activa-insurance.txt",
        mimeType: "text/plain",
        fileSize: 124,
        documentSubType: "insurance",
        parsedBy: "gemini",
        createdAt: now,
        updatedAt: now,
        fileBlob: makeSampleBlob(
          "YAWMATIC DEMO — MOTOR INSURANCE",
          `Vehicle: Honda Activa 6G (KA01AB1234)\nValid Upto: ${plus2Days}\nThird-Party & Own Damage Active`
        ),
      },
      {
        id: "demo-rc-card",
        title: "Vehicle RC (KA01AB1234)",
        category: "Vehicle",
        expiryDate: plus180Days,
        reminders: buildReminderRules(plus180Days),
        quickPinSlot: "rc",
        extractedText: `Registration Certificate KA01AB1234\nChassis: ME4JF502\nValid Till: ${plus180Days}`,
        fileName: "vehicle-rc.txt",
        mimeType: "text/plain",
        fileSize: 98,
        documentSubType: "rc",
        parsedBy: "regex-fallback",
        createdAt: now,
        updatedAt: now,
        fileBlob: makeSampleBlob(
          "YAWMATIC DEMO — REGISTRATION CERTIFICATE",
          `Regn No: KA01AB1234\nOwner: Demo Rider\nValid Till: ${plus180Days}`
        ),
      },
      {
        id: "demo-warranty-laptop",
        title: "Laptop Extended Warranty",
        category: "Warranties",
        expiryDate: plus6Days,
        reminders: buildReminderRules(plus6Days),
        quickPinSlot: null,
        extractedText: `Extended Protection Plan\nExpiry Date: ${plus6Days}`,
        fileName: "laptop-warranty.txt",
        mimeType: "text/plain",
        fileSize: 92,
        documentSubType: "warranty",
        parsedBy: "gemini",
        createdAt: now,
        updatedAt: now,
        fileBlob: makeSampleBlob(
          "YAWMATIC DEMO — WARRANTY CARD",
          `Device: Ultrabook Pro 14\nWarranty Expires: ${plus6Days}`
        ),
      },
    ];

    for (const sample of samples) {
      await saveVaultDocument(sample);
    }
    setDocuments(await listVaultDocuments());
    showToast("Loaded sample checkpoint & expiring documents.");
  };

  // Urgent / Expiring Soon documents (expired or expiring within 14 days)
  const urgentDocuments = useMemo(() => {
    return documents
      .filter((doc) => {
        const days = daysUntilExpiry(doc.expiryDate);
        return days !== null && days <= 14;
      })
      .sort((a, b) => {
        const da = daysUntilExpiry(a.expiryDate) ?? 9999;
        const db = daysUntilExpiry(b.expiryDate) ?? 9999;
        return da - db;
      });
  }, [documents]);

  // Scheduled reminders sorted by earliest expiry
  const scheduledDocs = useMemo(() => {
    return documents
      .filter((d) => Boolean(d.expiryDate))
      .sort((a, b) => (a.expiryDate || "").localeCompare(b.expiryDate || ""));
  }, [documents]);

  // Filtered list by category & instant search
  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (selectedCategory !== "All" && doc.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.extractedText.toLowerCase().includes(q) ||
        (doc.expiryDate ?? "").includes(q)
      );
    });
  }, [documents, selectedCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: documents.length };
    for (const cat of DOCUMENT_CATEGORIES) counts[cat] = 0;
    for (const doc of documents) {
      counts[doc.category] = (counts[doc.category] || 0) + 1;
    }
    return counts;
  }, [documents]);

  const storageBytes = useMemo(
    () => calculateVaultStorageBytes(documents),
    [documents]
  );

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
    }
    e.target.value = "";
  };

  if (locked && settings.pinHash) {
    return (
      <PinLockScreen
        expectedHash={settings.pinHash}
        onUnlock={() => setLocked(false)}
      />
    );
  }

  return (
    <div className="min-h-screen pb-28">
      {/* Hidden native file & mobile camera inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/*"
        onChange={handleFileChosen}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChosen}
        className="hidden"
      />

      {/* Sticky Brand Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg dark:border-slate-800/80 dark:bg-[#090D16]/90 pt-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight">
                  {t.brandTitle}
                </span>
                <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Keep
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                {isOnline ? (
                  <>
                    <Wifi className="h-3 w-3 text-emerald-500" />
                    <span>{t.brandSubOnline}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3 text-amber-500" />
                    <span>{t.brandSubOffline}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Bilingual EN / മലയാളം Toggle */}
            <button
              type="button"
              onClick={() => handleChangeLang(lang === "en" ? "ml" : "en")}
              aria-label="Toggle language between English and Malayalam"
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-slate-100 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <Languages className="h-3.5 w-3.5 text-sky-500" />
              <span>{lang === "en" ? "മലയാളം" : "EN"}</span>
            </button>

            {settings.pinEnabled && settings.pinHash && (
              <button
                type="button"
                onClick={() => setLocked(true)}
                aria-label="Lock Vault"
                title="Lock Vault"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-4">
        {/* Toast notification banner */}
        {toast && (
          <div className="flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-800 shadow-sm dark:border-sky-900/60 dark:bg-sky-950/60 dark:text-sky-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-500" />
            <span>{toast}</span>
          </div>
        )}

        {/* PWA Install App Banner */}
        {!installDismissed && (installPrompt || showIosInstallHint) && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-500/10 via-sky-500/10 to-transparent px-4 py-3 dark:border-indigo-900/60">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                {t.installTitle}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {installPrompt ? t.installSubtitle : t.installIosHint}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.installButton}
                </button>
              )}
              <button
                type="button"
                onClick={() => setInstallDismissed(true)}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {activeTab === "vault" ? (
          <>
            {/* 1. TOP SECTION: Expiring Soon Urgent Alert Cards */}
            <section aria-labelledby="expiring-soon-heading">
              <div className="mb-2.5 flex items-center justify-between">
                <h2
                  id="expiring-soon-heading"
                  className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  {t.expiringSoon}
                </h2>
                {urgentDocuments.length > 0 && (
                  <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                    {urgentDocuments.length} {t.urgentBadge}
                  </span>
                )}
              </div>

              {urgentDocuments.length > 0 ? (
                <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                  {urgentDocuments.map((doc) => {
                    const urgency = getUrgencyLevel(doc.expiryDate);
                    const isRed =
                      urgency === "expired" || urgency === "critical";
                    const renewCta = getRenewAffiliateUrl(doc, settings);

                    return (
                      <div
                        key={doc.id}
                        className={`min-w-[260px] max-w-[285px] shrink-0 rounded-2xl border p-4 shadow-sm transition ${
                          isRed
                            ? "border-rose-300/80 bg-gradient-to-br from-rose-50 to-white dark:border-rose-900/70 dark:from-rose-950/40 dark:to-slate-900"
                            : "border-amber-300/80 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900/70 dark:from-amber-950/35 dark:to-slate-900"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isRed
                                ? "bg-rose-500 text-white"
                                : "bg-amber-500 text-slate-950"
                            }`}
                          >
                            <Bell className="h-3 w-3" />
                            {formatCountdownLabel(doc.expiryDate)}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {formatReadableDate(doc.expiryDate)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setViewingDoc(doc)}
                          className="mt-2.5 block w-full text-left"
                        >
                          <h3 className="truncate text-sm font-bold">
                            {doc.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.categories[doc.category]}
                          </p>
                        </button>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="rounded-xl bg-slate-900/5 px-3 py-1.5 text-xs font-semibold hover:bg-slate-900/10 dark:bg-white/10 dark:hover:bg-white/15"
                          >
                            {t.viewButton}
                          </button>
                          {renewCta && (
                            <a
                              href={renewCta.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm"
                            >
                              {t.renewInstantly}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span className="font-medium text-emerald-800 dark:text-emerald-200">
                      {t.allClear}
                    </span>
                  </div>
                  {documents.length === 0 && (
                    <button
                      type="button"
                      onClick={handleLoadDemoDocs}
                      className="shrink-0 font-bold text-sky-600 hover:underline dark:text-sky-400"
                    >
                      {t.tryDemo}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* 2. QUICK-PIN BAR: Checkpoint Quick Access */}
            <section aria-labelledby="checkpoint-heading">
              <div className="mb-2.5 flex items-center justify-between">
                <h2
                  id="checkpoint-heading"
                  className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  <Shield className="h-3.5 w-3.5 text-sky-500" />
                  {t.checkpointTitle}
                </h2>
                <span className="text-[11px] text-slate-400">
                  {t.oneTapShare}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {QUICK_PIN_SLOTS.map(({ slot, label, subtitle }) => {
                  const pinnedDoc = documents.find(
                    (d) => d.quickPinSlot === slot
                  );
                  const urgency = pinnedDoc
                    ? getUrgencyLevel(pinnedDoc.expiryDate)
                    : "none";

                  return (
                    <div
                      key={slot}
                      className={`relative rounded-2xl border p-3 transition ${
                        pinnedDoc
                          ? "border-sky-200 bg-white shadow-xs dark:border-sky-900/60 dark:bg-slate-900"
                          : "border-dashed border-slate-300 bg-slate-100/60 dark:border-slate-700 dark:bg-slate-900/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          pinnedDoc
                            ? setViewingDoc(pinnedDoc)
                            : fileInputRef.current?.click()
                        }
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold tracking-tight text-sky-600 dark:text-sky-400">
                            {label}
                          </span>
                          {pinnedDoc ? (
                            <span
                              className={`h-2 w-2 rounded-full ${
                                urgency === "expired" || urgency === "critical"
                                  ? "bg-rose-500"
                                  : urgency === "warning"
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                            />
                          ) : (
                            <Plus className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </div>
                        <p className="mt-1 truncate text-[11px] font-semibold">
                          {pinnedDoc
                            ? pinnedDoc.title
                            : `${t.pinSlotPrefix} ${label}`}
                        </p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {pinnedDoc
                            ? formatReadableDate(pinnedDoc.expiryDate)
                            : subtitle}
                        </p>
                      </button>

                      {pinnedDoc && (
                        <button
                          type="button"
                          onClick={() => shareVaultDocument(pinnedDoc, "native")}
                          aria-label={`Quick share ${label}`}
                          className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl bg-sky-500/10 py-1 text-[11px] font-bold text-sky-600 hover:bg-sky-500/20 dark:text-sky-400"
                        >
                          <Share2 className="h-3 w-3" />
                          {t.shareButton}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. SEARCH & CATEGORY FILTER TABS */}
            <section className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {(["All", ...DOCUMENT_CATEGORIES] as const).map((cat) => {
                  const active = selectedCategory === cat;
                  const label =
                    cat === "All" ? t.categoryAll : t.categories[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
                      }`}
                    >
                      {label} ({categoryCounts[cat] || 0})
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. DOCUMENT LIST */}
            <section aria-labelledby="vault-docs-heading" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2
                  id="vault-docs-heading"
                  className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {t.offlineVaultHeading} ({filteredDocuments.length})
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {t.cameraButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-400"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t.uploadButton}
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  {t.loadingVault}
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-500">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold">
                    {documents.length === 0
                      ? t.emptyVaultTitle
                      : "No matching documents"}
                  </h3>
                  <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                    {t.emptyVaultDesc}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-sky-500/20"
                    >
                      <Upload className="h-4 w-4" />
                      {t.addFirstDoc}
                    </button>
                    {documents.length === 0 && (
                      <button
                        type="button"
                        onClick={handleLoadDemoDocs}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {t.loadDemoDocs}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredDocuments.map((doc) => {
                    const Icon = CATEGORY_ICONS[doc.category] || FileText;
                    const urgency = getUrgencyLevel(doc.expiryDate);
                    const renewCta = getRenewAffiliateUrl(doc, settings);

                    return (
                      <article
                        key={doc.id}
                        className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-800"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="shrink-0"
                          >
                            {doc.thumbnailDataUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={doc.thumbnailDataUrl}
                                alt={doc.title}
                                className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                              />
                            ) : (
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-sky-600 dark:bg-slate-800 dark:text-sky-400">
                                <Icon className="h-6 w-6" />
                              </div>
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => setViewingDoc(doc)}
                              className="block w-full text-left"
                            >
                              <h3 className="truncate text-sm font-bold group-hover:text-sky-600 dark:group-hover:text-sky-400">
                                {doc.title}
                              </h3>
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{t.categories[doc.category]}</span>
                              {doc.quickPinSlot && (
                                <span className="rounded bg-indigo-500/15 px-1.5 py-0.2 font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                  {doc.quickPinSlot}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                                {doc.parsedBy === "gemini" ? (
                                  <Sparkles className="h-2.5 w-2.5 text-sky-400" />
                                ) : (
                                  <Cpu className="h-2.5 w-2.5 text-emerald-400" />
                                )}
                                {doc.parsedBy === "gemini" ? "AI" : "Local"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              urgency === "expired" || urgency === "critical"
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                : urgency === "warning"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  : urgency === "safe"
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {formatCountdownLabel(doc.expiryDate)}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {renewCta && (
                              <a
                                href={renewCta.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                              >
                                {t.renewShort}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => shareVaultDocument(doc, "native")}
                              aria-label={`Share ${doc.title}`}
                              className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : (
          /* REMINDERS TAB VIEW */
          <section className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">
                    {t.remindersTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t.remindersSubtitle}
                  </p>
                </div>
                <BellRing className="h-6 w-6 shrink-0 text-amber-500" />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      pushSubscribed || settings.notificationsEnabled
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <span>
                    {pushSubscribed || settings.notificationsEnabled
                      ? t.pushActive
                      : t.pushInactive}
                  </span>
                </div>
                <div className="flex gap-2">
                  {!pushSubscribed && (
                    <button
                      type="button"
                      onClick={handleEnablePushFromUi}
                      className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {t.enablePushBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSendTestPush}
                    className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100"
                  >
                    {t.testPushBtn}
                  </button>
                </div>
              </div>
            </div>

            {scheduledDocs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/50">
                {t.noScheduledReminders}
              </div>
            ) : (
              <div className="space-y-2.5">
                {scheduledDocs.map((doc) => {
                  const urgency = getUrgencyLevel(doc.expiryDate);
                  return (
                    <div
                      key={doc.id}
                      onClick={() => setViewingDoc(doc)}
                      className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-bold">
                          {doc.title}
                        </h3>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            urgency === "expired" || urgency === "critical"
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              : urgency === "warning"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          }`}
                        >
                          {formatCountdownLabel(doc.expiryDate)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {formatReadableDate(doc.expiryDate)} •{" "}
                        {t.categories[doc.category]}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {doc.reminders.map((rule) => (
                          <span
                            key={rule.offsetDays}
                            className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                              rule.enabled
                                ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                                : "bg-slate-100 text-slate-400 line-through dark:bg-slate-800"
                            }`}
                          >
                            {rule.offsetDays === 7
                              ? t.reminderOffsets.d7
                              : rule.offsetDays === 3
                                ? t.reminderOffsets.d3
                                : t.reminderOffsets.d1}{" "}
                            ({formatReadableDate(rule.triggerDate)})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Zero-Cost Monetization Slot + Legal Links Footer */}
        <div className="pt-2 space-y-3">
          <AdBannerSlot inline />
          <footer className="flex flex-wrap items-center justify-center gap-4 pb-2 text-[11px] font-medium text-slate-400">
            <Link href="/about" className="hover:text-sky-500">
              {t.legal.about}
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-sky-500">
              {t.legal.privacy}
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-sky-500">
              {t.legal.terms}
            </Link>
          </footer>
        </div>
      </main>

      {/* Native-Feel Bottom Tab Bar (Vault, + Scan/Upload, Reminders, Settings) */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg dark:border-slate-800/90 dark:bg-[#0D1322]/95 pb-safe"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4 items-center px-2 py-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === "vault"
                ? "text-sky-600 dark:text-sky-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <FolderLock className="h-5 w-5" />
            <span>{t.navVault}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold text-sky-600 dark:text-sky-400"
          >
            <span className="flex h-8 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25">
              <Plus className="h-5 w-5" />
            </span>
            <span>{t.navScan}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === "reminders"
                ? "text-sky-600 dark:text-sky-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <div className="relative">
              <Bell className="h-5 w-5" />
              {urgentDocuments.length > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                  {urgentDocuments.length}
                </span>
              )}
            </div>
            <span>{t.navReminders}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <Settings className="h-5 w-5" />
            <span>{t.navSettings}</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <OnboardingModal
        open={showOnboarding}
        lang={lang}
        onChangeLang={handleChangeLang}
        onEnableAlerts={handleEnablePushFromUi}
        onComplete={handleCompleteOnboarding}
      />

      <UploadConfirmModal
        file={pendingFile}
        onClose={() => setPendingFile(null)}
        onSave={handleSaveNewDoc}
      />

      <DocumentViewerModal
        doc={viewingDoc}
        settings={settings}
        onClose={() => setViewingDoc(null)}
        onUpdateQuickPin={handleUpdateQuickPin}
        onUpdateExpiry={handleUpdateExpiry}
        onDelete={handleDeleteDoc}
      />

      <SettingsSheet
        open={settingsOpen}
        lang={lang}
        onChangeLang={handleChangeLang}
        userEmail={userEmail}
        settings={settings}
        storageBytes={storageBytes}
        documentCount={documents.length}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onSyncNow={() => syncDocumentMetadataToSupabase(documents)}
        onLoadDemoDocs={handleLoadDemoDocs}
        onSignOut={handleSignOut}
      />
    </div>
  );
}
