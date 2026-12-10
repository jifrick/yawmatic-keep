import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function PrivacyPolicyPage() {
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
        <ShieldCheck className="h-6 w-6 text-sky-500" />
        <h1 className="text-2xl font-extrabold tracking-tight">
          Privacy Policy
        </h1>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Last updated: December 2026 • YAWMATIC Keep
      </p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            1. Local-First Document Storage
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            YAWMATIC Keep is engineered with a strict local-first architecture.
            Your uploaded PDFs, photos, Vehicle RCs, Driving Licences,
            Insurance policies, Passports, and Bills are stored exclusively in
            your browser or device&apos;s local IndexedDB storage. We never
            upload or store your binary document files on our servers.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            2. On-Device OCR & AI Metadata Extraction
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Text extraction (via PDF.js and Tesseract.js) runs 100% locally on
            your device. When online, only extracted plain text snippets are
            sent transiently to our Gemini-powered parser endpoint (with server
            storage disabled) to detect the document title, category, and expiry
            date.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            3. Optional Google Sign-In & Metadata Sync
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            If you choose to sign in with Google via Supabase Auth, we store
            only your account identifier, lightweight document metadata (title,
            category, expiry date, reminder offsets), and Web Push subscription
            tokens solely to deliver background expiry alert notifications.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            4. Advertising & Affiliate Disclosures
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            To keep YAWMATIC Keep 100% free for everyone, the app may display
            Google AdSense / AdMob banners and contextual &ldquo;Renew
            Instantly&rdquo; affiliate links on expiring documents. Clicking an
            affiliate link opens an external provider governed by that
            provider&apos;s privacy policy.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            5. Contact & Data Deletion
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            You may delete any document or clear your browser storage at any
            time. Deleting a document while signed in also removes its synced
            metadata from Supabase immediately. Contact:{" "}
            <span className="font-semibold">support@yawmatic.com</span>.
          </p>
        </section>
      </div>
    </main>
  );
}
