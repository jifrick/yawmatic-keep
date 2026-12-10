import { getSupabaseClient } from "@/lib/supabase/client";
import {
  registerServiceWorker,
  requestNotificationPermission,
} from "@/lib/notifications/reminderEngine";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return null;
  }
  const reg = await navigator.serviceWorker.ready.catch(() => null);
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

/**
 * Requests browser notification permission, subscribes to VAPID Web Push
 * via the Service Worker, and saves the subscription to Supabase when signed in.
 */
export async function enableBackgroundWebPush(): Promise<{
  ok: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
  syncedToCloud: boolean;
  subscription?: PushSubscriptionJSON;
  error?: string;
}> {
  const permission = await requestNotificationPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      permission,
      subscribed: false,
      syncedToCloud: false,
      error: "Notification permission was denied.",
    };
  }

  const reg = await registerServiceWorker();
  if (!reg || !("pushManager" in reg)) {
    return {
      ok: true,
      permission,
      subscribed: false,
      syncedToCloud: false,
    };
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  if (!vapidPublicKey) {
    return {
      ok: true,
      permission,
      subscribed: false,
      syncedToCloud: false,
    };
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          vapidPublicKey
        ) as BufferSource,
      });
    }

    const jsonSub = sub.toJSON();
    const syncedToCloud = await syncPushSubscriptionToCloud(jsonSub);

    return {
      ok: true,
      permission,
      subscribed: true,
      syncedToCloud,
      subscription: jsonSub,
    };
  } catch (err) {
    return {
      ok: true,
      permission,
      subscribed: false,
      syncedToCloud: false,
      error: err instanceof Error ? err.message : "Push subscription failed",
    };
  }
}

export async function syncPushSubscriptionToCloud(
  subscription?: PushSubscriptionJSON
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return false;

  const sub =
    subscription ?? (await getExistingPushSubscription())?.toJSON();
  if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return false;
  }

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      keys: {
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
      },
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    }),
  });

  return res.ok;
}
