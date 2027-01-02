/** Mirrors the database rule `can_approve_purchases`, which enforces it. */
export const canReceivePurchases = (role: string | null | undefined): boolean =>
  role === "administrator" || role === "manager" || role === "super_admin";
