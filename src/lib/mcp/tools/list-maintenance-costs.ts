import { defineTool } from "@lovable.dev/mcp-js";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_maintenance_costs",
  title: "List maintenance costs",
  description: "List recorded maintenance costs, newest first.",
  inputSchema: {
    asset_id: id("Asset").optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ asset_id, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("maintenance_costs").select("*").order("incurred_at", { ascending: false });
    if (asset_id) query = query.eq("asset_id", asset_id);
    return listPage(query, page);
  },
});
