import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { YawmaticBrandMark } from "@/components/YawmaticBrandMark";

export default function PrivacyPolicyPage() {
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
          <ShieldCheck className="h-6 w-6 text-[#FF5A1F]" />
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            Privacy Policy
          </h1>
        </div>
        <p className="mt-1 text-xs text-[#6B6864] dark:text-[#BFC2C7]">
          Last updated: December 2026 • YAWMATIC Keep
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed">
          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              1. Local-First Document Storage
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              YAWMATIC Keep is engineered with a strict local-first architecture.
              Your uploaded PDFs, photos, Vehicle RCs, Driving Licences,
              Insurance policies, Passports, and Bills are stored exclusively in
              your browser or device&apos;s local IndexedDB storage. We never
              upload or store your binary document files on our servers.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              2. On-Device OCR &amp; AI Metadata Extraction
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              Text extraction (via PDF.js and Tesseract.js) runs 100% locally on
              your device. When online, only extracted plain text snippets are
              sent transiently to our Gemini-powered parser endpoint (with server
              storage disabled) to detect the document title, category, and expiry
              date.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              3. Optional Google Sign-In &amp; Metadata Sync
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              If you choose to sign in with Google via Supabase Auth, we store
              only your account identifier, lightweight document metadata (title,
              category, expiry date, reminder offsets), and Web Push subscription
              tokens solely to deliver background expiry alert notifications.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              4. Advertising &amp; Affiliate Disclosures
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              To keep YAWMATIC Keep 100% free for everyone, the app may display
              Google AdSense / AdMob banners and contextual &ldquo;Renew
              Instantly&rdquo; affiliate links on expiring documents. Clicking an
              affiliate link opens an external provider governed by that
              provider&apos;s privacy policy.
            </p>
          </section>

          <section className="rounded-xl border border-[#E6E3DD] bg-white p-5 dark:border-white/10 dark:bg-[#161618]">
            <h2 className="font-display font-bold">
              5. Contact &amp; Data Deletion
            </h2>
            <p className="mt-1.5 text-[#6B6864] dark:text-[#BFC2C7]">
              You may delete any document or clear your browser storage at any
              time. Deleting a document while signed in also removes its synced
              metadata from Supabase immediately. Contact:{" "}
              <span className="font-bold text-[#FF5A1F]">
                support@yawmatic.com
              </span>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
