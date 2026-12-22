// The functions use different supabase-js versions, so only the part used here is typed.
// deno-lint-ignore no-explicit-any
type AdminClient = { rpc(fn: string, args: Record<string, unknown>): any };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * True when a request comes from our own database (scheduled jobs and triggers) or from another of
 * our functions. The database sends a ticket that works once, for one function. Functions send the
 * service key. Database errors throw, so a caller that cannot be checked is never let in.
 */
export async function isInternalCall(req: Request, admin: AdminClient, functionName: string): Promise<boolean> {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceKey && req.headers.get("Authorization") === `Bearer ${serviceKey}`) return true;

  const ticket = req.headers.get("x-internal-ticket");
  if (!ticket || !UUID.test(ticket)) return false;
  const { data, error } = await admin.rpc("claim_internal_call", { _ticket: ticket, _function_name: functionName });
  if (error) throw error;
  return data === true;
}
