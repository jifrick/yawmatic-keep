export type DocumentCategory =
  | "Vehicle"
  | "ID & Travel"
  | "Home & Bills"
  | "Warranties"
  | "Other";

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  "Vehicle",
  "ID & Travel",
  "Home & Bills",
  "Warranties",
  "Other",
];

export type QuickPinSlot = "rc" | "license" | "insurance";

export type ReminderOffsetDays = 7 | 3 | 1;

export interface ReminderRule {
  offsetDays: ReminderOffsetDays;
  enabled: boolean;
  /** ISO date string (YYYY-MM-DD) when this reminder should fire */
  triggerDate: string;
  /** Whether the user has already been notified for this occurrence */
  notified?: boolean;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  /** ISO YYYY-MM-DD expiry or due date, or null if none detected */
  expiryDate: string | null;
  /** Default [7, 3, 1] days before expiry */
  reminders: ReminderRule[];
  /** Quick-Pin slot for Checkpoint Quick Access bar */
  quickPinSlot?: QuickPinSlot | null;
  /** Extracted text snippet / OCR preview (for instant offline search) */
  extractedText: string;
  /** Original file name */
  fileName: string;
  /** File MIME type (application/pdf, image/jpeg, image/png, image/webp, etc.) */
  mimeType: string;
  /** File size in bytes */
  fileSize: number;
  /** Optional renewal tag e.g. "insurance", "puc", "warranty", "bill" */
  documentSubType?: string;
  /** Parser engine that produced the metadata */
  parsedBy: "gemini" | "regex-fallback" | "manual";
  /** Optional user notes */
  notes?: string;
  createdAt: string;
  updatedAt: string;
  /** Optional Supabase sync timestamp */
  syncedAt?: string | null;
}

/** Stored in IndexedDB alongside the binary Blob so files never leave the device */
export interface VaultDocumentRecord extends VaultDocument {
  fileBlob: Blob;
  /** Optional lightweight thumbnail data URL for images */
  thumbnailDataUrl?: string;
}

export interface ParsedDocumentMetadata {
  title: string;
  category: DocumentCategory;
  expiryDate: string | null;
  suggestedReminders: ReminderOffsetDays[];
  documentSubType: string;
  confidence: "high" | "medium" | "low";
  parserSource: "gemini" | "regex-fallback";
  reason?: string;
}

export interface ExtractionProgress {
  stage: "reading" | "ocr" | "pdf-text" | "ai-parsing" | "done";
  progress: number; // 0..100
  message: string;
}

export interface VaultSettings {
  id: "user-settings";
  pinEnabled: boolean;
  /** SHA-256 hex digest of 4-digit PIN (never stored in plaintext) */
  pinHash: string | null;
  notificationsEnabled: boolean;
  theme: "system" | "dark" | "light";
  supabaseSyncEnabled: boolean;
  affiliateUrls: {
    vehicleInsurance: string;
    warranty: string;
    bills: string;
  };
}
