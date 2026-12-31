import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CHANGE, getCaller, id, name, requireNoCycle, requireVisible, text, updateOne } from "../shared";

export default defineTool({
  name: "update_location",
  title: "Update location",
  description: "Change a saved location. Only supplied fields change; null clears an optional field.",
  inputSchema: {
    id: id("Location"),
    name: name.optional(),
    description: text.nullable().optional(),
    parent_id: id("Containing location").nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  },
  annotations: CHANGE,
  handler: async ({ id: locationId, ...changes }, ctx) => {
    const { sb } = await getCaller(ctx);
    await requireVisible(sb, "locations", [changes.parent_id]);
    await requireNoCycle(sb, "locations", locationId, changes.parent_id);
    return updateOne(sb, "locations", locationId, changes);
  },
});
