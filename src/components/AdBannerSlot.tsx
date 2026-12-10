"use client";

import { useEffect } from "react";
import { Sparkles } from "lucide-react";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface AdBannerSlotProps {
  className?: string;
  inline?: boolean;
}

/**
 * Zero-cost monetization banner slot.
 * Renders live Google AdSense when NEXT_PUBLIC_ADSENSE_CLIENT_ID &
 * NEXT_PUBLIC_ADSENSE_SLOT_ID are set, or a clean non-intrusive
 * placeholder ready for AdSense / Capacitor AdMob.
 */
export function AdBannerSlot({
  className = "",
  inline = false,
}: AdBannerSlotProps) {
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  const slotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_ID?.trim();
  const isConfigured = Boolean(clientId && slotId);

  useEffect(() => {
    if (!isConfigured || typeof window === "undefined") return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors when blocked or offline
    }
  }, [isConfigured]);

  const wrapperClass = inline
    ? `w-full ${className}`
    : `fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0D1322]/95 pb-safe ${className}`;

  return (
    <aside aria-label="Sponsored banner slot" className={wrapperClass}>
      <div className="mx-auto flex max-w-3xl items-center justify-center px-3 py-1.5 min-h-[54px]">
        {isConfigured ? (
          <ins
            className="adsbygoogle block w-full text-center"
            style={{ display: "block", minHeight: "50px" }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        ) : (
          <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300/90 bg-slate-100/70 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-700/80 dark:bg-slate-900/60 dark:text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex shrink-0 items-center rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Ad
              </span>
              <span className="truncate">
                AdSense / AdMob Banner Slot (320×50) — Zero-Cost Ready
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-sky-600 dark:text-sky-400">
              <Sparkles className="h-3 w-3" />
              YAWMATIC
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
