import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ, id } from "../shared";

export default defineTool({
  name: "list_assets",
  title: "List assets",
  description: "List equipment and assets the signed-in user's company tracks.",
  inputSchema: {
    search: z.string().optional().describe("Case-insensitive name search."),
    location_id: id("Location").optional(),
    ...paging,
  },
  annotations: READ,
  handler: async ({ search, location_id, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("assets").select("*").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    if (location_id) query = query.eq("location_id", location_id);
    return listPage(query, page);
  },
});
