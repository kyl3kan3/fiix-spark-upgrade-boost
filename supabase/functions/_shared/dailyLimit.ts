// The functions use different supabase-js versions, so only the part used here is typed.
// deno-lint-ignore no-explicit-any
type AdminClient = { from: (table: string) => any };

/** Stands in for a user id when a limit is shared by everyone. */
export const ALL_USERS = "00000000-0000-0000-0000-000000000000";

/**
 * Claims one of today's `limit` slots for an action and returns false once they are gone.
 *
 * Slots are rows in notification_dispatch_log. Users cannot write to that table, and its unique
 * key (event_type, reference_id, recipient_id) lets each slot be claimed only once, so requests
 * sent at the same moment cannot slip past the limit. Days are UTC. Database errors throw, so
 * nothing is sent when the limit cannot be checked.
 */
export async function claimDailySlot(
  admin: AdminClient,
  action: string,
  userId: string,
  limit: number,
  now = new Date(),
): Promise<boolean> {
  const day = now.toISOString().slice(0, 10);
  const eventType = `limit:${action}`;
  const { count, error } = await admin
    .from("notification_dispatch_log")
    .select("id", { count: "exact", head: true })
    .eq("event_type", eventType)
    .eq("recipient_id", userId)
    .like("reference_id", `${day}:%`);
  if (error) throw error;

  for (let slot = (count ?? 0) + 1; slot <= limit; slot++) {
    const { error: claimError } = await admin
      .from("notification_dispatch_log")
      .insert({ event_type: eventType, reference_id: `${day}:${slot}`, recipient_id: userId });
    if (!claimError) return true;
    if (claimError.code !== "23505") throw claimError; // 23505: another request took this slot
  }
  return false;
}
