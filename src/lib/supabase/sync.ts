import type { VaultDocumentRecord } from "@/types/vault";
import { getSupabaseClient } from "@/lib/supabase/client";
import { updateVaultDocumentMetadata } from "@/lib/storage/indexedDb";

export interface SyncMetadataPayload {
  id: string;
  user_id: string;
  title: string;
  category: string;
  expiry_date: string | null;
  reminders: unknown;
  quick_pin_slot: string | null;
  document_sub_type: string | null;
  updated_at: string;
}

/**
 * Syncs ONLY lightweight metadata (title, category, expiry_date, reminders)
 * to Supabase Free Tier PostgreSQL. Actual PDF/image files NEVER leave IndexedDB.
 */
export async function syncDocumentMetadataToSupabase(
  docs: VaultDocumentRecord[]
): Promise<{ syncedCount: number; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { syncedCount: 0, error: "Supabase environment keys not configured." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { syncedCount: 0, error: "Sign in to sync metadata across devices." };
  }

  if (docs.length === 0) {
    return { syncedCount: 0 };
  }

  const rows: SyncMetadataPayload[] = docs.map((doc) => ({
    id: doc.id,
    user_id: user.id,
    title: doc.title,
    category: doc.category,
    expiry_date: doc.expiryDate,
    reminders: doc.reminders,
    quick_pin_slot: doc.quickPinSlot ?? null,
    document_sub_type: doc.documentSubType ?? null,
    updated_at: doc.updatedAt,
  }));

  const { error } = await supabase
    .from("vault_documents")
    .upsert(rows, { onConflict: "id" });

  if (error) {
    return { syncedCount: 0, error: error.message };
  }

  const syncedAt = new Date().toISOString();
  await Promise.all(
    docs.map((doc) => updateVaultDocumentMetadata(doc.id, { syncedAt }))
  );

  return { syncedCount: rows.length };
}

export async function deleteSyncedDocumentMetadata(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("vault_documents")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
}
