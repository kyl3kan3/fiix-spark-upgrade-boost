import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CHANGE, getCaller, id, name, text, updateOne } from "../shared";

export default defineTool({
  name: "update_part",
  title: "Update part",
  description: "Change a saved part's details. Use adjust_part_stock to change the quantity on hand.",
  inputSchema: {
    id: id("Part"),
    name: name.optional(),
    part_number: text.nullable().optional(),
    manufacturer: text.nullable().optional(),
    unit_of_measure: z.enum(["ea", "box", "ft", "m", "kg", "lb", "L", "gal"]).optional(),
    min_quantity: z.number().min(0).optional(),
    notes: text.nullable().optional(),
  },
  annotations: CHANGE,
  handler: async ({ id: partId, ...changes }, ctx) => updateOne((await getCaller(ctx)).sb, "parts", partId, changes),
});
