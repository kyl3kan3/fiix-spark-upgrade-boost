import { defineTool } from "@lovable.dev/mcp-js";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_asset_failures",
  title: "List asset failures",
  description: "List recorded equipment breakdowns, newest first.",
  inputSchema: {
    asset_id: id("Asset").optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ asset_id, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("asset_failure_events").select("*").order("failed_at", { ascending: false });
    if (asset_id) query = query.eq("asset_id", asset_id);
    return listPage(query, page);
  },
});
