import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, fail, getCaller, id, reply, text } from "../shared";

export default defineTool({
  name: "record_meter_reading",
  title: "Record meter reading",
  description: "Record a new current reading on an asset meter, dated now. It cannot be lower than the last reading.",
  inputSchema: { meter_id: id("Meter"), reading_value: z.number().min(0), notes: text.optional() },
  annotations: ADD,
  handler: async ({ meter_id, reading_value, notes }, ctx) => {
    const { sb } = await getCaller(ctx);
    const { data, error } = await sb.rpc("record_asset_meter_reading", {
      _meter_id: meter_id,
      _reading_value: reading_value,
      _notes: notes ?? null,
    });
    if (error) fail(error);
    return reply("Reading recorded.", { row: data });
  },
});
