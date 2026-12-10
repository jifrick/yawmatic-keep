"use client";

import { useEffect } from "react";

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
 * Zero-cost monetization banner slot styled to match the YAWMATIC design system.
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
    : `fixed bottom-0 inset-x-0 z-30 border-t border-[#E6E3DD] bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#0F0F10]/95 pb-safe ${className}`;

  return (
    <aside aria-label="Sponsored banner slot" className={wrapperClass}>
      <div className="mx-auto flex max-w-4xl items-center justify-center min-h-[54px]">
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
          <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-[#D3D0CB] bg-white/70 px-3.5 py-2.5 text-[11px] text-[#6B6864] dark:border-white/10 dark:bg-[#161618] dark:text-[#BFC2C7]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex shrink-0 items-center rounded-md bg-[#FF5A1F]/15 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FF5A1F]">
                Ad
              </span>
              <span className="truncate">
                AdSense / AdMob Banner Slot (320×50) — Zero-Cost Ready
              </span>
            </div>
            <span className="font-display shrink-0 text-[11px] font-extrabold tracking-tight text-[#171718] dark:text-[#F2F2F2]">
              yawmatic<span className="text-[#FF5A1F]">.</span>
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
