import { defineTool } from "@lovable.dev/mcp-js";
import { getCaller, listPage, paging, READ } from "../shared";

export default defineTool({
  name: "list_team_members",
  title: "List team members",
  description: "List people in the signed-in user's company, so work orders can be assigned to the right person.",
  inputSchema: {
    ...paging,
  },
  annotations: READ,
  handler: async ({ ...page }, ctx) => {
    const { sb } = await getCaller(ctx);
    const query = sb.from("profiles").select("id, first_name, last_name, role").order("first_name");
    return listPage(query, page);
  },
});
