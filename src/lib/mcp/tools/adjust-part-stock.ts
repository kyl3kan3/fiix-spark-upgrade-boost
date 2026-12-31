import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, fail, getCaller, id, reply, text } from "../shared";

export default defineTool({
  name: "adjust_part_stock",
  title: "Adjust part stock",
  description: "Add to or subtract from a part's quantity on hand and record why. Each call changes stock again, so do not repeat a successful call.",
  inputSchema: {
    part_id: id("Part"),
    adjustment_type: z.enum(["receive", "adjustment"]).describe("receive adds delivered stock; adjustment corrects a count."),
    quantity_delta: z.number().describe("Change in quantity, not the new total. Negative only for adjustment."),
    notes: text.optional(),
  },
  annotations: ADD,
  handler: async ({ part_id, adjustment_type, quantity_delta, notes }, ctx) => {
    const { sb } = await getCaller(ctx);
    const { data, error } = await sb.rpc("adjust_part_stock", {
      _part_id: part_id,
      _adjustment_type: adjustment_type,
      _quantity_delta: quantity_delta,
      _notes: notes ?? null,
    });
    if (error) fail(error);
    return reply("Stock adjusted.", { row: data });
  },
});
