import { z } from "zod";
import { text } from "./shared";

export const vendorFields = {
  vendor_type: z.enum(["service", "supplier", "contractor", "consultant"]).optional().describe("Defaults to service."),
  status: z.enum(["active", "inactive", "suspended"]).optional(),
  contact_person: text.optional(),
  contact_title: text.optional(),
  email: z.string().email().optional(),
  phone: text.optional(),
  website: text.optional(),
  address: text.optional(),
  city: text.optional(),
  state: text.optional(),
  zip_code: text.optional(),
  description: text.optional(),
  rating: z.number().int().min(1).max(5).optional(),
};
