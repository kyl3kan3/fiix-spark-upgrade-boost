import { defineTool } from "@lovable.dev/mcp-js";
import { ADD, fail, getCaller, id, reply, requireVisible, text } from "../shared";

export default defineTool({
  name: "add_work_order_comment",
  title: "Add work order comment",
  description: "Add a note to a work order as the signed-in user.",
  inputSchema: { work_order_id: id("Work order"), comment: text.min(1) },
  annotations: ADD,
  handler: async ({ work_order_id, comment }, ctx) => {
    const { sb, userId } = await getCaller(ctx);
    await requireVisible(sb, "work_orders", [work_order_id]);
    const { data, error } = await sb.from("work_order_comments").insert({ work_order_id, comment, user_id: userId }).select().single();
    if (error) fail(error);
    return reply("Comment added.", { row: data });
  },
});
