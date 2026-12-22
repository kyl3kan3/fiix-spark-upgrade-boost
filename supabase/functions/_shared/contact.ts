/**
 * Contacts confirmed through Supabase Auth. Use these to decide where a message goes, not the
 * editable copies in `profiles` or `notification_preferences`.
 */
export interface AuthContact {
  email?: string | null;
  email_confirmed_at?: string | null;
  phone?: string | null;
  phone_confirmed_at?: string | null;
}

export function confirmedEmail(user: AuthContact | null | undefined): string | null {
  return user?.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : null;
}

export function confirmedPhone(user: AuthContact | null | undefined): string | null {
  // Auth stores phone numbers without the leading "+".
  const digits = user?.phone_confirmed_at ? (user.phone ?? "").replace(/\D/g, "") : "";
  return digits ? `+${digits}` : null;
}

// Area codes that share +1 with the US and Canada but belong to other countries.
const OTHER_COUNTRY_AREA_CODES = new Set([
  "242", "246", "264", "268", "284", "345", "441", "473", "649", "658", "664", "721", "758", "767",
  "784", "809", "829", "849", "868", "869", "876",
]);

/** Turns "(618) 555-0100" or "+1 618 555 0100" into "+16185550100". Other countries return null. */
export function usOrCanadianPhone(input: string | null | undefined): string | null {
  const value = (input ?? "").trim();
  const digits = value.replace(/\D/g, "");
  if (value.startsWith("+") && !digits.startsWith("1")) return null;
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(national)) return null;
  return OTHER_COUNTRY_AREA_CODES.has(national.slice(0, 3)) ? null : `+1${national}`;
}
