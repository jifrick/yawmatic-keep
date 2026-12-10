import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  QuickPinSlot,
  VaultDocument,
  VaultDocumentRecord,
  VaultSettings,
} from "@/types/vault";

const DB_NAME = "yawmatic-vault-db";
const DB_VERSION = 1;

interface YawmaticVaultDB extends DBSchema {
  documents: {
    key: string;
    value: VaultDocumentRecord;
    indexes: {
      "by-category": string;
      "by-expiryDate": string;
      "by-updatedAt": string;
    };
  };
  settings: {
    key: "user-settings";
    value: VaultSettings;
  };
}

let dbPromise: Promise<IDBPDatabase<YawmaticVaultDB>> | null = null;

function getDb(): Promise<IDBPDatabase<YawmaticVaultDB>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only available in the browser."));
  }
  if (!dbPromise) {
    dbPromise = openDB<YawmaticVaultDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("documents")) {
          const docStore = db.createObjectStore("documents", { keyPath: "id" });
          docStore.createIndex("by-category", "category");
          docStore.createIndex("by-expiryDate", "expiryDate");
          docStore.createIndex("by-updatedAt", "updatedAt");
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_SETTINGS: VaultSettings = {
  id: "user-settings",
  pinEnabled: false,
  pinHash: null,
  notificationsEnabled: false,
  theme: "system",
  supabaseSyncEnabled: false,
  affiliateUrls: {
    vehicleInsurance:
      process.env.NEXT_PUBLIC_AFFILIATE_VEHICLE_INSURANCE_URL ||
      "https://www.acko.com/",
    warranty:
      process.env.NEXT_PUBLIC_AFFILIATE_WARRANTY_URL ||
      "https://www.onsitego.com/",
    bills:
      process.env.NEXT_PUBLIC_AFFILIATE_BILLS_URL || "https://paytm.com/",
  },
};

export async function listVaultDocuments(): Promise<VaultDocumentRecord[]> {
  const db = await getDb();
  const docs = await db.getAll("documents");
  return docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getVaultDocument(
  id: string
): Promise<VaultDocumentRecord | undefined> {
  const db = await getDb();
  return db.get("documents", id);
}

export async function saveVaultDocument(
  record: VaultDocumentRecord
): Promise<VaultDocumentRecord> {
  const db = await getDb();

  // Ensure each Quick-Pin slot (rc, license, insurance) points to at most one doc
  if (record.quickPinSlot) {
    const allDocs = await db.getAll("documents");
    const tx = db.transaction("documents", "readwrite");
    for (const existing of allDocs) {
      if (
        existing.id !== record.id &&
        existing.quickPinSlot === record.quickPinSlot
      ) {
        await tx.store.put({ ...existing, quickPinSlot: null });
      }
    }
    await tx.store.put(record);
    await tx.done;
    return record;
  }

  await db.put("documents", record);
  return record;
}

export async function updateQuickPinSlot(
  docId: string,
  slot: QuickPinSlot | null
): Promise<void> {
  const db = await getDb();
  const allDocs = await db.getAll("documents");
  const tx = db.transaction("documents", "readwrite");
  for (const doc of allDocs) {
    if (doc.id === docId) {
      await tx.store.put({
        ...doc,
        quickPinSlot: slot,
        updatedAt: new Date().toISOString(),
      });
    } else if (slot && doc.quickPinSlot === slot) {
      await tx.store.put({ ...doc, quickPinSlot: null });
    }
  }
  await tx.done;
}

export async function updateVaultDocumentMetadata(
  id: string,
  patch: Partial<VaultDocument>
): Promise<VaultDocumentRecord | undefined> {
  const db = await getDb();
  const existing = await db.get("documents", id);
  if (!existing) return undefined;
  const updated: VaultDocumentRecord = {
    ...existing,
    ...patch,
    id: existing.id,
    fileBlob: existing.fileBlob,
    updatedAt: new Date().toISOString(),
  };
  await db.put("documents", updated);
  return updated;
}

export async function deleteVaultDocument(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("documents", id);
}

export async function getVaultSettings(): Promise<VaultSettings> {
  const db = await getDb();
  const saved = await db.get("settings", "user-settings");
  if (!saved) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    affiliateUrls: {
      ...DEFAULT_SETTINGS.affiliateUrls,
      ...(saved.affiliateUrls || {}),
    },
  };
}

export async function saveVaultSettings(
  settings: VaultSettings
): Promise<VaultSettings> {
  const db = await getDb();
  await db.put("settings", settings);
  return settings;
}

/**
 * Computes a local SHA-256 hash of the 4-digit PIN using Web Crypto API
 * so the raw PIN is never stored in IndexedDB or localStorage.
 */
export async function hashPin(pin: string): Promise<string> {
  const salted = `yawmatic-vault::${pin}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Minimal deterministic fallback for non-secure HTTP contexts
  let hash = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Estimates local IndexedDB storage consumed by stored documents.
 */
export function calculateVaultStorageBytes(docs: VaultDocumentRecord[]): number {
  return docs.reduce((sum, doc) => sum + (doc.fileBlob?.size || doc.fileSize || 0), 0);
}
