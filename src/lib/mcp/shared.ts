import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ToolError, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { backendPublicKey, backendUrl } from "./env";
import { workOrderDueInstantFromDateInput } from "../workOrderDueDate";

/** Every call runs with the caller's own token, so database access rules always apply. */
function clientFor(ctx: ToolContext) {
  return createClient(backendUrl(), backendPublicKey(), {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface Caller {
  sb: SupabaseClient;
  userId: string;
  companyId: string;
}

export async function getCaller(ctx: ToolContext): Promise<Caller> {
  if (!ctx.isAuthenticated()) throw new ToolError("Not authenticated");
  const sb = clientFor(ctx);
  const userId = ctx.getUserId()!;
  const { data, error } = await sb.rpc("get_user_company", { _user_id: userId });
  if (error) fail(error);
  if (!data) {
    throw new ToolError(
      "This MaintenEase account is not linked to a company. Finish company setup, or disconnect and reconnect using the account that belongs to your company.",
    );
  }
  return { sb, userId, companyId: data as string };
}

/** Turns a database rejection into something the assistant can explain. */
export function fail(error: { message: string; code?: string }): never {
  if (error.message.includes("row-level security")) {
    throw new ToolError(
      "Your MaintenEase role or plan does not allow this change. Locations need an administrator, vendors need an administrator or manager, and parts and meters need the Pro or Business plan.",
    );
  }
  if (error.code === "23505") throw new ToolError("A record with the same identifying details already exists. Nothing was saved by this step.");
  throw new ToolError(error.message);
}

export const reply = (text: string, structuredContent: Record<string, any>) => ({
  // freeze keeps the "text" literal type after the bundler strips annotations, which check:edge relies on.
  content: [Object.freeze({ type: "text" as const, text: `${text}\n${JSON.stringify(structuredContent)}` })],
  structuredContent,
});

export const paging = {
  limit: z.number().int().min(1).max(200).optional().describe("Max rows to return (default 50)."),
  offset: z.number().int().min(0).optional().describe("Rows to skip. Pass next_offset from the previous result to continue."),
};

/** Runs an ordered list query one page at a time. */
export async function listPage(query: any, { limit = 50, offset = 0 }: { limit?: number; offset?: number }) {
  const { data, error } = await query.order("id").range(offset, offset + limit - 1);
  if (error) fail(error);
  const rows = data ?? [];
  const next_offset = rows.length === limit ? offset + rows.length : null;
  return reply(`${rows.length} record(s).`, { rows, next_offset });
}

/** Foreign keys alone do not stop links to another company, so confirm the caller can see each target. */
export async function requireVisible(sb: SupabaseClient, table: string, ids: (string | null | undefined)[]) {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!wanted.length) return;
  const { data, error } = await sb.from(table).select("id").in("id", wanted);
  if (error) fail(error);
  const found = new Set((data ?? []).map((row) => row.id));
  const missing = wanted.filter((id) => !found.has(id));
  if (missing.length) throw new ToolError(`Not found in ${table.replace("_", " ")} for your company: ${missing.join(", ")}. Nothing was saved.`);
}

/** Refuses a parent that is the record itself or sits beneath it. */
export async function requireNoCycle(sb: SupabaseClient, table: "assets" | "locations", id: string, parentId?: string | null) {
  const seen = new Set<string>();
  let current = parentId;
  while (current && !seen.has(current)) {
    if (current === id) throw new ToolError("A record cannot be placed inside itself or one of its own children.");
    seen.add(current);
    const { data, error } = await sb.from(table).select("parent_id").eq("id", current).maybeSingle();
    if (error) fail(error);
    current = data?.parent_id;
  }
}

/** Inserts new records and skips ones that already exist, so a retried import does not duplicate them. */
export async function createMissing(
  { sb, companyId }: Caller,
  table: string,
  records: Record<string, any>[],
  matchOn: string[],
) {
  const key = (row: Record<string, any>) =>
    JSON.stringify(matchOn.map((field) => (row[field] ?? "").toString().trim().toLowerCase()));
  const names = [...new Set(records.map((row) => row.name as string))];
  const existing = new Map<string, string>();
  for (let i = 0; i < names.length; i += 10) {
    const { data, error } = await sb.from(table).select(["id", ...matchOn].join(",")).in("name", names.slice(i, i + 10));
    if (error) fail(error);
    for (const row of (data ?? []) as any[]) existing.set(key(row), row.id);
  }
  const fresh: Record<string, any>[] = [];
  const skipped: { name: string; id: string | null }[] = [];
  for (const row of records) {
    const k = key(row);
    if (existing.has(k)) skipped.push({ name: row.name, id: existing.get(k) || null });
    else {
      existing.set(k, "");
      fresh.push({ ...row, company_id: companyId });
    }
  }
  let created: any[] = [];
  if (fresh.length) {
    // Without this, a field given on only some rows is sent as null for the rest, bypassing database defaults.
    const { data, error } = await sb.from(table).insert(fresh, { defaultToNull: false }).select("id, name");
    if (error) fail(error);
    created = data ?? [];
  }
  return reply(`Created ${created.length}; skipped ${skipped.length} already existing.`, { created, skipped });
}

/** Changes only the supplied fields and reports when no row was allowed to change. */
export async function updateOne(sb: SupabaseClient, table: string, id: string, changes: Record<string, any>) {
  const patch = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
  if (!Object.keys(patch).length) throw new ToolError("Provide at least one field to change.");
  const { data, error } = await sb.from(table).update(patch).eq("id", id).select();
  if (error) fail(error);
  if (!data?.length) throw new ToolError("Record not found, or your role or plan does not allow changing it. Nothing was saved.");
  return reply("Updated.", { row: data[0] });
}

export const dateInput = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/)
  .describe("Date as YYYY-MM-DD in the company's timezone, or an ISO 8601 time with its offset.");

/** Date-only values belong to the company's calendar day; explicit times are kept as given. */
export async function instantReader({ sb, companyId }: Caller) {
  const { data, error } = await sb.from("companies").select("timezone").eq("id", companyId).maybeSingle();
  if (error) fail(error);
  const zone = data?.timezone?.trim() || "UTC";
  return <T extends string | null | undefined>(value: T) => {
    if (value == null) return value as null | undefined;
    const day = value.slice(0, 10);
    const check = new Date(`${day}T00:00:00Z`);
    if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== day || Number.isNaN(new Date(value).getTime())) {
      throw new ToolError(`${value} is not a real date. Nothing was saved.`);
    }
    return workOrderDueInstantFromDateInput(value, zone);
  };
}

export const id = (what: string) => z.string().uuid().describe(`${what} id.`);
export const name = z.string().trim().min(1).max(200);
export const text = z.string().trim().max(5000);
export const READ = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };
export const ADD = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
/** Overwrites saved values, so clients can ask before running it. */
export const CHANGE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };
