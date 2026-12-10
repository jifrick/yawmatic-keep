import { NextRequest, NextResponse } from "next/server";
import * as webpush from "web-push";

export async function POST(req: NextRequest) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:support@yawmatic.com";

  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "VAPID keys not configured" },
      { status: 503 }
    );
  }

  let body: {
    subscription?: webpush.PushSubscription;
    title?: string;
    message?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.subscription?.endpoint) {
    return NextResponse.json(
      { error: "Missing push subscription" },
      { status: 400 }
    );
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  try {
    await webpush.sendNotification(
      body.subscription,
      JSON.stringify({
        title: body.title || "YAWMATIC Keep Alert Active",
        body:
          body.message ||
          "Background push alerts are working! You'll be notified 7d, 3d, and 1d before any document expires.",
        url: "/",
        tag: "yawmatic-test-push",
      })
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to send push notification",
      },
      { status: 500 }
    );
  }
}
