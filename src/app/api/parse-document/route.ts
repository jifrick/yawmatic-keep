import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type ParsedDocumentMetadata,
  type ReminderOffsetDays,
} from "@/types/vault";
import { parseDocumentOffline } from "@/lib/ai/regexExtractor";
import { DEFAULT_REMINDER_OFFSETS, parseIsoDateLocal } from "@/lib/utils/dates";

const ALLOWED_REMINDERS = new Set<ReminderOffsetDays>([7, 3, 1]);

function sanitizeCategory(value: unknown): DocumentCategory {
  if (
    typeof value === "string" &&
    DOCUMENT_CATEGORIES.includes(value as DocumentCategory)
  ) {
    return value as DocumentCategory;
  }
  return "Other";
}

function sanitizeExpiryDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const trimmed = value.trim().slice(0, 10);
  return parseIsoDateLocal(trimmed) ? trimmed : null;
}

function sanitizeReminders(
  value: unknown,
  expiryDate: string | null
): ReminderOffsetDays[] {
  if (!expiryDate) return [];
  if (!Array.isArray(value)) return [...DEFAULT_REMINDER_OFFSETS];
  const valid = value
    .map((n) => Number(n))
    .filter((n): n is ReminderOffsetDays =>
      ALLOWED_REMINDERS.has(n as ReminderOffsetDays)
    );
  return valid.length > 0
    ? Array.from(new Set(valid))
    : [...DEFAULT_REMINDER_OFFSETS];
}

export async function POST(req: NextRequest) {
  let body: { text?: string; fileName?: string; today?: string } = {};

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const text = typeof body.text === "string" ? body.text.slice(0, 8000) : "";
  const fileName =
    typeof body.fileName === "string" ? body.fileName.slice(0, 180) : "document";
  const today =
    typeof body.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today)
      ? body.today
      : new Date().toISOString().slice(0, 10);

  if (!text.trim() && !fileName.trim()) {
    return NextResponse.json(
      { error: "Missing extracted document text" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();

  // Zero-cost graceful fallback when GEMINI_API_KEY is not yet configured
  if (!apiKey) {
    return NextResponse.json(parseDocumentOffline(text, fileName));
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  const candidateModels = Array.from(
    new Set([primaryModel, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"])
  );

  try {
    const ai = new GoogleGenAI({ apiKey });
    let raw: string | null | undefined;
    let lastError: unknown;

    for (const model of candidateModels) {
      try {
        const interaction = await ai.interactions.create(
          {
            model,
            store: false,
            system_instruction: [
              "You are YAWMATIC Keep's lightweight document metadata extractor.",
              "Given OCR/PDF text from a personal document or bill, extract:",
              "1) title: concise human-friendly title (e.g. 'Honda Activa Insurance', 'Aadhaar Card', 'BESCOM Electricity Bill').",
              "2) category: strictly one of 'Vehicle', 'ID & Travel', 'Home & Bills', 'Warranties', 'Other'.",
              "3) expiryDate: ISO date YYYY-MM-DD for expiry / valid upto / due date / renewal date, or null if none exists. Ignore date of birth or issue dates.",
              "4) suggestedReminders: array containing reminder day offsets from [7, 3, 1] when expiryDate exists, or [] when null.",
              "5) documentSubType: short lowercase label like 'rc', 'insurance', 'puc', 'license', 'passport', 'bill', 'warranty', 'other'.",
              "6) confidence: 'high', 'medium', or 'low'.",
            ].join("\n"),
            input: `Today's date: ${today}\nFilename: ${fileName}\n\nExtracted Document Text:\n${text || "(no OCR text, infer from filename)"}`,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  category: {
                    type: "string",
                    enum: [
                      "Vehicle",
                      "ID & Travel",
                      "Home & Bills",
                      "Warranties",
                      "Other",
                    ],
                  },
                  expiryDate: {
                    type: ["string", "null"],
                    description: "ISO YYYY-MM-DD expiry or due date, or null",
                  },
                  suggestedReminders: {
                    type: "array",
                    items: { type: "integer", enum: [7, 3, 1] },
                  },
                  documentSubType: { type: "string" },
                  confidence: {
                    type: "string",
                    enum: ["high", "medium", "low"],
                  },
                },
                required: [
                  "title",
                  "category",
                  "expiryDate",
                  "suggestedReminders",
                  "documentSubType",
                  "confidence",
                ],
              },
            },
          },
          {
            timeout_ms: 5000,
            retries: { strategy: "none" },
          }
        );
        raw = interaction.output_text;
        if (raw) break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!raw) {
      if (lastError) {
        console.warn("[YAWMATIC Keep] Gemini models unavailable, using offline fallback:", lastError);
      }
      return NextResponse.json(parseDocumentOffline(text, fileName));
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const offlineFallback = parseDocumentOffline(text, fileName);
    const expiryDate =
      sanitizeExpiryDate(parsed.expiryDate) ?? offlineFallback.expiryDate;

    const result: ParsedDocumentMetadata = {
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim().slice(0, 80)
          : offlineFallback.title,
      category: sanitizeCategory(parsed.category),
      expiryDate,
      suggestedReminders: sanitizeReminders(
        parsed.suggestedReminders,
        expiryDate
      ),
      documentSubType:
        typeof parsed.documentSubType === "string" &&
        parsed.documentSubType.trim()
          ? parsed.documentSubType.trim().toLowerCase()
          : offlineFallback.documentSubType,
      confidence:
        parsed.confidence === "high" ||
        parsed.confidence === "medium" ||
        parsed.confidence === "low"
          ? parsed.confidence
          : offlineFallback.confidence,
      parserSource: "gemini",
    };

    return NextResponse.json(result);
  } catch (error) {
    console.warn("[YAWMATIC Keep] Gemini fallback triggered:", error);
    return NextResponse.json(parseDocumentOffline(text, fileName));
  }
}
