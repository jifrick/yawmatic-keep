interface YawmaticBrandMarkProps {
  compact?: boolean;
}

/**
 * Official YAWMATIC orbital mark + `keep.` Syne wordmark,
 * matching yawmatic.online and sibling Yawmatic web tools.
 */
export function YawmaticBrandMark({ compact = false }: YawmaticBrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap">
      <svg
        className={compact ? "h-8 w-8 shrink-0" : "h-9 w-9 shrink-0"}
        viewBox="0 0 32 32"
        aria-hidden="true"
      >
        <circle
          cx="16"
          cy="16"
          r="12"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1"
          strokeDasharray="4 3"
        />
        <circle cx="24.48" cy="7.52" r="1.9" fill="#FF5A1F" />
        <image href="/logo_y_only.png" x="10" y="8.75" width="12" height="14.5" />
      </svg>
      <span className="font-display text-[1.35rem] font-extrabold leading-none tracking-[-0.06em] text-[#F2F2F2]">
        keep<span className="text-[#FF5A1F]">.</span>
      </span>
    </span>
  );
}
