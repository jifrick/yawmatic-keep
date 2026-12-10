import type { DocumentCategory } from "@/types/vault";

export type AppLanguage = "en" | "ml";

export interface TranslationBundle {
  brandTitle: string;
  brandSubOnline: string;
  brandSubOffline: string;
  installTitle: string;
  installSubtitle: string;
  installButton: string;
  installIosHint: string;
  expiringSoon: string;
  urgentBadge: string;
  allClear: string;
  tryDemo: string;
  viewButton: string;
  renewInstantly: string;
  renewShort: string;
  checkpointTitle: string;
  oneTapShare: string;
  pinSlotPrefix: string;
  shareButton: string;
  searchPlaceholder: string;
  categoryAll: string;
  categories: Record<DocumentCategory, string>;
  offlineVaultHeading: string;
  cameraButton: string;
  uploadButton: string;
  loadingVault: string;
  emptyVaultTitle: string;
  emptyVaultDesc: string;
  addFirstDoc: string;
  loadDemoDocs: string;
  navVault: string;
  navScan: string;
  navReminders: string;
  navSettings: string;
  remindersTitle: string;
  remindersSubtitle: string;
  pushActive: string;
  pushInactive: string;
  enablePushBtn: string;
  testPushBtn: string;
  noScheduledReminders: string;
  reminderOffsets: {
    d7: string;
    d3: string;
    d1: string;
  };
  onboarding: {
    skip: string;
    next: string;
    back: string;
    finish: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    notifyTitle: string;
    notifyDesc: string;
    allowAlertsBtn: string;
    alertsEnabledLabel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    localStorageTitle: string;
    loadDemo: string;
    appearance: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    language: string;
    appLockTitle: string;
    appLockActive: string;
    appLockInactive: string;
    disable: string;
    enable: string;
    change: string;
    alertsTitle: string;
    alertsDesc: string;
    enabled: string;
    googleSyncTitle: string;
    googleSyncDesc: string;
    continueWithGoogle: string;
    signOut: string;
    syncNow: string;
    syncing: string;
    signedInAs: string;
    guestModeHint: string;
    affiliateTitle: string;
    vehicleAffiliateLabel: string;
    warrantyAffiliateLabel: string;
    legalLinksLabel: string;
  };
  legal: {
    privacy: string;
    terms: string;
    about: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    brandTitle: "YAWMATIC",
    brandSubOnline: "Offline-Ready • ₹0 Cost",
    brandSubOffline: "Offline Mode — Local Vault",
    installTitle: "Install YAWMATIC Keep",
    installSubtitle: "Add to your home screen for instant 1-tap checkpoint access.",
    installButton: "Install App",
    installIosHint: "Tap Share → Add to Home Screen",
    expiringSoon: "Expiring Soon",
    urgentBadge: "urgent",
    allClear: "All clear — no documents expiring in the next 14 days.",
    tryDemo: "Try Demo",
    viewButton: "View",
    renewInstantly: "Renew Instantly",
    renewShort: "Renew",
    checkpointTitle: "Checkpoint Quick Access",
    oneTapShare: "1-Tap View & Share",
    pinSlotPrefix: "Pin",
    shareButton: "Share",
    searchPlaceholder: "Search documents, policy numbers, OCR text…",
    categoryAll: "All",
    categories: {
      Vehicle: "Vehicle",
      "ID & Travel": "ID & Travel",
      "Home & Bills": "Home & Bills",
      Warranties: "Warranties",
      Other: "Other",
    },
    offlineVaultHeading: "Your Offline Vault",
    cameraButton: "Camera",
    uploadButton: "Upload PDF/Img",
    loadingVault: "Opening local IndexedDB vault…",
    emptyVaultTitle: "Your YAWMATIC Keep is Empty",
    emptyVaultDesc:
      "Upload a Vehicle RC, Insurance PDF, Passport, Warranty card, or Electricity Bill. Everything is scanned & stored locally on your device for ₹0.",
    addFirstDoc: "Add First Document",
    loadDemoDocs: "Load Demo Docs",
    navVault: "Keep",
    navScan: "Scan",
    navReminders: "Reminders",
    navSettings: "Settings",
    remindersTitle: "Expiry Alert Timeline",
    remindersSubtitle: "Automatic 7-day, 3-day, and 1-day alerts before expiry.",
    pushActive: "Background Web Push Active",
    pushInactive: "Background Web Push Not Enabled",
    enablePushBtn: "Enable Alerts",
    testPushBtn: "Send Test Alert",
    noScheduledReminders:
      "No upcoming expiry reminders yet. Add a document with an expiry date to schedule alerts automatically.",
    reminderOffsets: {
      d7: "7 days before",
      d3: "3 days before",
      d1: "1 day before",
    },
    onboarding: {
      skip: "Skip",
      next: "Next",
      back: "Back",
      finish: "Open My Vault",
      step1Title: "1. Upload PDF or Photo",
      step1Desc:
        "Snap a photo or upload Vehicle RC, Insurance, PUC, Passport, Warranty cards, or Utility Bills. Your files stay 100% private on your device.",
      step2Title: "2. AI Auto-Detects Expiry",
      step2Desc:
        "On-device OCR & PDF reader extracts text locally, and AI detects the title, category, and expiry date in one tap.",
      step3Title: "3. Get Automatic Alerts",
      step3Desc:
        "Receive automatic reminders 7 days, 3 days, and 1 day before expiry — plus 1-tap Checkpoint Quick Access for RC, License & Insurance.",
      notifyTitle: "Never Miss a Renewal or Due Date",
      notifyDesc:
        "Allow notifications now so YAWMATIC Keep can alert you even when the app is closed.",
      allowAlertsBtn: "Enable Expiry Alerts (Allow Notifications)",
      alertsEnabledLabel: "Expiry Alerts Enabled!",
    },
    settings: {
      title: "YAWMATIC Keep Settings",
      subtitle: "100% Zero-Cost Local-First Architecture",
      localStorageTitle: "Local IndexedDB Vault",
      loadDemo: "Load Demo",
      appearance: "Appearance",
      themeAuto: "Auto",
      themeLight: "Light",
      themeDark: "Dark",
      language: "Language / ഭാഷ",
      appLockTitle: "4-Digit App Lock",
      appLockActive: "Active — PIN hashed locally with SHA-256",
      appLockInactive: "Protect checkpoint docs with a local PIN",
      disable: "Disable",
      enable: "Enable",
      change: "Change",
      alertsTitle: "Expiry Alert Notifications",
      alertsDesc: "Notifies 7d, 3d, and 1d before expiry",
      enabled: "Enabled",
      googleSyncTitle: "Google Cloud Backup (Metadata Only)",
      googleSyncDesc:
        "Sign in with Google to sync expiry alerts & push notifications. PDFs/images stay 100% on your device.",
      continueWithGoogle: "Continue with Google",
      signOut: "Sign Out",
      syncNow: "Sync Metadata Now",
      syncing: "Syncing…",
      signedInAs: "Signed in as",
      guestModeHint: "You can also continue using the vault offline as a Guest.",
      affiliateTitle: 'Contextual "Renew Instantly" Affiliate URLs',
      vehicleAffiliateLabel: "Vehicle Insurance Renewal URL",
      warrantyAffiliateLabel: "Warranty Extension URL",
      legalLinksLabel: "About & Legal",
    },
    legal: {
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      about: "About YAWMATIC",
    },
  },
  ml: {
    brandTitle: "YAWMATIC",
    brandSubOnline: "ഓഫ്‌ലൈൻ റെഡി • ₹0 ചെലവ്",
    brandSubOffline: "ഓഫ്‌ലൈൻ മോഡ് — ലോക്കൽ വോൾട്ട്",
    installTitle: "YAWMATIC Keep ഇൻസ്റ്റാൾ ചെയ്യൂ",
    installSubtitle: "ചെക്ക്‌പോസ്റ്റിൽ 1-ടാപ്പിൽ രേഖകൾ തുറക്കാൻ ഹോം സ്ക്രീനിൽ ചേർക്കൂ.",
    installButton: "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
    installIosHint: "Share → Add to Home Screen ടാപ്പ് ചെയ്യുക",
    expiringSoon: "കാലാവധി ഉടൻ തീരുന്നവ",
    urgentBadge: "അടിയന്തരം",
    allClear: "എല്ലാം സുരക്ഷിതം — അടുത്ത 14 ദിവസത്തിനുള്ളിൽ ഒന്നും തീരുന്നില്ല.",
    tryDemo: "ഡെമോ കാണുക",
    viewButton: "തുറക്കുക",
    renewInstantly: "ഉടൻ പുതുക്കുക",
    renewShort: "പുതുക്കുക",
    checkpointTitle: "ചെക്ക്‌പോസ്റ്റ് ക്വിക്ക് ആക്‌സസ്",
    oneTapShare: "1-ടാപ്പ് വ്യൂ & ഷെയർ",
    pinSlotPrefix: "പിൻ",
    shareButton: "ഷെയർ",
    searchPlaceholder: "രേഖകൾ, പോളിസി നമ്പർ, OCR ടെക്സ്റ്റ് തിരയുക…",
    categoryAll: "എല്ലാം",
    categories: {
      Vehicle: "വാഹനം",
      "ID & Travel": "ഐഡി & യാത്ര",
      "Home & Bills": "വീട് & ബില്ലുകൾ",
      Warranties: "വാറന്റി",
      Other: "മറ്റുള്ളവ",
    },
    offlineVaultHeading: "നിങ്ങളുടെ ഓഫ്‌ലൈൻ വോൾട്ട്",
    cameraButton: "ക്യാമറ",
    uploadButton: "PDF/ഫോട്ടോ ചേർക്കുക",
    loadingVault: "ലോക്കൽ IndexedDB വോൾട്ട് തുറക്കുന്നു…",
    emptyVaultTitle: "YAWMATIC Keep ശൂന്യമാണ്",
    emptyVaultDesc:
      "വാഹന RC, ഇൻഷുറൻസ് PDF, പാസ്‌പോർട്ട്, വാറന്റി കാർഡ്, കറന്റ് ബിൽ എന്നിവ ചേർക്കൂ. എല്ലാം നിങ്ങളുടെ ഫോണിൽ സുരക്ഷിതമായി ₹0 ചെലവിൽ സൂക്ഷിക്കുന്നു.",
    addFirstDoc: "ആദ്യ രേഖ ചേർക്കുക",
    loadDemoDocs: "ഡെമോ രേഖകൾ ചേർക്കുക",
    navVault: "കീപ്പ്",
    navScan: "സ്കാൻ",
    navReminders: "അലേർട്ടുകൾ",
    navSettings: "സെറ്റിംഗ്സ്",
    remindersTitle: "കാലാവധി അലേർട്ട് ടൈംലൈൻ",
    remindersSubtitle: "കാലാവധി തീരുന്നതിന് 7, 3, 1 ദിവസം മുമ്പ് സ്വയം അലേർട്ട്.",
    pushActive: "ബാക്ക്ഗ്രൗണ്ട് വെബ് പുഷ് സജീവം",
    pushInactive: "ബാക്ക്ഗ്രൗണ്ട് പുഷ് സജീവമല്ല",
    enablePushBtn: "അലേർട്ടുകൾ ഓൺ ചെയ്യുക",
    testPushBtn: "ടെസ്റ്റ് അലേർട്ട് അയക്കുക",
    noScheduledReminders:
      "വരാനിരിക്കുന്ന അലേർട്ടുകൾ ഒന്നുമില്ല. കാലാവധിയുള്ള ഒരു രേഖ ചേർക്കുമ്പോൾ അലേർട്ടുകൾ സ്വയം സെറ്റ് ആകും.",
    reminderOffsets: {
      d7: "7 ദിവസം മുമ്പ്",
      d3: "3 ദിവസം മുമ്പ്",
      d1: "1 ദിവസം മുമ്പ്",
    },
    onboarding: {
      skip: "ഒഴിവാക്കുക",
      next: "അടുത്തത്",
      back: "പിന്നോട്ട്",
      finish: "വോൾട്ട് തുറക്കുക",
      step1Title: "1. PDF അല്ലെങ്കിൽ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക",
      step1Desc:
        "RC, ഇൻഷുറൻസ്, PUC, പാസ്‌പോർട്ട്, വാറന്റി, ബില്ലുകൾ എന്നിവ സ്കാൻ ചെയ്യൂ. നിങ്ങളുടെ ഫയലുകൾ ഫോണിൽ തന്നെ സുരക്ഷിതമായിരിക്കും.",
      step2Title: "2. AI കാലാവധി സ്വയം കണ്ടെത്തുന്നു",
      step2Desc:
        "ഫോണിലെ OCR & PDF റീഡർ ടെക്സ്റ്റ് വായിക്കുകയും AI രേഖയുടെ പേരും കാലാവധി തീയതിയും 1 ടാപ്പിൽ തിരിച്ചറിയുകയും ചെയ്യുന്നു.",
      step3Title: "3. ഓട്ടോമാറ്റിക് അലേർട്ടുകൾ നേടൂ",
      step3Desc:
        "കാലാവധി തീരുന്നതിന് 7, 3, 1 ദിവസം മുമ്പ് അറിയിപ്പുകൾ ലഭിക്കും — കൂടാതെ RC, ലൈസൻസ്, ഇൻഷുറൻസ് 1-ടാപ്പിൽ കാണാം.",
      notifyTitle: "ഒരു പുതുക്കലും ഇനി മറക്കില്ല",
      notifyDesc:
        "ആപ്പ് അടച്ചിരിക്കുമ്പോൾ പോലും മുന്നറിയിപ്പുകൾ ലഭിക്കാൻ നോട്ടിഫിക്കേഷൻ അനുമതി നൽകൂ.",
      allowAlertsBtn: "അലേർട്ടുകൾ ഓൺ ചെയ്യുക (അനുമതി നൽകുക)",
      alertsEnabledLabel: "എക്സ്പയറി അലേർട്ടുകൾ സജീവമായി!",
    },
    settings: {
      title: "YAWMATIC Keep സെറ്റിംഗ്സ്",
      subtitle: "100% ₹0 ചെലവില്ലാത്ത ലോക്കൽ-ഫസ്റ്റ് ആപ്പ്",
      localStorageTitle: "ലോക്കൽ IndexedDB വോൾട്ട്",
      loadDemo: "ഡെമോ",
      appearance: "തീം",
      themeAuto: "ഓട്ടോ",
      themeLight: "ലൈറ്റ്",
      themeDark: "ഡാർക്ക്",
      language: "Language / ഭാഷ",
      appLockTitle: "4-അക്ക ആപ്പ് ലോക്ക്",
      appLockActive: "സജീവം — PIN ഫോണിൽ സുരക്ഷിതമായി ഹാഷ് ചെയ്തിരിക്കുന്നു",
      appLockInactive: "രേഖകൾ 4-അക്ക PIN ഉപയോഗിച്ച് സുരക്ഷിതമാക്കുക",
      disable: "ഓഫ്",
      enable: "ഓൺ",
      change: "മാറ്റുക",
      alertsTitle: "എക്സ്പയറി അലേർട്ട് നോട്ടിഫിക്കേഷനുകൾ",
      alertsDesc: "7, 3, 1 ദിവസം മുമ്പ് അറിയിപ്പ് നൽകുന്നു",
      enabled: "സജീവം",
      googleSyncTitle: "ഗൂഗിൾ ക്ലൗഡ് ബാക്കപ്പ് (മെറ്റാഡാറ്റ മാത്രം)",
      googleSyncDesc:
        "അലേർട്ടുകളും തീയതികളും സിങ്ക് ചെയ്യാൻ Google ഉപയോഗിച്ച് ലോഗിൻ ചെയ്യൂ. PDF/ഫോട്ടോകൾ ഫോണിൽ തന്നെ തുടരും.",
      continueWithGoogle: "Google വഴി തുടരുക",
      signOut: "ലോഗൗട്ട്",
      syncNow: "ഇപ്പോൾ സിങ്ക് ചെയ്യുക",
      syncing: "സിങ്ക് ചെയ്യുന്നു…",
      signedInAs: "ലോഗിൻ ചെയ്തത്",
      guestModeHint: "ലോഗിൻ ചെയ്യാതെയും ഗസ്റ്റ് ആയി ഓഫ്‌ലൈനിൽ ഉപയോഗിക്കാം.",
      affiliateTitle: '"ഉടൻ പുതുക്കുക" അഫിലിയേറ്റ് ലിങ്കുകൾ',
      vehicleAffiliateLabel: "വാഹന ഇൻഷുറൻസ് പുതുക്കൽ ലിങ്ക്",
      warrantyAffiliateLabel: "വാറന്റി എക്സ്റ്റൻഷൻ ലിങ്ക്",
      legalLinksLabel: "വിവരങ്ങളും നിയമങ്ങളും",
    },
    legal: {
      privacy: "സ്വകാര്യതാ നയം (Privacy)",
      terms: "നിബന്ധനകൾ (Terms)",
      about: "YAWMATIC-നെക്കുറിച്ച്",
    },
  },
};
