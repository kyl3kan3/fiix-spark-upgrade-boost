import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, createMissing, getCaller, id, name, requireVisible, text } from "../shared";

export default defineTool({
  name: "create_locations",
  title: "Add locations",
  description: "Add up to 50 buildings, floors, rooms or sites. Create parents first, then use their returned ids as parent_id. Locations already saved under the same parent are skipped.",
  inputSchema: {
    locations: z.array(z.object({
      name,
      description: text.optional(),
      parent_id: id("Containing location").optional(),
      latitude: z.number().min(-90).max(90).optional(),
      longitude: z.number().min(-180).max(180).optional(),
    }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ locations }, ctx) => {
    const caller = await getCaller(ctx);
    await requireVisible(caller.sb, "locations", locations.map((row) => row.parent_id));
    return createMissing(caller, "locations", locations, ["name", "parent_id"]);
  },
});
