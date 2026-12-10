import type { VaultDocumentRecord } from "@/types/vault";
import { formatCountdownLabel, formatReadableDate } from "@/lib/utils/dates";

/**
 * Shares a document using the native Web Share API (including the actual PDF/image file
 * when supported on mobile browsers & Capacitor WebViews) with a clean WhatsApp/download fallback.
 */
export async function shareVaultDocument(
  doc: VaultDocumentRecord,
  mode: "native" | "whatsapp" = "native"
): Promise<{ ok: boolean; method: "web-share-file" | "web-share-text" | "whatsapp" | "download" }> {
  const summaryLines = [
    `*${doc.title}* (${doc.category})`,
    doc.expiryDate
      ? `Valid till: ${formatReadableDate(doc.expiryDate)} (${formatCountdownLabel(doc.expiryDate)})`
      : "Stored securely in YAWMATIC Keep",
  ];
  const shareText = summaryLines.join("\n");

  if (mode === "whatsapp") {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    return { ok: true, method: "whatsapp" };
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([doc.fileBlob], doc.fileName, {
        type: doc.mimeType || doc.fileBlob.type || "application/octet-stream",
      });
      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: doc.title,
          text: shareText,
          files: [file],
        });
        return { ok: true, method: "web-share-file" };
      }

      await navigator.share({
        title: doc.title,
        text: shareText,
      });
      return { ok: true, method: "web-share-text" };
    } catch (err) {
      // User cancelled share sheet
      if (err instanceof Error && err.name === "AbortError") {
        return { ok: false, method: "web-share-text" };
      }
    }
  }

  // Fallback: trigger local file download
  const url = URL.createObjectURL(doc.fileBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = doc.fileName;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, method: "download" };
}
