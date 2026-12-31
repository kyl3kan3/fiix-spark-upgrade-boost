import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CHANGE, getCaller, id, name, requireNoCycle, requireVisible, text, updateOne } from "../shared";

export default defineTool({
  name: "update_asset",
  title: "Update asset",
  description: "Change a saved asset, including moving it to another location. Only supplied fields change; null clears an optional field.",
  inputSchema: {
    id: id("Asset"),
    name: name.optional(),
    description: text.nullable().optional(),
    model: text.nullable().optional(),
    serial_number: text.nullable().optional(),
    purchase_date: z.string().date().nullable().optional(),
    status: z.enum(["active", "inactive", "maintenance", "retired"]).optional(),
    location_id: id("Location").nullable().optional(),
    parent_id: id("Parent asset").nullable().optional(),
  },
  annotations: CHANGE,
  handler: async ({ id: assetId, ...changes }, ctx) => {
    const { sb } = await getCaller(ctx);
    await requireVisible(sb, "locations", [changes.location_id]);
    await requireVisible(sb, "assets", [changes.parent_id]);
    await requireNoCycle(sb, "assets", assetId, changes.parent_id);
    return updateOne(sb, "assets", assetId, changes);
  },
});
