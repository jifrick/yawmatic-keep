import type { VaultDocumentRecord } from "@/types/vault";
import {
  daysUntilExpiry,
  formatCountdownLabel,
  getTodayIsoDate,
} from "@/lib/utils/dates";
import { updateVaultDocumentMetadata } from "@/lib/storage/indexedDb";

export interface DueReminderAlert {
  documentId: string;
  title: string;
  category: string;
  expiryDate: string;
  offsetDays: 7 | 3 | 1;
  countdownLabel: string;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  if (Notification.permission === "granted") {
    return "granted";
  }
  return Notification.requestPermission();
}

/**
 * Finds documents whose 7/3/1-day reminder trigger date has arrived today or earlier
 * and haven't been notified yet, or are urgent/expired.
 */
export function findPendingReminders(
  docs: VaultDocumentRecord[],
  now: Date = new Date()
): DueReminderAlert[] {
  const todayIso = getTodayIsoDate(now);
  const due: DueReminderAlert[] = [];

  for (const doc of docs) {
    if (!doc.expiryDate || !doc.reminders?.length) continue;
    const days = daysUntilExpiry(doc.expiryDate, now);
    if (days === null || days < -30) continue;

    // Pick the tightest enabled un-notified reminder whose triggerDate <= today
    const eligible = doc.reminders
      .filter((r) => r.enabled && !r.notified && r.triggerDate <= todayIso)
      .sort((a, b) => a.offsetDays - b.offsetDays);

    if (eligible.length > 0) {
      due.push({
        documentId: doc.id,
        title: doc.title,
        category: doc.category,
        expiryDate: doc.expiryDate,
        offsetDays: eligible[0].offsetDays,
        countdownLabel: formatCountdownLabel(doc.expiryDate, now),
      });
    }
  }

  return due;
}

/**
 * Fires local browser / PWA notifications for pending reminders and marks them notified
 * in IndexedDB so the user isn't spammed repeatedly on the same day.
 */
export async function dispatchDueNotifications(
  docs: VaultDocumentRecord[]
): Promise<DueReminderAlert[]> {
  const dueAlerts = findPendingReminders(docs);
  if (dueAlerts.length === 0) return [];

  const canNotify =
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted";

  const swReg = canNotify ? await registerServiceWorker() : null;

  for (const alert of dueAlerts) {
    const doc = docs.find((d) => d.id === alert.documentId);
    if (!doc) continue;

    if (canNotify) {
      const title = `YAWMATIC Keep: ${alert.title}`;
      const body = `${alert.countdownLabel} (${alert.category}). Tap to view or renew.`;
      try {
        if (swReg && "showNotification" in swReg) {
          await swReg.showNotification(title, {
            body,
            tag: `yawmatic-reminder-${doc.id}-${alert.offsetDays}`,
            icon: "/icons/icon-192.svg",
          });
        } else {
          new Notification(title, {
            body,
            tag: `yawmatic-reminder-${doc.id}-${alert.offsetDays}`,
          });
        }
      } catch {
        // Ignore notification display errors in restricted WebViews
      }
    }

    const updatedRules = doc.reminders.map((rule) =>
      rule.offsetDays === alert.offsetDays || rule.triggerDate <= getTodayIsoDate()
        ? { ...rule, notified: true }
        : rule
    );
    await updateVaultDocumentMetadata(doc.id, { reminders: updatedRules });
  }

  return dueAlerts;
}
