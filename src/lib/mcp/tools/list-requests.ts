import { defineTool } from "@lovable.dev/mcp-js";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_maintenance_requests",
  title: "List maintenance requests",
  description: "List incoming maintenance requests in the request inbox for the signed-in user's company.",
  inputSchema: {
    ...paging,
  },
  annotations: READ,
  handler: async ({ ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    const query = sb.from("public_requests").select("*").order("created_at", { ascending: false });
    return listPage(query, page);
  },
});
