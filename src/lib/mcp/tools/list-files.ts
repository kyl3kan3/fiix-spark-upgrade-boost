import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { fail, getCaller, id, paging, READ, reply } from "../shared";

const SOURCES = {
  photos: { table: "attachments", bucket: "asset-images", columns: "id, entity_type, entity_id, file_name, caption, created_at, storage_path" },
  documents: { table: "onboarding_documents", bucket: "onboarding-docs", columns: "id, file_name, doc_kind, notes, created_at, storage_path" },
  floor_plans: { table: "floor_plans", bucket: "floor-plans", columns: "id, name, created_at, storage_path" },
} as const;

export default defineTool({
  name: "list_files",
  title: "List photos and documents",
  description: "List saved photos, documents or floor plans, each with a private link that works for five minutes.",
  inputSchema: {
    kind: z.enum(["photos", "documents", "floor_plans"]),
    record_id: id("Asset, location or work order").optional().describe("Only photos of this asset, location or work order."),
    ...paging,
  },
  annotations: READ,
  handler: async ({ kind, record_id, limit = 50, offset = 0 }, ctx) => {
    const { sb } = await getCaller(ctx);
    if (record_id && kind !== "photos") throw new ToolError("Only photos are linked to a record.");
    const { table, bucket, columns } = SOURCES[kind];
    let query: any = sb.from(table).select(columns);
    if (record_id) query = query.eq("entity_id", record_id);
    const { data, error } = await query.order("created_at", { ascending: false }).order("id").range(offset, offset + limit - 1);
    if (error) fail(error);
    // Object() keeps rows loosely typed after the bundler strips annotations, which check:edge relies on.
    const files = Array.from(data ?? [], (row) => Object(row));
    const links = new Map<string, string>();
    if (files.length) {
      const signed = await sb.storage.from(bucket).createSignedUrls(files.map((row) => row.storage_path), 300);
      if (signed.error) fail(signed.error);
      for (const item of signed.data ?? []) if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
    }
    const rows = files.map(({ storage_path, ...row }) => ({ ...row, link: links.get(storage_path) ?? null }));
    return reply(`${rows.length} file(s).`, { rows, next_offset: rows.length === limit ? offset + rows.length : null });
  },
});
