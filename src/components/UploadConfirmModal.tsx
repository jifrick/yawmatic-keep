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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#E6E3DD] bg-white shadow-2xl dark:border-white/10 dark:bg-[#161618] max-h-[92vh] overflow-y-auto pb-safe">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E6E3DD] bg-white/95 px-5 py-4 backdrop-blur dark:border-white/10 dark:bg-[#161618]/95">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F]/15 text-[#FF5A1F]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-extrabold tracking-tight">
                {extracting ? "Scanning on Device…" : "Confirm Document Details"}
              </h2>
              <p className="text-xs text-[#6B6864] dark:text-[#BFC2C7] truncate">
                {file.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-2 text-[#6B6864] hover:bg-black/5 dark:text-[#BFC2C7] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {extracting ? (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#FF5A1F]" />
              <p className="mt-4 text-sm font-bold">{progress.message}</p>
              <p className="mt-1 text-xs text-[#6B6864] dark:text-[#BFC2C7]">
                Your file never leaves this device — only extracted text is parsed.
              </p>
              <div className="mx-auto mt-5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#FF5A1F] transition-all duration-300"
                  style={{ width: `${Math.max(8, progress.progress)}%` }}
                />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              {/* Parser source badge */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-[#0F0F10]">
                <div className="flex items-center gap-2 min-w-0">
                  {parsedMeta?.parserSource === "gemini" ? (
                    <>
                      <Sparkles className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                      <span className="truncate font-semibold">
                        Extracted with Gemini AI (Text-Only Free Tier)
                      </span>
                    </>
                  ) : (
                    <>
                      <Cpu className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="truncate font-semibold">
                        Parsed 100% Offline via Smart Regex
                      </span>
                    </>
                  )}
                </div>
                {parsedMeta && (
                  <span className="shrink-0 rounded-full bg-[#FF5A1F]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FF5A1F]">
                    {parsedMeta.confidence} conf.
                  </span>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
                  {error}
                </div>
              )}

              {/* Preview strip */}
              <div className="flex items-center gap-3 rounded-xl border border-[#E6E3DD] p-3 dark:border-white/10">
                {thumbnailDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbnailDataUrl}
                    alt={title || "Document preview"}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-black/10 dark:ring-white/10"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/10 text-[#FF5A1F]">
                    <FileText className="h-7 w-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#6B6864] dark:text-[#BFC2C7]">
                    Local File ({Math.max(1, Math.round(file.size / 1024))} KB)
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#171718] dark:text-[#F2F2F2]">
                    {extractedText
                      ? extractedText.slice(0, 140)
                      : "Stored securely in local IndexedDB."}
                  </p>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Honda Activa Insurance"
                  className="h-11 w-full rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3.5 text-sm font-semibold outline-none transition focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#0F0F10]"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
                  Category
                </label>
                <div className="flex flex-wrap gap-2">
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        category === cat
                          ? "bg-[#FF5A1F] text-[#161311]"
                          : "border border-[#E6E3DD] bg-[#F8F7F5] text-[#6B6864] hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#0F0F10] dark:text-[#BFC2C7]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Expiry Date */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
                    <Calendar className="h-3.5 w-3.5 text-[#FF5A1F]" />
                    Expiry / Due Date
                  </label>
                  {expiryDate && (
                    <button
                      type="button"
                      onClick={() => setExpiryDate("")}
                      className="text-[11px] font-semibold text-[#6B6864] hover:text-rose-500 dark:text-[#BFC2C7]"
                    >
                      Clear date
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E6E3DD] bg-[#F8F7F5] px-3.5 text-sm font-semibold outline-none focus:border-[#FF5A1F] dark:border-white/10 dark:bg-[#0F0F10]"
                />
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpiryDate(addMonthsToToday(6))}
                    className="rounded-lg border border-[#E6E3DD] bg-[#F8F7F5] px-2 py-1.5 text-[11px] font-semibold hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#0F0F10]"
                  >
                    +6 Mo (PUC)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryDate(addMonthsToToday(12))}
                    className="rounded-lg border border-[#E6E3DD] bg-[#F8F7F5] px-2 py-1.5 text-[11px] font-semibold hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#0F0F10]"
                  >
                    +1 Yr (Policy)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpiryDate("")}
                    className="rounded-lg border border-[#E6E3DD] bg-[#F8F7F5] px-2 py-1.5 text-[11px] font-semibold hover:border-[#FF5A1F]/40 dark:border-white/10 dark:bg-[#0F0F10]"
                  >
                    No Expiry
                  </button>
                </div>
              </div>

              {/* Automatic Reminder Schedule */}
              {expiryDate && (
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
                    <BellRing className="h-3.5 w-3.5 text-[#FF5A1F]" />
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
                          className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                            active
                              ? "border-[#FF5A1F]/60 bg-[#FF5A1F]/15 text-[#FF5A1F]"
                              : "border-[#E6E3DD] text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7]"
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
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B6864] dark:text-[#BFC2C7]">
                  <Pin className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  Pin to Checkpoint Quick Access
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
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        quickPinSlot === slot.id
                          ? "border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#FF5A1F]"
                          : "border-[#E6E3DD] text-[#6B6864] dark:border-white/10 dark:text-[#BFC2C7]"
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
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] px-4 text-sm font-extrabold text-[#161311] shadow-[0_10px_24px_rgba(255,90,31,0.28)] transition hover:bg-[#FF7548] active:scale-[0.99] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Verify & Save to Device
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
