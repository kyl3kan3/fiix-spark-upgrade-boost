import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_work_orders",
  title: "List work orders",
  description: "List work orders for the signed-in user's company, newest first. Use asset_id for one asset's job history.",
  inputSchema: {
    status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
    asset_id: id("Asset").optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ status, asset_id, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("work_orders").select("*").order("created_at", { ascending: false });
    if (status) query = query.eq("status", status);
    if (asset_id) query = query.eq("asset_id", asset_id);
    return listPage(query, page);
  },
});
