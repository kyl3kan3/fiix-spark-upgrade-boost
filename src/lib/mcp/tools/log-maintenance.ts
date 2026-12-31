import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, fail, getCaller, id, reply, requireVisible, text, type Caller } from "../shared";
import { mergeLog, type MaintenanceLog } from "../mergeLog";

const logEntry = z.object({
  date: z.string().date().describe("Day the work was done, YYYY-MM-DD. Past dates are allowed."),
  technician: text.optional().describe("Who did the work."),
  shift_start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().describe("HH:MM."),
  shift_end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().describe("HH:MM."),
  tasks: z.array(z.object({
    description: text.min(1).describe("Work performed, including the asset name."),
    asset_id: id("Asset").optional(),
    completed: z.boolean().optional().describe("Defaults to true."),
  }).strict()).max(100).optional(),
  equipment_readings: z.array(z.object({
    equipment: text.min(1),
    type: z.enum(["temperature", "pressure", "fluid_level", "status"]),
    value: text,
    unit: text.optional(),
    status: z.enum(["normal", "warning", "critical"]).optional().describe("Defaults to normal."),
  }).strict()).max(100).optional(),
  incidents: z.array(z.object({
    description: text.min(1),
    severity: z.enum(["low", "medium", "high"]),
    resolved: z.boolean().optional().describe("Defaults to false."),
  }).strict()).max(100).optional(),
  notes: text.optional(),
}).strict();

export default defineTool({
  name: "log_maintenance",
  title: "Log maintenance",
  description: "Add up to 31 days of past or current maintenance logs: work done, readings, incidents and notes. New entries are added to the signed-in user's log for that day, never replacing what is there; exact repeats are ignored.",
  inputSchema: { logs: z.array(logEntry).min(1).max(31) },
  annotations: { ...ADD, idempotentHint: true },
  handler: async ({ logs }, ctx) => {
    const { sb, userId, companyId } = await getCaller(ctx);
    await requireVisible(sb, "assets", logs.flatMap((log) => (log.tasks ?? []).map((task) => task.asset_id)));
    const saved: string[] = [];
    try {
      for (const log of logs) {
        await saveDay(sb, userId, companyId, log);
        saved.push(log.date);
      }
    } catch (error) {
      if (error instanceof ToolError && saved.length) {
        throw new ToolError(`Saved ${saved.join(", ")}, then stopped: ${error.message}`);
      }
      throw error;
    }
    return reply(`Saved ${saved.length} maintenance log(s). They appear under Daily Logs in the MaintenEase calendar.`, { saved_dates: saved });
  },
});

async function saveDay(sb: Caller["sb"], userId: string, companyId: string, log: MaintenanceLog) {
  // Another call may write the same day at once; retry from the newest copy instead of losing either entry.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: existing, error } = await sb.from("daily_logs").select("*").eq("user_id", userId).eq("date", log.date).maybeSingle();
    if (error) fail(error);
    const merged = mergeLog(existing, log);
    if (!existing) {
      const { error: insertError } = await sb.from("daily_logs").insert({ ...merged, date: log.date, user_id: userId, company_id: companyId });
      if (!insertError) return;
      if (insertError.code !== "23505") fail(insertError);
      continue;
    }
    const { data: updated, error: updateError } = await sb.from("daily_logs").update(merged)
      .eq("id", existing.id).eq("updated_at", existing.updated_at).select("id");
    if (updateError) fail(updateError);
    if (updated?.length) return;
  }
  throw new ToolError(`The log for ${log.date} kept changing while saving. Try that day again.`);
}
