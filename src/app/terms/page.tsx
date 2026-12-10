import Link from "next/link";
import { ArrowLeft, FileCheck2 } from "lucide-react";

export default function TermsPage() {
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
        <FileCheck2 className="h-6 w-6 text-indigo-500" />
        <h1 className="text-2xl font-extrabold tracking-tight">
          Terms of Service
        </h1>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Last updated: December 2026 • YAWMATIC Keep
      </p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            1. Acceptance of Terms
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            By accessing or installing YAWMATIC Keep, you agree to these Terms
            of Service. YAWMATIC Keep is provided free of charge for personal
            document organization and expiry reminders.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            2. User Verification Responsibility
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Automated OCR and AI date detection are assistive tools. Always
            verify auto-detected expiry dates, policy numbers, and due dates on
            the confirmation card against your official original documents.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            3. Local Device Backups
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            Because document files stay locally in your device&apos;s IndexedDB
            storage, clearing browser site data or uninstalling the app without
            keeping external copies will remove locally stored files.
          </p>
        </section>

        <section>
          <h2 className="font-bold text-slate-900 dark:text-white">
            4. Limitation of Liability
          </h2>
          <p className="mt-1 text-slate-600 dark:text-slate-300">
            YAWMATIC Keep is provided &ldquo;as is&rdquo; without warranties of
            any kind. YAWMATIC is not liable for missed renewals, regulatory
            penalties, or third-party external websites accessed through renewal
            links.
          </p>
        </section>
      </div>
    </main>
  );
}
