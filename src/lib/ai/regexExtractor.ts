import type {
  DocumentCategory,
  ParsedDocumentMetadata,
  QuickPinSlot,
} from "@/types/vault";
import { DEFAULT_REMINDER_OFFSETS, parseIsoDateLocal } from "@/lib/utils/dates";

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

interface DateCandidate {
  isoDate: string;
  score: number;
}

const EXPIRY_CONTEXT_PATTERN =
  /(valid\s*(?:upto|up\s*to|till|thru|through|until)|expir(?:y|es|ation)|due\s*date|pay\s*by|last\s*date|period\s*of\s*insurance\s*(?:to|till)|policy\s*end|renew(?:al)?\s*(?:date|by|before)|end\s*date|date\s*of\s*expiry|valid\s*to)/i;

const ISSUE_CONTEXT_PATTERN =
  /(issue\s*date|issued\s*on|date\s*of\s*issue|dob|date\s*of\s*birth|invoice\s*date|bill\s*date|start\s*date|commencement|policy\s*from|valid\s*from)/i;

function normalizeTwoDigitYear(year: number): number {
  if (year >= 100) return year;
  return year >= 70 ? 1900 + year : 2000 + year;
}

function toValidIso(year: number, month: number, day: number): string | null {
  if (year < 1990 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return parseIsoDateLocal(iso) ? iso : null;
}

/**
 * Smart offline regex & context-weighted date extractor.
 * Prioritizes dates appearing near expiry/due/valid-upto labels and avoids DOB/issue dates.
 */
export function extractBestExpiryDate(text: string): {
  expiryDate: string | null;
  confidence: "high" | "medium" | "low";
} {
  if (!text.trim()) {
    return { expiryDate: null, confidence: "low" };
  }

  const candidates: DateCandidate[] = [];
  const normalized = text.replace(/\r/g, "\n");

  const addCandidate = (isoDate: string | null, index: number) => {
    if (!isoDate) return;
    const prevNewline = normalized.lastIndexOf("\n", Math.max(0, index - 1));
    const lineStart = prevNewline === -1 ? 0 : prevNewline + 1;
    const nextNewline = normalized.indexOf("\n", index);
    const lineEnd = nextNewline === -1 ? normalized.length : nextNewline;

    const windowBefore = normalized.slice(Math.max(lineStart, index - 65), index);
    const windowAfter = normalized.slice(index, Math.min(lineEnd, index + 35));
    let score = 1;

    if (EXPIRY_CONTEXT_PATTERN.test(windowBefore)) {
      score += 10;
    } else if (EXPIRY_CONTEXT_PATTERN.test(windowAfter)) {
      score += 5;
    }

    if (ISSUE_CONTEXT_PATTERN.test(windowBefore)) {
      score -= 8;
    }

    // Slightly favor future or recent-year dates over very old dates
    const year = Number(isoDate.slice(0, 4));
    const currentYear = new Date().getFullYear();
    if (year >= currentYear && year <= currentYear + 15) {
      score += 2;
    } else if (year < currentYear - 2) {
      score -= 3;
    }

    candidates.push({ isoDate, score });
  };

  // 1. YYYY-MM-DD or YYYY/MM/DD
  for (const match of normalized.matchAll(/\b(20\d{2}|19\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) {
    addCandidate(
      toValidIso(Number(match[1]), Number(match[2]), Number(match[3])),
      match.index ?? 0
    );
  }

  // 2. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, or DD-MM-YY
  for (const match of normalized.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g)) {
    const first = Number(match[1]);
    const second = Number(match[2]);
    const year = normalizeTwoDigitYear(Number(match[3]));
    // Prefer DD/MM/YYYY (standard across India/EU/global docs), swap only if second > 12
    const day = second > 12 && first <= 12 ? second : first;
    const month = second > 12 && first <= 12 ? first : second;
    addCandidate(toValidIso(year, month, day), match.index ?? 0);
  }

  // 3. DD MMM YYYY or DD Month YYYY (e.g., 14 Aug 2027, 14-Aug-2027)
  for (const match of normalized.matchAll(
    /\b(\d{1,2})[\s,-]+([A-Za-z]{3,9})[\s,-]+(\d{2,4})\b/g
  )) {
    const monthNum = MONTHS[match[2].toLowerCase()];
    if (!monthNum) continue;
    const year = normalizeTwoDigitYear(Number(match[3]));
    addCandidate(toValidIso(year, monthNum, Number(match[1])), match.index ?? 0);
  }

  // 4. MMM DD, YYYY (e.g., Aug 14, 2027)
  for (const match of normalized.matchAll(
    /\b([A-Za-z]{3,9})[\s.-]+(\d{1,2}),?\s+(\d{4})\b/g
  )) {
    const monthNum = MONTHS[match[1].toLowerCase()];
    if (!monthNum) continue;
    addCandidate(
      toValidIso(Number(match[3]), monthNum, Number(match[2])),
      match.index ?? 0
    );
  }

  if (candidates.length === 0) {
    return { expiryDate: null, confidence: "low" };
  }

  // Deduplicate keeping max score per date; break ties with later date
  const byDate = new Map<string, number>();
  for (const c of candidates) {
    const existing = byDate.get(c.isoDate);
    if (existing === undefined || c.score > existing) {
      byDate.set(c.isoDate, c.score);
    }
  }

  const sorted = Array.from(byDate.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0].localeCompare(a[0]);
  });

  const [bestDate, bestScore] = sorted[0];
  if (bestScore <= -4) {
    return { expiryDate: null, confidence: "low" };
  }

  return {
    expiryDate: bestDate,
    confidence: bestScore >= 10 ? "high" : bestScore >= 2 ? "medium" : "low",
  };
}

