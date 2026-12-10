"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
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
import { YawmaticBrandMark } from "@/components/YawmaticBrandMark";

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
    showToast("Document removed from device.");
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
    showToast("Signed out. Local Keep remains active offline.");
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
          "YAWMATIC KEEP DEMO — MOTOR INSURANCE",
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
          "YAWMATIC KEEP DEMO — REGISTRATION CERTIFICATE",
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
          "YAWMATIC KEEP DEMO — WARRANTY CARD",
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

  const scheduledDocs = useMemo(() => {
    return documents
      .filter((d) => Boolean(d.expiryDate))
      .sort((a, b) => (a.expiryDate || "").localeCompare(b.expiryDate || ""));
  }, [documents]);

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

      {/* Official YAWMATIC Dark Header (#0F0F10) */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0F0F10]/95 text-[#F2F2F2] backdrop-blur-lg pt-safe">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab("vault")}
              className="shrink-0 text-left"
            >
              <YawmaticBrandMark />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#BFC2C7]">
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3 text-emerald-400" />
                  <span>{t.brandSubOnline}</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-[#FF5A1F]" />
                  <span>{t.brandSubOffline}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href="https://www.yawmatic.online/work"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3.5 text-xs font-bold text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
            >
              <span>by Yawmatic</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#FF5A1F]" />
            </a>

            <button
              type="button"
              onClick={() => handleChangeLang(lang === "en" ? "ml" : "en")}
              aria-label="Toggle language between English and Malayalam"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-xs font-bold text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
            >
              <Languages className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>{lang === "en" ? "മലയാളം" : "EN"}</span>
            </button>

            {settings.pinEnabled && settings.pinHash && (
              <button
                type="button"
                onClick={() => setLocked(true)}
                aria-label="Lock Keep"
                title="Lock Keep"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Yawmatic Editorial Hero Strip */}
      <section className="border-b border-white/10 bg-[#0F0F10] text-[#F2F2F2]">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FF5A1F]">
                <span className="yawmatic-spark" aria-hidden="true" />
                <span>A FREE TOOL BY YAWMATIC • PRIVATE BY DESIGN</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-extrabold leading-[1.1] tracking-[-0.04em] sm:text-3xl">
                Keep every document{" "}
                <span className="text-[#FF5A1F]">ready.</span>
              </h1>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#BFC2C7] sm:text-sm">
                01 On-device PDF &amp; OCR · 02 AI expiry alerts (7d, 3d, 1d) · 03 1-tap checkpoint sharing.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-xs font-bold text-[#F2F2F2] transition hover:border-[#FF5A1F]/50"
              >
                <Camera className="h-4 w-4 text-[#FF5A1F]" />
                <span>{t.cameraButton}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 text-xs font-extrabold text-[#161311] shadow-[0_10px_24px_rgba(255,90,31,0.28)] transition hover:bg-[#FF7548]"
              >
                <Upload className="h-4 w-4" />
                <span>{t.uploadButton}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-4xl space-y-7 px-4 pt-6 sm:px-6">
        {/* Toast notification banner */}
        {toast && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#FF5A1F]/35 bg-[#FF5A1F]/10 px-4 py-3 text-xs font-semibold text-[#171718] dark:text-[#F2F2F2]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
            <span>{toast}</span>
          </div>
        )}

        {/* PWA Install App Banner */}
        {!installDismissed && (installPrompt || showIosInstallHint) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FF5A1F]/30 bg-[#FF5A1F]/10 px-4 py-3">
            <div className="min-w-0">
              <p className="font-display text-xs font-extrabold text-[#171718] dark:text-[#F2F2F2]">
                {t.installTitle}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B6864] dark:text-[#BFC2C7]">
                {installPrompt ? t.installSubtitle : t.installIosHint}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 text-xs font-extrabold text-[#161311] hover:bg-[#FF7548]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.installButton}
                </button>
              )}
              <button
                type="button"
                onClick={() => setInstallDismissed(true)}
                className="px-1.5 text-xs font-bold text-[#6B6864] hover:text-[#FF5A1F] dark:text-[#BFC2C7]"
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
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2
                  id="expiring-soon-heading"
                  className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B6864] dark:text-[#BFC2C7]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  <span>{t.expiringSoon}</span>
                </h2>
                {urgentDocuments.length > 0 && (
                  <span className="rounded-full bg-[#FF5A1F]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FF5A1F]">
                    {urgentDocuments.length} {t.urgentBadge}
                  </span>
                )}
              </div>

              {urgentDocuments.length > 0 ? (
                <div className="flex gap-3.5 overflow-x-auto pb-1 no-scrollbar">
                  {urgentDocuments.map((doc) => {
                    const urgency = getUrgencyLevel(doc.expiryDate);
                    const isRed =
                      urgency === "expired" || urgency === "critical";
                    const renewCta = getRenewAffiliateUrl(doc, settings);

                    return (
                      <div
                        key={doc.id}
                        className={`yawmatic-card-glow flex min-h-[158px] w-[276px] shrink-0 flex-col justify-between rounded-xl border p-4 transition ${
                          isRed
                            ? "border-rose-500/40 bg-white dark:border-rose-500/35 dark:bg-[#161618]"
                            : "border-[#FF5A1F]/35 bg-white dark:border-[#FF5A1F]/30 dark:bg-[#161618]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                isRed
                                  ? "bg-rose-500 text-white"
                                  : "bg-[#FF5A1F] text-[#161311]"
                              }`}
                            >
                              <Bell className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {formatCountdownLabel(doc.expiryDate)}
                              </span>
                            </span>
                            <span className="shrink-0 text-[11px] font-semibold text-[#6B6864] dark:text-[#BFC2C7]">
                              {formatReadableDate(doc.expiryDate)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="mt-3 block w-full text-left"
                          >
                            <h3 className="font-display truncate text-sm font-extrabold tracking-tight">
                              {doc.title}
                            </h3>
                            <p className="mt-0.5 truncate text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                              {t.categories[doc.category]}
                            </p>
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E6E3DD] pt-3 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="rounded-lg border border-[#E6E3DD] px-3 py-1.5 text-xs font-bold transition hover:border-[#FF5A1F]/40 dark:border-white/15"
                          >
                            {t.viewButton}
                          </button>
                          {renewCta && (
                            <a
                              href={renewCta.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FF5A1F] px-3 py-1.5 text-xs font-extrabold text-[#161311] transition hover:bg-[#FF7548]"
                            >
                              <span>{t.renewInstantly}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DD] bg-white px-4 py-3.5 text-xs dark:border-white/10 dark:bg-[#161618]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="font-medium text-[#171718] dark:text-[#F2F2F2]">
                      {t.allClear}
                    </span>
                  </div>
                  {documents.length === 0 && (
                    <button
                      type="button"
                      onClick={handleLoadDemoDocs}
                      className="shrink-0 font-extrabold text-[#FF5A1F] hover:underline"
                    >
                      {t.tryDemo}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* 2. QUICK-PIN BAR: Checkpoint Quick Access */}
            <section aria-labelledby="checkpoint-heading">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2
                  id="checkpoint-heading"
                  className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B6864] dark:text-[#BFC2C7]"
                >
                  <Shield className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  <span>{t.checkpointTitle}</span>
                </h2>
                <span className="text-[11px] font-medium text-[#6B6864] dark:text-[#BFC2C7]">
                  {t.oneTapShare}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 items-stretch">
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
                      className={`flex h-full flex-col justify-between rounded-xl border p-3.5 transition ${
                        pinnedDoc
                          ? "yawmatic-card-glow border-[#E6E3DD] bg-white hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#161618]"
                          : "border-dashed border-[#D3D0CB] bg-white/50 hover:border-[#FF5A1F]/40 dark:border-white/15 dark:bg-[#161618]/50"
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
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FF5A1F]">
                            {label}
                          </span>
                          {pinnedDoc ? (
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                urgency === "expired" || urgency === "critical"
                                  ? "bg-rose-500"
                                  : urgency === "warning"
                                    ? "bg-[#FF5A1F]"
                                    : "bg-emerald-500"
                              }`}
                            />
                          ) : (
                            <Plus className="h-3.5 w-3.5 shrink-0 text-[#6B6864] dark:text-[#BFC2C7]" />
                          )}
                        </div>
                        <p className="font-display mt-1.5 truncate text-xs font-bold">
                          {pinnedDoc
                            ? pinnedDoc.title
                            : `${t.pinSlotPrefix} ${label}`}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[#6B6864] dark:text-[#BFC2C7]">
                          {pinnedDoc
                            ? formatReadableDate(pinnedDoc.expiryDate)
                            : subtitle}
                        </p>
                      </button>

                      {pinnedDoc ? (
                        <button
                          type="button"
                          onClick={() => shareVaultDocument(pinnedDoc, "native")}
                          aria-label={`Quick share ${label}`}
                          className="mt-3 flex h-7 w-full items-center justify-center gap-1 rounded-lg bg-[#FF5A1F]/15 text-[11px] font-extrabold text-[#FF5A1F] transition hover:bg-[#FF5A1F]/25"
                        >
                          <Share2 className="h-3 w-3" />
                          <span>{t.shareButton}</span>
                        </button>
                      ) : (
                        <div className="mt-3 h-7 flex items-center text-[10px] font-semibold text-[#6B6864] dark:text-[#BFC2C7]">
                          Tap to add
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. SEARCH & CATEGORY FILTER TABS */}
            <section className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6864] dark:text-[#BFC2C7]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="h-11 w-full rounded-xl border border-[#E6E3DD] bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#161618]"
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
                          ? "bg-[#FF5A1F] text-[#161311]"
                          : "border border-[#E6E3DD] bg-white text-[#6B6864] hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#161618] dark:text-[#BFC2C7]"
                      }`}
                    >
                      {label} ({categoryCounts[cat] || 0})
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. DOCUMENT LIST */}
            <section aria-labelledby="vault-docs-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="vault-docs-heading"
                  className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B6864] dark:text-[#BFC2C7]"
                >
                  {t.offlineVaultHeading} ({filteredDocuments.length})
                </h2>
              </div>

              {loading ? (
                <div className="rounded-xl border border-[#E6E3DD] bg-white p-8 text-center text-xs text-[#6B6864] dark:border-white/10 dark:bg-[#161618] dark:text-[#BFC2C7]">
                  {t.loadingVault}
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D3D0CB] bg-white/70 p-8 text-center dark:border-white/15 dark:bg-[#161618]/60">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="font-display mt-3.5 text-base font-extrabold">
                    {documents.length === 0
                      ? t.emptyVaultTitle
                      : "No matching documents"}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#6B6864] dark:text-[#BFC2C7]">
                    {t.emptyVaultDesc}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 text-xs font-extrabold text-[#161311] shadow-[0_8px_20px_rgba(255,90,31,0.28)] hover:bg-[#FF7548]"
                    >
                      <Upload className="h-4 w-4" />
                      {t.addFirstDoc}
                    </button>
                    {documents.length === 0 && (
                      <button
                        type="button"
                        onClick={handleLoadDemoDocs}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E6E3DD] bg-white px-4 text-xs font-bold text-[#171718] hover:border-[#FF5A1F]/40 dark:border-white/15 dark:bg-[#0F0F10] dark:text-[#F2F2F2]"
                      >
                        {t.loadDemoDocs}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 items-stretch">
                  {filteredDocuments.map((doc) => {
                    const Icon = CATEGORY_ICONS[doc.category] || FileText;
                    const urgency = getUrgencyLevel(doc.expiryDate);
                    const renewCta = getRenewAffiliateUrl(doc, settings);

                    return (
                      <article
                        key={doc.id}
                        className="yawmatic-card-glow group flex h-full flex-col justify-between rounded-xl border border-[#E6E3DD] bg-white p-4 transition hover:border-[#FF5A1F]/45 dark:border-white/10 dark:bg-[#161618]"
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
                                className="h-12 w-12 rounded-lg object-cover ring-1 ring-black/10 dark:ring-white/10"
                              />
                            ) : (
                              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#FF5A1F]/12 text-[#FF5A1F]">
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
                              <h3 className="font-display truncate text-sm font-extrabold tracking-tight group-hover:text-[#FF5A1F]">
                                {doc.title}
                              </h3>
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B6864] dark:text-[#BFC2C7]">
                              <span>{t.categories[doc.category]}</span>
                              {doc.quickPinSlot && (
                                <span className="rounded bg-[#FF5A1F]/15 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FF5A1F]">
                                  {doc.quickPinSlot}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-0.5 text-[10px] opacity-80">
                                {doc.parsedBy === "gemini" ? (
                                  <Sparkles className="h-2.5 w-2.5 text-[#FF5A1F]" />
                                ) : (
                                  <Cpu className="h-2.5 w-2.5 text-emerald-500" />
                                )}
                                {doc.parsedBy === "gemini" ? "AI" : "Local"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#E6E3DD] pt-3 dark:border-white/10">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              urgency === "expired" || urgency === "critical"
                                ? "bg-rose-500/15 text-rose-500"
                                : urgency === "warning"
                                  ? "bg-[#FF5A1F]/15 text-[#FF5A1F]"
                                  : urgency === "safe"
                                    ? "bg-emerald-500/15 text-emerald-500"
                                    : "bg-black/5 text-[#6B6864] dark:bg-white/10 dark:text-[#BFC2C7]"
                            }`}
                          >
                            {formatCountdownLabel(doc.expiryDate)}
                          </span>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {renewCta && (
                              <a
                                href={renewCta.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF5A1F] px-2.5 text-[11px] font-extrabold text-[#161311] hover:bg-[#FF7548]"
                              >
                                {t.renewShort}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => shareVaultDocument(doc, "native")}
                              aria-label={`Share ${doc.title}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6E3DD] text-[#6B6864] hover:border-[#FF5A1F]/40 hover:text-[#FF5A1F] dark:border-white/10 dark:text-[#BFC2C7]"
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
            <div className="yawmatic-card-glow rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-extrabold tracking-tight">
                    {t.remindersTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                    {t.remindersSubtitle}
                  </p>
                </div>
                <BellRing className="h-6 w-6 shrink-0 text-[#FF5A1F]" />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] p-3.5 dark:border-white/10 dark:bg-[#0F0F10]">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      pushSubscribed || settings.notificationsEnabled
                        ? "bg-emerald-500"
                        : "bg-[#FF5A1F]"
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
                      className="rounded-lg bg-[#FF5A1F] px-3 py-1.5 text-xs font-extrabold text-[#161311] hover:bg-[#FF7548]"
                    >
                      {t.enablePushBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSendTestPush}
                    className="rounded-lg border border-[#E6E3DD] bg-white px-3 py-1.5 text-xs font-bold hover:border-[#FF5A1F]/40 dark:border-white/15 dark:bg-[#161618]"
                  >
                    {t.testPushBtn}
                  </button>
                </div>
              </div>
            </div>

            {scheduledDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D3D0CB] bg-white/70 p-8 text-center text-xs text-[#6B6864] dark:border-white/15 dark:bg-[#161618]/50 dark:text-[#BFC2C7]">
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
                      className="cursor-pointer rounded-xl border border-[#E6E3DD] bg-white p-4 transition hover:border-[#FF5A1F]/45 dark:border-white/10 dark:bg-[#161618]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display truncate text-sm font-extrabold">
                          {doc.title}
                        </h3>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            urgency === "expired" || urgency === "critical"
                              ? "bg-rose-500/15 text-rose-500"
                              : urgency === "warning"
                                ? "bg-[#FF5A1F]/15 text-[#FF5A1F]"
                                : "bg-emerald-500/15 text-emerald-500"
                          }`}
                        >
                          {formatCountdownLabel(doc.expiryDate)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                        {formatReadableDate(doc.expiryDate)} •{" "}
                        {t.categories[doc.category]}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {doc.reminders.map((rule) => (
                          <span
                            key={rule.offsetDays}
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                              rule.enabled
                                ? "bg-[#FF5A1F]/12 text-[#FF5A1F]"
                                : "bg-black/5 text-[#6B6864] line-through dark:bg-white/10 dark:text-[#BFC2C7]"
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

        {/* Zero-Cost Monetization Slot + Official Yawmatic Footer */}
        <div className="space-y-4 pt-2">
          <AdBannerSlot inline />
          <footer className="flex flex-col items-center justify-between gap-2 border-t border-[#E6E3DD] py-4 text-[11px] font-semibold text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7] sm:flex-row">
            <span>Made with care by YAWMATIC • keep.yawmatic.online</span>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/about" className="hover:text-[#FF5A1F]">
                {t.legal.about}
              </Link>
              <Link href="/privacy" className="hover:text-[#FF5A1F]">
                {t.legal.privacy}
              </Link>
              <Link href="/terms" className="hover:text-[#FF5A1F]">
                {t.legal.terms}
              </Link>
            </div>
          </footer>
        </div>
      </main>

      {/* Native-Feel Bottom Tab Bar */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#0F0F10]/95 text-[#BFC2C7] backdrop-blur-lg pb-safe"
      >
        <div className="mx-auto grid max-w-4xl grid-cols-4 items-center px-2 py-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === "vault" ? "text-[#FF5A1F]" : "text-[#BFC2C7]"
            }`}
          >
            <FolderLock className="h-5 w-5" />
            <span>{t.navVault}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold text-[#F2F2F2]"
          >
            <span className="flex h-8 w-12 items-center justify-center rounded-xl bg-[#FF5A1F] text-[#161311] shadow-[0_6px_16px_rgba(255,90,31,0.35)]">
              <Plus className="h-5 w-5" />
            </span>
            <span>{t.navScan}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reminders")}
            className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
              activeTab === "reminders" ? "text-[#FF5A1F]" : "text-[#BFC2C7]"
            }`}
          >
            <div className="relative">
              <Bell className="h-5 w-5" />
              {urgentDocuments.length > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF5A1F] px-1 text-[9px] font-extrabold text-[#161311]">
                  {urgentDocuments.length}
                </span>
              )}
            </div>
            <span>{t.navReminders}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold text-[#BFC2C7] transition hover:text-white"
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
