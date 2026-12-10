# YAWMATIC Keep

Offline-first, zero-cost AI Document & Bill Vault with automatic expiry alerts and **Checkpoint Quick Access**.

- **₹0 / $0 Infrastructure:** Files (PDFs & images) are stored 100% locally in **IndexedDB** (`idb`).
- **Client-Side Extraction:** Uses **PDF.js** + **Tesseract.js** in the browser/WebView — files never upload to a server.
- **Lightweight AI + Offline Fallback:** Sends only extracted text to `/api/parse-document` powered by Google Gemini (`gemini-4-hydrogen` free tier via `GEMINI_API_KEY`), with an instant **offline regex & keyword extractor** fallback.
- **Optional Supabase Metadata Sync:** Syncs only lightweight metadata (titles, categories, expiry dates, reminder schedules) to Supabase Free Tier PostgreSQL with Row-Level Security.
- **Capacitor Ready:** Supports both Next.js Web/PWA and native Android/iOS builds via Capacitor.

## 1. Quick Start & `.env.local` Setup

```bash
cd yawmatic-vault
cp .env.example .env.local
npm install
npm run dev
```

Open `.env.local` and paste your free-tier keys:

1. **Google Gemini Free Tier Key** (get one free at [Google AI Studio](https://aistudio.google.com/apikey)):
   ```env
   GEMINI_API_KEY=your_free_gemini_api_key_here
   GEMINI_MODEL=gemini-4-hydrogen
   ```
   *(If left blank, YAWMATIC Keep still works 100% offline using its built-in smart regex extractor.)*

2. **Optional Supabase Free Tier** (create a free project at [Supabase](https://supabase.com/dashboard)):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   Then paste and run [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase SQL Editor.

3. **Zero-Cost Monetization & Affiliate Links (Optional):**
   ```env
   NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-xxxxxxxxxxxxxxxx
   NEXT_PUBLIC_ADSENSE_SLOT_ID=1234567890
   NEXT_PUBLIC_AFFILIATE_VEHICLE_INSURANCE_URL=https://www.acko.com/
   NEXT_PUBLIC_AFFILIATE_WARRANTY_URL=https://www.onsitego.com/
   NEXT_PUBLIC_AFFILIATE_BILLS_URL=https://paytm.com/
   ```

## 2. Capacitor Android / iOS Build

```bash
# Option A: Pure offline static bundle (uses offline regex or NEXT_PUBLIC_API_BASE_URL)
npm run build:capacitor
npx cap add android
npx cap sync android
npx cap open android
```
