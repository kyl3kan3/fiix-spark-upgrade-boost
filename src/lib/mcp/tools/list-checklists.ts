import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_checklists",
  title: "List checklists",
  description: "List checklists and preventive maintenance schedules with their steps and linked assets.",
  inputSchema: {
    search: z.string().optional().describe("Case-insensitive name search."),
    ...paging,
  },
  annotations: READ,
  handler: async ({ search, ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    let query = sb.from("checklists").select("*, items:checklist_items(*), schedule:checklist_schedules(next_due_at, last_submitted_at), assets:checklist_assets(asset_id)").order("name");
    if (search) query = query.ilike("name", `%${search}%`);
    return listPage(query, page);
  },
});