export function inferCategoryAndTitle(
  text: string,
  fileName: string
): {
  title: string;
  category: DocumentCategory;
  documentSubType: string;
  suggestedQuickPin: QuickPinSlot | null;
} {
  const combined = `${fileName}\n${text}`.toLowerCase();

  // Vehicle documents
  if (
    /(motor\s*insurance|vehicle\s*insurance|two\s*wheeler|four\s*wheeler|third\s*party|own\s*damage|acko|digit\s*insurance|icici\s*lombard|bajaj\s*allianz|hdfc\s*ergo|new\s*india\s*assurance|policy\s*no)/i.test(
      combined
    )
  ) {
    const vehicleMatch = text.match(
      /(honda\s+\w+|hero\s+\w+|tvs\s+\w+|bajaj\s+\w+|yamaha\s+\w+|suzuki\s+\w+|maruti\s+\w+|hyundai\s+\w+|tata\s+\w+|kia\s+\w+|royal\s+enfield\s*\w*)/i
    );
    return {
      title: vehicleMatch
        ? `${toTitleCase(vehicleMatch[1])} Insurance`
        : "Vehicle Insurance Policy",
      category: "Vehicle",
      documentSubType: "insurance",
      suggestedQuickPin: "insurance",
    };
  }

  if (
    /(pollution\s*under\s*control|\bpuc\b|pucc|emission\s*test)/i.test(combined)
  ) {
    return {
      title: "Vehicle PUC Certificate",
      category: "Vehicle",
      documentSubType: "puc",
      suggestedQuickPin: null,
    };
  }

  if (
    /(registration\s*certificate|form\s*23|chassis\s*no|engine\s*no|regn\s*no|\brc\b|parivahan|mparivahan)/i.test(
      combined
    )
  ) {
    const regMatch = text.match(/\b([A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{3,4})\b/);
    return {
      title: regMatch ? `Vehicle RC (${regMatch[1].replace(/\s+/g, " ")})` : "Vehicle RC",
      category: "Vehicle",
      documentSubType: "rc",
      suggestedQuickPin: "rc",
    };
  }

  if (/(driving\s*licen[cs]e|\bdl\s*no\b|transport\s*authority)/i.test(combined)) {
    return {
      title: "Driving Licence",
      category: "ID & Travel",
      documentSubType: "license",
      suggestedQuickPin: "license",
    };
  }

  // ID & Travel
  if (/(passport|republic\s*of\s*india|nationality|p<[a-z]{3})/i.test(combined)) {
    return {
      title: "Passport",
      category: "ID & Travel",
      documentSubType: "passport",
      suggestedQuickPin: null,
    };
  }

  if (/(visa|boarding\s*pass|flight|itinerary|aadhaar|uidai|pan\s*card)/i.test(combined)) {
    const label = /visa/i.test(combined)
      ? "Travel Visa"
      : /aadhaar/i.test(combined)
        ? "Aadhaar Card"
        : /pan\s*card/i.test(combined)
          ? "PAN Card"
          : "ID & Travel Document";
    return {
      title: label,
      category: "ID & Travel",
      documentSubType: "id",
      suggestedQuickPin: null,
    };
  }

  // Home & Bills
  if (
    /(electricity|bescom|msedcl|tata\s*power|adani\s*electricity|tneb|kseb|gas\s*bill|indane|bharatgas|piped\s*gas|water\s*bill|broadband|wifi|internet\s*bill|subscription|receipt|invoice|tax\s*invoice)/i.test(
      combined
    )
  ) {
    const label = /electricity|power|bescom|msedcl|tneb|kseb/i.test(combined)
      ? "Electricity Bill"
      : /gas/i.test(combined)
        ? "Gas Bill"
        : /broadband|wifi|internet/i.test(combined)
          ? "Broadband Bill"
          : /subscription/i.test(combined)
            ? "Subscription Receipt"
            : "Utility Bill / Receipt";
    return {
      title: label,
      category: "Home & Bills",
      documentSubType: "bill",
      suggestedQuickPin: null,
    };
  }

  // Warranties
  if (
    /(warranty|guarantee|applecare|extended\s*care|serial\s*no|service\s*plan)/i.test(
      combined
    )
  ) {
    return {
      title: "Product Warranty Card",
      category: "Warranties",
      documentSubType: "warranty",
      suggestedQuickPin: null,
    };
  }

  // Clean filename fallback
  const cleanName = fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();

  return {
    title: cleanName ? toTitleCase(cleanName).slice(0, 60) : "Saved Document",
    category: "Other",
    documentSubType: "other",
    suggestedQuickPin: null,
  };
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Complete offline fallback parser (works with zero network and zero API keys).
 */
export function parseDocumentOffline(
  extractedText: string,
  fileName: string
): ParsedDocumentMetadata {
  const { expiryDate, confidence } = extractBestExpiryDate(extractedText);
  const inferred = inferCategoryAndTitle(extractedText, fileName);

  return {
    title: inferred.title,
    category: inferred.category,
    expiryDate,
    suggestedReminders: expiryDate ? [...DEFAULT_REMINDER_OFFSETS] : [],
    documentSubType: inferred.documentSubType,
    confidence,
    parserSource: "regex-fallback",
    reason: "Parsed locally using offline regex & keyword detection",
  };
}
