import { supabase } from "@/integrations/supabase/client";
import { CompanyInfo } from "@/components/profile/company/types";
import { CompanyData } from "./types";
import { mapCompanyInfoToCompanyData } from "./utils";
import { logger } from "@/lib/logger";

/**
 * Updates an existing company
 */
export const updateCompany = async (companyId: string, companyInfo: Partial<CompanyInfo>): Promise<CompanyData> => {
 try {
 // Convert CompanyInfo to CompanyData format
 const updateData = mapCompanyInfoToCompanyData(companyInfo);
 
 // Check if company with the same name already exists (except for this company)
 if (updateData.name) {
 const newName = updateData.name;
 
 // Get the current company's name first
 const { data: currentCompany, error: currentCompanyError } = await supabase
 .from("companies")
 .select("name")
 .eq("id", companyId)
 .single();
 
 if (currentCompanyError) {
 logger.error("Error fetching current company:", currentCompanyError);
 throw new Error(`Unable to verify company information: ${currentCompanyError.message}`);
 }
 
 // Only check for conflicts if the name is actually changing
 if (currentCompany && currentCompany.name.toLowerCase() !== newName.toLowerCase()) {
 const { data: existingCompanies, error: searchError } = await supabase
 .from("companies")
 .select("id, name")
 .neq("id", companyId);
 
 if (searchError) {
 logger.error("Error checking existing companies:", searchError);
 throw new Error(`Failed to check for duplicate company names: ${searchError.message}`);
 }
 
 // Check for case-insensitive name conflicts
 const nameConflict = existingCompanies?.find(
 company => company.name.toLowerCase() === newName.toLowerCase()
 );
 
 if (nameConflict) {
 logger.error("Name conflict found:", nameConflict);
 throw new Error("A company with this name already exists. Please choose a different name.");
 }
 }
 }
 
 // Add updated_at timestamp
 const finalUpdateData = {
 ...updateData,
 updated_at: new Date().toISOString()
 };
 
 // Remove undefined values
 const mutableUpdate = finalUpdateData as Record<string, unknown>;
 Object.keys(mutableUpdate).forEach(key => {
 if (mutableUpdate[key] === undefined) delete mutableUpdate[key];
 });
 
 const { data, error } = await supabase
 .from("companies")
 .update(finalUpdateData)
 .eq("id", companyId)
 .select()
 .single();
 
 if (error) {
 logger.error("Error updating company in database:", {
 message: error.message,
 details: error.details,
 hint: error.hint,
 code: error.code
 });
 
 // Provide more specific error messages based on error type
 if (error.code === '23505') {
 throw new Error("A company with this information already exists. Please check your input.");
 } else if (error.code === '42501') {
 throw new Error("You don't have permission to update this company information.");
 } else {
 throw new Error(`Failed to update company: ${error.message || 'Unknown database error'}`);
 }
 }
 
 if (!data) {
 throw new Error("Company update completed but no data was returned. Please refresh and try again.");
 }
 
 return data;
 } catch (error) {
 logger.error("Error in updateCompany:", error);
 
 if (error instanceof Error) {
 // Re-throw the error with its original message
 throw error;
 } else {
 // Handle non-Error objects
 throw new Error("An unexpected error occurred while updating company information");
 }
 }
};