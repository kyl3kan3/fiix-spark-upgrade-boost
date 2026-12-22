// The functions use different supabase-js versions, so only the part used here is typed.
// deno-lint-ignore no-explicit-any
type AdminClient = { rpc(fn: string, args: Record<string, unknown>): any };

/**
 * True when a request comes from our own database (scheduled jobs and triggers) or from another of
 * our functions. The database sends a secret that only it knows. Functions send the service key.
 * Database errors throw, so a caller that cannot be checked is never let in.
 */
export async function isInternalCall(req: Request, admin: AdminClient): Promise<boolean> {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceKey && req.headers.get("Authorization") === `Bearer ${serviceKey}`) return true;

  const secret = req.headers.get("x-notify-secret");
  if (!secret) return false;
  const { data, error } = await admin.rpc("is_internal_call", { _secret: secret });
  if (error) throw error;
  return data === true;
}
