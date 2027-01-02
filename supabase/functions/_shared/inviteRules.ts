/** Paying companies can invite more people per day than trials, which anyone can start. */
export const inviteDailyLimit = (status: string | null | undefined): number => status === "active" ? 50 : 10;

/** A company name is typed by its owner and lands in strangers' inboxes, so it cannot carry a link. */
export function inviteCompanyName(name: string | null | undefined): string {
  const clean = String(name ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/[a-z][a-z0-9+.-]*:\/\//gi, " ")
    .replace(/([\p{L}\p{N}-])\.(?=[\p{L}\p{N}])/gu, "$1 ")
    .replace(/[/\\@]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return clean || "your team";
}
