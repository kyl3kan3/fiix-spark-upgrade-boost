import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";

export interface ReportAttachment {
  url: string;
  file_name: string | null;
  caption: string | null;
  description: string | null;
  sort_order: number;
  created_at: string;
}

/**
 * Lists the photo attachments for a report entity, ordered for display
 * (sort_order, then created_at). Throws on query failure.
 */
export async function listReportAttachments(reportEntityId: string): Promise<ReportAttachment[]> {
  const { data, error } = await supabase
    .from("attachments")
    .select("url,file_name,caption,description,sort_order,created_at")
    .eq("entity_type", "report")
    .eq("entity_id", reportEntityId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

const PHOTO_BUCKET = "asset-images";

/** Files behind a record's photos. Read this before deleting the record, which removes the photo rows. */
export async function listPhotoFiles(
  entityType: "asset" | "location" | "work_order",
  entityId: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("attachments")
    .select("storage_path")
    .eq("entity_type", entityType)
    .eq("entity_id", entityId);
  if (error) throw error;
  return (data ?? []).map((row) => row.storage_path);
}

/**
 * Erases photo files after their record was deleted. Never throws: the record is already gone,
 * and the storage rules hide leftover files from the team.
 */
export async function removePhotoFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove(paths);
  if (error) logger.warn("Could not erase photos of a deleted record", error);
}
