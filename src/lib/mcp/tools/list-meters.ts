import { defineTool } from "@lovable.dev/mcp-js";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_meters",
  title: "List meters",
  description: "List asset meters and their current readings.",
  inputSchema: {
    asset_id: id("Asset").optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ asset_id, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("asset_meters").select("*").order("name");
    if (asset_id) query = query.eq("asset_id", asset_id);
    return listPage(query, page);
  },
});
