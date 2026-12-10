import type { ParsedDocumentMetadata } from "@/types/vault";
import { parseDocumentOffline } from "@/lib/ai/regexExtractor";

/**
 * Parses extracted text into structured document metadata.
 * Sends ONLY text (never the binary PDF/image) to /api/parse-document.
 * Automatically falls back to the offline regex/heuristic extractor when offline
 * or when GEMINI_API_KEY is not configured.
 */
export async function parseDocumentText(
  extractedText: string,
  fileName: string
): Promise<ParsedDocumentMetadata> {
  const trimmedText = extractedText.slice(0, 8000).trim();

  // If completely offline, skip network immediately
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return parseDocumentOffline(trimmedText, fileName);
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "";
  const endpoint = `${baseUrl}/api/parse-document`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: trimmedText,
        fileName,
        today: new Date().toISOString().slice(0, 10),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return parseDocumentOffline(trimmedText, fileName);
    }

    const data = (await response.json()) as ParsedDocumentMetadata;
    if (!data || !data.title || !data.category) {
      return parseDocumentOffline(trimmedText, fileName);
    }

    return data;
  } catch {
    return parseDocumentOffline(trimmedText, fileName);
  } finally {
    clearTimeout(timeout);
  }
}
