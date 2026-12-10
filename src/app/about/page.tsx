import Link from "next/link";
import { ArrowLeft, Shield, Sparkles } from "lucide-react";
import { YawmaticBrandMark } from "@/components/YawmaticBrandMark";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F8F7F5] text-[#171718] dark:bg-[#0F0F10] dark:text-[#F2F2F2]">
      <header className="border-b border-white/10 bg-[#0F0F10] text-[#F2F2F2]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/">
            <YawmaticBrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold text-[#F2F2F2] hover:border-[#FF5A1F]/50"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF5A1F]" />
            Back to Keep
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FF5A1F]">
          <span className="yawmatic-spark" aria-hidden="true" />
          <span>A YAWMATIC PRODUCT</span>
        </div>
        <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          About YAWMATIC <span className="text-[#FF5A1F]">Keep.</span>
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-[#6B6864] dark:text-[#BFC2C7]">
          <strong>YAWMATIC Keep</strong> is a free, offline-first AI Document
          &amp; Expiry Keeper built for everyday drivers, families, and travelers.
          Keep your Vehicle RC, Driving Licence, Motor Insurance, PUC, Passport,
          Warranty cards, and Utility Bills ready in 1 tap — even with zero
          mobile signal.
        </p>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
          <div className="yawmatic-card-glow rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <div className="font-display flex items-center gap-2 font-extrabold text-[#FF5A1F]">
              <Sparkles className="h-4 w-4" />
              On-Device Privacy
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6B6864] dark:text-[#BFC2C7]">
              PDF.js and Tesseract.js extract text right inside your browser or
              mobile app. Files stay in IndexedDB on your device.
            </p>
          </div>

          <div className="yawmatic-card-glow rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <div className="font-display flex items-center gap-2 font-extrabold text-[#FF5A1F]">
              <Shield className="h-4 w-4" />
              English &amp; മലയാളം
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6B6864] dark:text-[#BFC2C7]">
              Bilingual interface with 7-day, 3-day, and 1-day automatic expiry
              alerts so you never miss a renewal.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
