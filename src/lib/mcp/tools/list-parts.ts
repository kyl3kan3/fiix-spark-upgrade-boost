import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_parts",
  title: "List parts",
  description: "List spare parts and stock levels, including the assets each part is linked to.",
  inputSchema: {
    search: z.string().optional().describe("Case-insensitive name search."),
    ...paging,
  },
  annotations: READ,
  handler: async ({ search, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("parts").select("*, part_assets(asset_id)").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    return listPage(query, page);
  },
});
