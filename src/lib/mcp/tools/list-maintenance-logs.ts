import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_maintenance_logs",
  title: "List maintenance logs",
  description: "List daily maintenance logs, newest first. Technicians see their own logs; administrators and managers see the company's logs.",
  inputSchema: {
    asset_id: id("Asset").optional(),
    date_from: z.string().date().optional(),
    date_to: z.string().date().optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ asset_id, date_from, date_to, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("daily_logs").select("*").order("date", { ascending: false });
    // Tasks are stored as a JSON list, so match any task that names this asset.
    if (asset_id) query = query.contains("tasks", JSON.stringify([{ assetId: asset_id }]));
    if (date_from) query = query.gte("date", date_from);
    if (date_to) query = query.lte("date", date_to);
    return listPage(query, page);
  },
});
