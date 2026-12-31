import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { buildStoragePath } from "../../documentDump";
import { download, fileInput, imageType, store, withExtension } from "../files";
import { ADD, getCaller, name, reply } from "../shared";

export default defineTool({
  name: "save_floor_plan",
  title: "Save a floor plan",
  description:
    "Save a floor plan image the user attached to the chat, so assets can be pinned on it in MaintenEase. JPG, PNG, WebP or GIF, up to 15 MB. Save a PDF floor plan with save_document instead.",
  inputSchema: { file: fileInput.describe("The attached floor plan image."), name: name.describe("Floor plan name, such as Main building, 2nd floor.") },
  annotations: ADD,
  handler: async ({ file, name: planName }, ctx) => {
    const caller = await getCaller(ctx);
    const { sb, companyId } = caller;
    const bytes = await download(file.download_url, 15 * 1024 * 1024, ctx.signal);
    const type = imageType(bytes);
    if (!type) throw new ToolError("A floor plan must be a JPG, PNG, WebP or GIF image. Save other files with save_document. Nothing was saved.");
    const path = buildStoragePath(companyId, withExtension(file.file_name, "floor-plan", type.ext), crypto.randomUUID());
    const row = await store<any>(caller, "floor-plans", path, bytes, type.mime, () =>
      sb.from("floor_plans").insert({ company_id: companyId, name: planName, storage_path: path }).select("id, name").single(),
    );
    return reply("Floor plan saved.", { row });
  },
});
