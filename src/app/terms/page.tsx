import Link from "next/link";
import { ArrowLeft, FileCheck2 } from "lucide-react";
import { YawmaticBrandMark } from "@/components/YawmaticBrandMark";

export default function TermsPage() {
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
        <div className="flex items-center gap-2.5">
          <FileCheck2 className="h-6 w-6 text-[#FF5A1F]" />
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Terms of Service
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#6B6864] dark:text-[#BFC2C7]">
          Last updated: December 2026 • YAWMATIC Keep
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed">
          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">1. Acceptance of Terms</h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              By accessing or installing YAWMATIC Keep, you agree to these Terms
              of Service. YAWMATIC Keep is provided free of charge for personal
              document organization and expiry reminders.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              2. User Verification Responsibility
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              Automated OCR and AI date detection are assistive tools. Always
              verify auto-detected expiry dates, policy numbers, and due dates on
              the confirmation card against your official original documents.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">3. Local Device Backups</h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              Because document files stay locally in your device&apos;s IndexedDB
              storage, clearing browser site data or uninstalling the app without
              keeping external copies will remove locally stored files.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              4. Limitation of Liability
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              YAWMATIC Keep is provided &ldquo;as is&rdquo; without warranties of
              any kind. YAWMATIC is not liable for missed renewals, regulatory
              penalties, or third-party external websites accessed through renewal
              links.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
