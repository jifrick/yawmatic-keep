"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Download,
  ExternalLink,
  MessageCircle,
  Pin,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import type {
  QuickPinSlot,
  VaultDocumentRecord,
  VaultSettings,
} from "@/types/vault";
import {
  formatCountdownLabel,
  formatReadableDate,
  getUrgencyLevel,
} from "@/lib/utils/dates";
import { shareVaultDocument } from "@/lib/utils/share";

interface DocumentViewerModalProps {
  doc: VaultDocumentRecord | null;
  settings: VaultSettings;
  onClose: () => void;
  onUpdateQuickPin: (docId: string, slot: QuickPinSlot | null) => Promise<void>;
  onUpdateExpiry: (docId: string, newExpiry: string | null) => Promise<void>;
  onDelete: (docId: string) => Promise<void>;
}

export function getRenewAffiliateUrl(
  doc: VaultDocumentRecord,
  settings: VaultSettings
): { url: string; label: string } | null {
  const urgency = getUrgencyLevel(doc.expiryDate);
  if (urgency !== "expired" && urgency !== "critical" && urgency !== "warning") {
    return null;
  }

  const lower = `${doc.title} ${doc.documentSubType || ""}`.toLowerCase();
  if (
    doc.category === "Vehicle" ||
    /insurance|policy|puc|motor/.test(lower)
  ) {
    return {
      url: settings.affiliateUrls.vehicleInsurance,
      label: "Renew Instantly",
    };
  }
  if (doc.category === "Warranties" || /warranty|care/.test(lower)) {
    return {
      url: settings.affiliateUrls.warranty,
      label: "Extend Warranty",
    };
  }
  if (doc.category === "Home & Bills") {
    return {
      url: settings.affiliateUrls.bills,
      label: "Pay Bill Now",
    };
  }
  return null;
}

export function DocumentViewerModal({
  doc,
  settings,
  onClose,
  onUpdateQuickPin,
  onUpdateExpiry,
  onDelete,
}: DocumentViewerModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!doc) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(doc.fileBlob);
    setObjectUrl(url);
    setDateInput(doc.expiryDate || "");
    setEditingDate(false);
    setConfirmDelete(false);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [doc]);

  if (!doc) return null;

  const isPdf =
    doc.mimeType === "application/pdf" ||
    doc.fileName.toLowerCase().endsWith(".pdf");
  const isImage = doc.mimeType.startsWith("image/");
  const urgency = getUrgencyLevel(doc.expiryDate);
  const renewCta = getRenewAffiliateUrl(doc, settings);

  const handleDownload = () => {
    if (!objectUrl) return;
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = doc.fileName;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white backdrop-blur-md">
      {/* Top Action Bar */}
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3 pt-safe">
        <div className="min-w-0 pr-3">
          <h2 className="truncate text-base font-bold">{doc.title}</h2>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{doc.category}</span>
            <span>•</span>
            <span
              className={
                urgency === "expired" || urgency === "critical"
                  ? "text-rose-400 font-semibold"
                  : urgency === "warning"
                    ? "text-amber-400 font-semibold"
                    : "text-emerald-400"
              }
            >
              {formatCountdownLabel(doc.expiryDate)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Main Document Preview */}
      <div className="flex-1 overflow-auto p-3 sm:p-6 flex items-center justify-center">
        {objectUrl && isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={objectUrl}
            alt={doc.title}
            className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
          />
        ) : objectUrl && isPdf ? (
          <iframe
            src={objectUrl}
            title={doc.title}
            className="h-full w-full max-w-3xl rounded-2xl bg-white"
          />
        ) : (
          <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
            <p className="text-sm font-semibold">{doc.fileName}</p>
            <p className="mt-2 text-xs text-slate-400 whitespace-pre-wrap">
              {doc.extractedText || "Stored offline in IndexedDB."}
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              Open / Download File
            </button>
          </div>
        )}
      </div>

      {/* Bottom Controls Sheet */}
      <footer className="border-t border-slate-800 bg-slate-900/95 px-4 py-3 pb-safe">
        <div className="mx-auto max-w-2xl space-y-3">
          {/* Quick Expiry Editor + Quick Pin */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {editingDate ? (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateExpiry(doc.id, dateInput || null);
                    setEditingDate(false);
                  }}
                  className="rounded-lg bg-sky-500 px-2.5 py-1 font-semibold text-white"
                >
                  Save
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingDate(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-slate-300 hover:bg-slate-700"
              >
                <Calendar className="h-3.5 w-3.5 text-sky-400" />
                Expiry: {formatReadableDate(doc.expiryDate)} (Tap to edit)
              </button>
            )}

            <div className="flex items-center gap-1">
              <Pin className="h-3.5 w-3.5 text-indigo-400 mr-1" />
              {(["rc", "license", "insurance"] as const).map((slot) => {
                const active = doc.quickPinSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onUpdateQuickPin(doc.id, active ? null : slot)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold uppercase ${
                      active
                        ? "bg-indigo-500 text-white"
                        : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Share / Renew / Delete Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => shareVaultDocument(doc, "native")}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-400"
            >
              <Share2 className="h-4 w-4" />
              Share File
            </button>
            <button
              type="button"
              onClick={() => shareVaultDocument(doc, "whatsapp")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </button>
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download file"
              className="inline-flex items-center justify-center rounded-xl bg-slate-800 p-2.5 text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
            </button>

            {renewCta && (
              <a
                href={renewCta.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-md"
              >
                {renewCta.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {confirmDelete ? (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(doc.id);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white"
              >
                Confirm Delete
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete document"
                className="inline-flex items-center justify-center rounded-xl bg-slate-800 p-2.5 text-rose-400 hover:bg-rose-950"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
