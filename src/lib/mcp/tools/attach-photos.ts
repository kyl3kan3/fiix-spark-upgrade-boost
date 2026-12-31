import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { download, fileInput, imageType, store, withExtension } from "../files";
import { ADD, fail, getCaller, id, reply, requireVisible, text } from "../shared";

const BUCKET = "asset-images";
const MAX_BYTES = 10 * 1024 * 1024;
const TABLES = { asset: "assets", location: "locations", work_order: "work_orders" } as const;

export default defineTool({
  name: "attach_photos",
  title: "Attach photos",
  description:
    "Save photos the user attached to the chat onto an asset, location or work order. JPG, PNG, WebP or GIF, up to 10 MB each. Look up the record's id first, and ask which record a photo belongs to when it is unclear.",
  inputSchema: {
    record_type: z.enum(["asset", "location", "work_order"]),
    record_id: id("Asset, location or work order"),
    photos: z.array(fileInput).min(1).max(10).describe("The attached image files."),
    caption: text.optional().describe("Caption saved with every photo in this call."),
    set_as_main_photo: z.boolean().optional().describe("Also make the first photo the asset's or location's main photo, replacing the current one. Only when the user asks."),
  },
  annotations: ADD,
  handler: async ({ record_type, record_id, photos, caption, set_as_main_photo }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, userId, companyId } = caller;
    if (set_as_main_photo && record_type === "work_order") throw new ToolError("Work orders have no main photo. Nothing was saved.");
    await requireVisible(sb, TABLES[record_type], [record_id]);
    const { data: current, error } = await sb
      .from("attachments")
      .select("id, file_name, size_bytes, url")
      .eq("entity_type", record_type)
      .eq("entity_id", record_id);
    if (error) fail(error);
    const known = [...((current ?? []) as any[])];
    const saved: { id: string; file_name: string }[] = [];
    const skipped: { id: string; file_name: string }[] = [];
    const failed: { file_name: string; reason: string }[] = [];
    let mainUrl: string | null = null;

    for (const [index, photo] of photos.entries()) {
      try {
        const bytes = await download(photo.download_url, MAX_BYTES, ctx.signal);
        const type = imageType(bytes);
        if (!type) throw new ToolError("Not a JPG, PNG, WebP or GIF image. Convert it and try again.");
        const file_name = withExtension(photo.file_name, `photo-${index + 1}`, type.ext);
        const repeat = known.find((row) => row.file_name === file_name && row.size_bytes === bytes.byteLength);
        if (repeat) {
          skipped.push({ id: repeat.id, file_name });
          if (index === 0) mainUrl = repeat.url;
          continue;
        }
        const path = `${companyId}/${record_type}/${record_id}/${crypto.randomUUID()}.${type.ext}`;
        const url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        const row = await store<any>(caller, BUCKET, path, bytes, type.mime, () =>
          sb.from("attachments").insert({
            company_id: companyId, entity_type: record_type, entity_id: record_id, url, storage_path: path, file_name,
            content_type: type.mime, size_bytes: bytes.byteLength, uploaded_by: userId, caption: caption || null,
            sort_order: (Date.now() % 1000000) + index,
          }).select("id").single(),
        );
        // The app also treats this history entry as best effort.
        await sb.rpc("log_attachment_event", {
          _entity_type: record_type, _entity_id: record_id, _action: "uploaded", _attachment_id: row.id,
          _details: { file_name, size_bytes: bytes.byteLength, source: "mcp" },
        });
        known.push({ id: row.id, file_name, size_bytes: bytes.byteLength, url });
        saved.push({ id: row.id, file_name });
        if (index === 0) mainUrl = url;
      } catch (problem) {
        if (!(problem instanceof ToolError)) throw problem;
        failed.push({ file_name: photo.file_name ?? `photo-${index + 1}`, reason: problem.message });
      }
    }
    if (!saved.length && !skipped.length) throw new ToolError(`No photos were saved. ${failed.map((f) => `${f.file_name}: ${f.reason}`).join(" ")}`);

    let main_photo_set = false;
    if (set_as_main_photo && mainUrl) {
      const { data } = await sb.from(TABLES[record_type]).update({ image_url: mainUrl }).eq("id", record_id).select("id");
      main_photo_set = Boolean(data?.length);
    }
    return reply(`Saved ${saved.length} photo(s); skipped ${skipped.length} already saved; ${failed.length} failed.`, {
      saved, skipped, failed, ...(set_as_main_photo ? { main_photo_set } : {}),
    });
  },
});
