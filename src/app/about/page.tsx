import Link from "next/link";
import { ArrowLeft, Shield, Sparkles } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8 text-slate-800 dark:text-slate-200">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200/70 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to YAWMATIC Keep
      </Link>

      <div className="mt-6 flex items-center gap-2.5">
        <Shield className="h-6 w-6 text-sky-500" />
        <h1 className="text-2xl font-extrabold tracking-tight">
          About YAWMATIC Keep
        </h1>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <strong>YAWMATIC Keep</strong> is a free, offline-first AI Document &
        Bill Vault built for everyday drivers, families, and travelers. Keep your
        Vehicle RC, Driving Licence, Motor Insurance, PUC, Passport, Warranty
        cards, and Utility Bills ready in 1 tap — even with zero mobile signal.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 font-bold text-sky-600 dark:text-sky-400">
            <Sparkles className="h-4 w-4" />
            On-Device Privacy
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            PDF.js and Tesseract.js extract text right inside your browser or
            mobile app. Files stay in IndexedDB on your device.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-400">
            <Shield className="h-4 w-4" />
            English & മലയാളം
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Bilingual interface with 7-day, 3-day, and 1-day automatic expiry
            alerts so you never miss a renewal.
          </p>
        </div>
      </div>
    </main>
  );
}
