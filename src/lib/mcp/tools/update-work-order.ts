import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CHANGE, dateInput, getCaller, id, instantReader, name, requireVisible, text, updateOne } from "../shared";

export default defineTool({
  name: "update_work_order",
  title: "Update work order",
  description: "Change a work order, including its status, due date or assignee. Marking it completed records the current time and signed-in user. Only supplied fields change; null clears an optional field.",
  inputSchema: {
    id: id("Work order"),
    title: name.optional(),
    description: text.optional(),
    status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    due_date: dateInput.nullable().optional(),
    asset_id: id("Asset").nullable().optional(),
    assigned_to: id("Team member").nullable().optional(),
    vendor_id: id("Vendor").nullable().optional(),
  },
  annotations: CHANGE,
  handler: async ({ id: workOrderId, ...changes }, ctx) => {
    const caller = await getCaller(ctx);
    await requireVisible(caller.sb, "assets", [changes.asset_id]);
    await requireVisible(caller.sb, "profiles", [changes.assigned_to]);
    await requireVisible(caller.sb, "vendors", [changes.vendor_id]);
    if (changes.due_date) changes.due_date = (await instantReader(caller))(changes.due_date);
    return updateOne(caller.sb, "work_orders", workOrderId, changes);
  },
});
