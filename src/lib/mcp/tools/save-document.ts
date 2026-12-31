import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { buildStoragePath, inferDocKind } from "../../documentDump";
import { documentType, download, fileInput, store, withExtension } from "../files";
import { ADD, fail, getCaller, reply, text } from "../shared";

export default defineTool({
  name: "save_document",
  title: "Save a document",
  description:
    "Save a file the user attached to the chat, such as a manual, warranty, invoice or asset list, to the company's Onboarding Documents page. PDF, Word, Excel, CSV, text, JPG, PNG or WebP, up to 25 MB. This stores the file only; to add the records inside it, also use the matching create tools. Use attach_photos for photos of equipment.",
  inputSchema: {
    file: fileInput.describe("The attached file."),
    kind: z.enum(["asset_list", "manual", "warranty", "floor_plan", "invoice", "other"]).optional(),
    notes: text.optional().describe("What the document covers, such as the asset it belongs to."),
  },
  annotations: ADD,
  handler: async ({ file, kind, notes }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, companyId } = caller;
    const bytes = await download(file.download_url, 25 * 1024 * 1024, ctx.signal);
    const type = documentType(bytes, file.file_name, file.mime_type);
    if (!type) throw new ToolError("This file type is not supported. Use PDF, Word, Excel, CSV, text, JPG, PNG or WebP. Nothing was saved.");
    const file_name = withExtension(file.file_name, "document", type.ext);
    const { data: repeat, error } = await sb
      .from("onboarding_documents").select("id, file_name").eq("file_name", file_name).eq("size_bytes", bytes.byteLength).limit(1);
    if (error) fail(error);
    if (repeat?.length) return reply("This document is already saved.", { row: repeat[0], already_saved: true });
    const path = buildStoragePath(companyId, file_name, crypto.randomUUID());
    const row = await store<any>(caller, "onboarding-docs", path, bytes, type.mime, () =>
      sb.from("onboarding_documents").insert({
        company_id: companyId, file_name, storage_path: path, mime_type: type.mime, size_bytes: bytes.byteLength,
        doc_kind: kind ?? inferDocKind(file_name), notes: notes || null,
      }).select("id, file_name, doc_kind").single(),
    );
    return reply("Document saved.", { row });
  },
});
