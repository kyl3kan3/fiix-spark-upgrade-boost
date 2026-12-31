import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { ADD, createMissing, getCaller, name } from "../shared";
import { vendorFields } from "../vendorFields";

export default defineTool({
  name: "create_vendors",
  title: "Add vendors",
  description: "Add up to 50 vendors, suppliers or contractors. Vendors already saved with the same name are skipped.",
  inputSchema: {
    vendors: z.array(z.object({ name, ...vendorFields }).strict()).min(1).max(50),
  },
  annotations: ADD,
  handler: async ({ vendors }, ctx) => createMissing(await getCaller(ctx), "vendors", vendors, ["name"]),
});
