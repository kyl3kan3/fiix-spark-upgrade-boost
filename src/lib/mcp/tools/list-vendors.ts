import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_vendors",
  title: "List vendors",
  description: "List vendors, suppliers and contractors for the signed-in user's company.",
  inputSchema: {
    search: z.string().optional().describe("Case-insensitive name search."),
    ...paging,
  },
  annotations: READ,
  handler: async ({ search, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("vendors").select("*").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    return listPage(query, page);
  },
});
