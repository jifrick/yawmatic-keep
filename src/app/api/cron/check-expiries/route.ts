import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { daysUntilExpiry, formatCountdownLabel } from "@/lib/utils/dates";

interface CronDocRow {
  id: string;
  user_id: string;
  title: string;
  category: string;
  expiry_date: string | null;
  reminders: Array<{ offsetDays: number; enabled: boolean }>;
  reminders_sent: number[];
}

interface PushSubRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const vapidSubject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:support@yawmatic.com";

  if (!supabaseUrl || !serviceRoleKey || !vapidPublic || !vapidPrivate) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Missing SUPABASE_SERVICE_ROLE_KEY or VAPID keys in environment.",
      },
      { status: 503 }
    );
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const horizonDate = new Date(now);
  horizonDate.setDate(horizonDate.getDate() + 8);
  const horizonIso = horizonDate.toISOString().slice(0, 10);

  const { data: docs, error: docsError } = await supabase
    .from("vault_documents")
    .select(
      "id, user_id, title, category, expiry_date, reminders, reminders_sent"
    )
    .not("expiry_date", "is", null)
    .gte("expiry_date", todayIso)
    .lte("expiry_date", horizonIso);

  if (docsError) {
    return NextResponse.json({ error: docsError.message }, { status: 500 });
  }

  const docRows = (docs || []) as CronDocRow[];
  if (docRows.length === 0) {
    return NextResponse.json({ ok: true, checked: 0, sent: 0 });
  }

  const userIds = Array.from(new Set(docRows.map((d) => d.user_id)));
  const { data: subs, error: subsError } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", userIds);

  if (subsError) {
    return NextResponse.json({ error: subsError.message }, { status: 500 });
  }

  const subsByUser = new Map<string, PushSubRow[]>();
  for (const sub of (subs || []) as PushSubRow[]) {
    const arr = subsByUser.get(sub.user_id) || [];
    arr.push(sub);
    subsByUser.set(sub.user_id, arr);
  }

  let sentCount = 0;
  const expiredSubIds: string[] = [];

  for (const doc of docRows) {
    if (!doc.expiry_date) continue;
    const daysLeft = daysUntilExpiry(doc.expiry_date, now);
    if (daysLeft === null || daysLeft < 0) continue;

    const alreadySent = new Set(
      Array.isArray(doc.reminders_sent) ? doc.reminders_sent : []
    );
    const enabledOffsets = Array.isArray(doc.reminders)
      ? doc.reminders.filter((r) => r.enabled).map((r) => r.offsetDays)
      : [7, 3, 1];

    // Find the matching threshold (7, 3, 1, or 0 for today)
    const dueThresholds = [...enabledOffsets, 0].filter(
      (offset) => daysLeft <= offset && !alreadySent.has(offset)
    );
    if (dueThresholds.length === 0) continue;

    const tightestOffset = Math.min(...dueThresholds);
    const userSubs = subsByUser.get(doc.user_id) || [];
    if (userSubs.length === 0) continue;

    const payload = JSON.stringify({
      title: `YAWMATIC Keep: ${doc.title}`,
      body: `${formatCountdownLabel(doc.expiry_date, now)} (${doc.category}). Tap to view or renew.`,
      url: "/",
      tag: `yawmatic-cron-${doc.id}-${tightestOffset}`,
    });

    let deliveredForDoc = false;
    for (const sub of userSubs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sentCount++;
        deliveredForDoc = true;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredSubIds.push(sub.id);
        }
      }
    }

    if (deliveredForDoc) {
      const updatedSent = Array.from(
        new Set([...alreadySent, ...dueThresholds])
      );
      await supabase
        .from("vault_documents")
        .update({ reminders_sent: updatedSent })
        .eq("id", doc.id);
    }
  }

  if (expiredSubIds.length > 0) {
    await supabase
      .from("push_subscriptions")
      .delete()
      .in("id", expiredSubIds);
  }

  return NextResponse.json({
    ok: true,
    checked: docRows.length,
    sent: sentCount,
    prunedSubscriptions: expiredSubIds.length,
  });
}
