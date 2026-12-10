import type { ReminderOffsetDays, ReminderRule } from "@/types/vault";

export const DEFAULT_REMINDER_OFFSETS: ReminderOffsetDays[] = [7, 3, 1];

/** Returns today's date as YYYY-MM-DD in local time. */
export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parses YYYY-MM-DD cleanly into a local midnight Date. */
export function parseIsoDateLocal(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 0, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Subtracts N calendar days from an ISO date string (YYYY-MM-DD). */
export function subtractDaysIso(isoDate: string, days: number): string {
  const parsed = parseIsoDateLocal(isoDate);
  if (!parsed) return isoDate;
  parsed.setDate(parsed.getDate() - days);
  return getTodayIsoDate(parsed);
}

/** Whole calendar days from today until expiryDate (negative means already expired). */
export function daysUntilExpiry(
  expiryDate: string | null,
  now: Date = new Date()
): number | null {
  if (!expiryDate) return null;
  const target = parseIsoDateLocal(expiryDate);
  if (!target) return null;
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );
  const diffMs = target.getTime() - todayMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export type UrgencyLevel = "expired" | "critical" | "warning" | "safe" | "none";

export function getUrgencyLevel(
  expiryDate: string | null,
  now: Date = new Date()
): UrgencyLevel {
  const days = daysUntilExpiry(expiryDate, now);
  if (days === null) return "none";
  if (days < 0) return "expired";
  if (days <= 3) return "critical";
  if (days <= 14) return "warning";
  return "safe";
}

export function formatCountdownLabel(
  expiryDate: string | null,
  now: Date = new Date()
): string {
  const days = daysUntilExpiry(expiryDate, now);
  if (days === null) return "No expiry date";
  if (days < -1) return `Expired ${Math.abs(days)} days ago`;
  if (days === -1) return "Expired yesterday";
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
}

export function formatReadableDate(isoDate: string | null): string {
  if (!isoDate) return "No expiry";
  const parsed = parseIsoDateLocal(isoDate);
  if (!parsed) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildReminderRules(
  expiryDate: string | null,
  offsets: ReminderOffsetDays[] = DEFAULT_REMINDER_OFFSETS,
  existingRules?: ReminderRule[]
): ReminderRule[] {
  if (!expiryDate) return [];
  const valid = parseIsoDateLocal(expiryDate);
  if (!valid) return [];

  return DEFAULT_REMINDER_OFFSETS.map((offset) => {
    const prev = existingRules?.find((r) => r.offsetDays === offset);
    const enabled = offsets.includes(offset);
    return {
      offsetDays: offset,
      enabled: prev ? prev.enabled : enabled,
      triggerDate: subtractDaysIso(expiryDate, offset),
      notified: prev?.triggerDate === subtractDaysIso(expiryDate, offset) ? prev.notified : false,
    };
  });
}
