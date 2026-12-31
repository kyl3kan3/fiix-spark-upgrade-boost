import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, createMissing, getCaller, name, text } from "../shared";

export default defineTool({
  name: "create_parts",
  title: "Add parts",
  description: "Add up to 50 spare parts with starting stock. Parts already saved with the same name are skipped.",
  inputSchema: {
    parts: z.array(z.object({
      name,
      part_number: text.optional(),
      manufacturer: text.optional(),
      unit_of_measure: z.enum(["ea", "box", "ft", "m", "kg", "lb", "L", "gal"]).optional().describe("Defaults to ea."),
      quantity_on_hand: z.number().min(0).optional(),
      min_quantity: z.number().min(0).optional().describe("Reorder level."),
      notes: text.optional(),
    }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ parts }, ctx) => createMissing(await getCaller(ctx), "parts", parts, ["name"]),
});
