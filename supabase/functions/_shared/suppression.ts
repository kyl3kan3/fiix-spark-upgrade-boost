// The functions use different supabase-js versions, so only the part used here is typed.
// deno-lint-ignore no-explicit-any
type AdminClient = { from(table: string): any };

/** True when an address unsubscribed, bounced or complained. Pass it in lower case, as it is stored. */
export async function isSuppressed(admin: AdminClient, email: string): Promise<boolean> {
  const { data, error } = await admin.from("suppressed_emails").select("id").eq("email", email).limit(1);
  if (error) throw error;
  return data.length > 0;
}
