import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_locations",
  title: "List locations",
  description: "List buildings, sites and rooms the signed-in user's company tracks. parent_id links a room or floor to what contains it.",
  inputSchema: {
    search: z.string().optional().describe("Case-insensitive name search."),
    ...paging,
  },
  annotations: READ,
  handler: async ({ search, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("locations").select("*").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    return listPage(query, page);
  },
});
