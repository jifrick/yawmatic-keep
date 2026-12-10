"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Cpu,
  FileText,
  Loader2,
  Pin,
  Sparkles,
  X,
} from "lucide-react";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type ExtractionProgress,
  type ParsedDocumentMetadata,
  type QuickPinSlot,
  type ReminderOffsetDays,
  type VaultDocumentRecord,
} from "@/types/vault";
import {
  createImageThumbnail,
  extractDocumentTextClient,
} from "@/lib/ocr/extractText";
import { parseDocumentText } from "@/lib/ai/parseDocument";
import {
  buildReminderRules,
  DEFAULT_REMINDER_OFFSETS,
  getTodayIsoDate,
} from "@/lib/utils/dates";

interface UploadConfirmModalProps {
  file: File | null;
  onClose: () => void;
  onSave: (record: VaultDocumentRecord) => Promise<void>;
}

function addMonthsToToday(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return getTodayIsoDate(d);
}

export function UploadConfirmModal({
  file,
  onClose,
  onSave,
}: UploadConfirmModalProps) {
  const [progress, setProgress] = useState<ExtractionProgress>({
    stage: "reading",
    progress: 0,
    message: "Initializing local scanner…",
  });
  const [extracting, setExtracting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("Other");
  const [expiryDate, setExpiryDate] = useState<string>("");
  const [reminders, setReminders] = useState<ReminderOffsetDays[]>([
    ...DEFAULT_REMINDER_OFFSETS,
  ]);
  const [quickPinSlot, setQuickPinSlot] = useState<QuickPinSlot | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [parsedMeta, setParsedMeta] = useState<ParsedDocumentMetadata | null>(
    null
  );
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | undefined>(
    undefined
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;

    const processFile = async () => {
      setExtracting(true);
      setError(null);
      try {
        const [text, thumb] = await Promise.all([
          extractDocumentTextClient(file, (p) => {
            if (!cancelled) setProgress(p);
          }),
          createImageThumbnail(file),
        ]);

        if (cancelled) return;
        setThumbnailDataUrl(thumb);
        setExtractedText(text);

        setProgress({
          stage: "ai-parsing",
          progress: 85,
          message: "Detecting document title, category & expiry date…",
        });

        const parsed = await parseDocumentText(text, file.name);
        if (cancelled) return;

        setParsedMeta(parsed);
        setTitle(parsed.title);
        setCategory(parsed.category);
        setExpiryDate(parsed.expiryDate ?? "");
        setReminders(
          parsed.suggestedReminders.length > 0
            ? parsed.suggestedReminders
            : [...DEFAULT_REMINDER_OFFSETS]
        );

        // Suggest Checkpoint Quick-Pin automatically for RC, License, Insurance
        if (parsed.documentSubType === "rc") setQuickPinSlot("rc");
        else if (parsed.documentSubType === "license") setQuickPinSlot("license");
        else if (parsed.documentSubType === "insurance")
          setQuickPinSlot("insurance");

        setProgress({
          stage: "done",
          progress: 100,
          message: "Ready to verify & save",
        });
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not scan text automatically. You can still enter details manually."
        );
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      } finally {
        if (!cancelled) setExtracting(false);
      }
    };

    processFile();
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (!file) return null;

  const toggleReminder = (offset: ReminderOffsetDays) => {
    setReminders((prev) =>
      prev.includes(offset)
        ? prev.filter((o) => o !== offset)
        : [...prev, offset].sort((a, b) => b - a)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    try {
      const normalizedExpiry = expiryDate.trim() ? expiryDate.trim() : null;
      const now = new Date().toISOString();
      const record: VaultDocumentRecord = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        title: title.trim(),
        category,
        expiryDate: normalizedExpiry,
        reminders: buildReminderRules(normalizedExpiry, reminders),
        quickPinSlot,
        extractedText: extractedText.slice(0, 4000),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSize: file.size,
        documentSubType: parsedMeta?.documentSubType || "other",
        parsedBy: parsedMeta?.parserSource || "manual",
        createdAt: now,
        updatedAt: now,
        fileBlob: file,
        thumbnailDataUrl,
      };
      await onSave(record);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {extracting ? "Scanning on Device…" : "Confirm Document Details"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[230px]">
                {file.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {extracting ? (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-sky-500" />
              <p className="mt-4 text-sm font-semibold">{progress.message}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Your file never leaves this device — only extracted text is parsed.
              </p>
              <div className="mx-auto mt-5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-300"
                  style={{ width: `${Math.max(8, progress.progress)}%` }}
                />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              {/* Parser source badge */}
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70">
                <div className="flex items-center gap-2">
                  {parsedMeta?.parserSource === "gemini" ? (
                    <>
                      <Sparkles className="h-4 w-4 text-sky-500" />
                      <span className="font-medium text-sky-700 dark:text-sky-300">
                        Extracted with Gemini AI (Text-Only Free Tier)
                      </span>
                    </>
                  ) : (
                    <>
                      <Cpu className="h-4 w-4 text-emerald-500" />
                      <span className="font-medium text-emerald-700 dark:text-emerald-300">
                        Parsed 100% Offline via Smart Regex
                      </span>
                    </>
                  )}
                </div>
                {parsedMeta && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
                    {parsedMeta.confidence} conf.
                  </span>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  {error}
                </div>
              )}

              {/* Preview strip */}
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                {thumbnailDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbnailDataUrl}
                    alt={title || "Document preview"}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    <FileText className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Local Vault File ({Math.max(1, Math.round(file.size / 1024))} KB)
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                    {extractedText
                      ? extractedText.slice(0, 140)
                      : "Stored securely in local IndexedDB."}
                  </p>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Honda Activa Insurance"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        category === cat
                          ? "bg-sky-500 text-white shadow-sm"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Expiry Date + 1-tap quick date adjustments */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-sky-500" />
                    Expiry / Due Date
                  </label>
                  {expiryDate && (
                    <button
                      type="button"
                      onClick={() => setExpiryDate("")}
                      className="text-[11px] font-medium text-slate-400 hover:text-rose-500"
                    >
                      Clear date
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExpiryDate(addMonthsToToday(6))}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  >
                    +6 Months (PUC)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryDate(addMonthsToToday(12))}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  >
                    +1 Year (Insurance)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryDate("")}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Lifetime / No Expiry
                  </button>
                </div>
              </div>

              {/* Automatic Reminder Schedule */}
              {expiryDate && (
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <BellRing className="h-3.5 w-3.5 text-amber-500" />
                    Auto Expiry Reminders
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {DEFAULT_REMINDER_OFFSETS.map((offset) => {
                      const active = reminders.includes(offset);
                      return (
                        <button
                          key={offset}
                          type="button"
                          onClick={() => toggleReminder(offset)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-amber-400/60 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              : "border-slate-200 bg-transparent text-slate-500 dark:border-slate-700"
                          }`}
                        >
                          {offset} day{offset > 1 ? "s" : ""} before
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Checkpoint Quick-Pin */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Pin className="h-3.5 w-3.5 text-indigo-500" />
                  Pin to Checkpoint Quick Access (Optional)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: null, label: "None" },
                      { id: "rc", label: "RC" },
                      { id: "license", label: "License" },
                      { id: "insurance", label: "Insurance" },
                    ] as const
                  ).map((slot) => (
                    <button
                      key={String(slot.id)}
                      type="button"
                      onClick={() => setQuickPinSlot(slot.id)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                        quickPinSlot === slot.id
                          ? "border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                          : "border-slate-200 text-slate-500 dark:border-slate-700"
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 transition active:scale-[0.99] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Verify & Save to Local Vault
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
