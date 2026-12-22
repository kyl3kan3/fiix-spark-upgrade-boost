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

/** Turns "(618) 555-0100" or "+1 618 555 0100" into "+16185550100". Other countries return null. */
export function northAmericanPhone(input: string | null | undefined): string | null {
  const value = (input ?? "").trim();
  const digits = value.replace(/\D/g, "");
  if (value.startsWith("+") && !digits.startsWith("1")) return null;
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(national) ? `+1${national}` : null;
}
