import { supabase } from "@/integrations/supabase/client";

/** Company IANA timezone used when interpreting date-only work-order values. */
export async function getCompanyTimezone(companyId: string): Promise<string> {
  const { data: company, error } = await supabase
    .from("companies")
    .select("timezone")
    .eq("id", companyId)
    .maybeSingle();

  if (error) throw error;
  return company?.timezone?.trim() || "UTC";
}
