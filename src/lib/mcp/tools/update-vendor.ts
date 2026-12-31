import { defineTool } from "@lovable.dev/mcp-js";
import { CHANGE, getCaller, id, name, updateOne } from "../shared";
import { vendorFields } from "../vendorFields";

export default defineTool({
  name: "update_vendor",
  title: "Update vendor",
  description: "Change a saved vendor. Only supplied fields change.",
  inputSchema: { id: id("Vendor"), name: name.optional(), ...vendorFields },
  annotations: CHANGE,
  handler: async ({ id: vendorId, ...changes }, ctx) => updateOne((await getCaller(ctx)).sb, "vendors", vendorId, changes),
});
