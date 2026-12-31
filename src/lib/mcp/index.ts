import { auth, defineMcp } from "@lovable.dev/mcp-js";
import addWorkOrderComment from "./tools/add-work-order-comment";
import adjustPartStock from "./tools/adjust-part-stock";
import attachPhotos from "./tools/attach-photos";
import createAssets from "./tools/create-assets";
import createChecklist from "./tools/create-checklist";
import createLocations from "./tools/create-locations";
import createMeter from "./tools/create-meter";
import createParts from "./tools/create-parts";
import createVendors from "./tools/create-vendors";
import createWorkOrder from "./tools/create-work-order";
import listAssetFailures from "./tools/list-asset-failures";
import listAssets from "./tools/list-assets";
import listChecklists from "./tools/list-checklists";
import listFiles from "./tools/list-files";
import listLocations from "./tools/list-locations";
import listMaintenanceCosts from "./tools/list-maintenance-costs";
import listMaintenanceLogs from "./tools/list-maintenance-logs";
import listMeters from "./tools/list-meters";
import listParts from "./tools/list-parts";
import listRequests from "./tools/list-requests";
import listTeamMembers from "./tools/list-team-members";
import listVendors from "./tools/list-vendors";
import listWorkOrders from "./tools/list-work-orders";
import logMaintenance from "./tools/log-maintenance";
import recordAssetFailures from "./tools/record-asset-failures";
import recordMaintenanceCosts from "./tools/record-maintenance-costs";
import recordMeterReading from "./tools/record-meter-reading";
import saveDocument from "./tools/save-document";
import saveFloorPlan from "./tools/save-floor-plan";
import updateAsset from "./tools/update-asset";
import updateLocation from "./tools/update-location";
import updatePart from "./tools/update-part";
import updateVendor from "./tools/update-vendor";
import updateWorkOrder from "./tools/update-work-order";

// Use the direct project issuer because SUPABASE_URL may point at a Lovable proxy.
const projectRef = "wwgljhpuulhljumrhscg";

export default defineMcp({
  name: "maintenease-mcp",
  title: "MaintenEase",
  version: "0.3.0",
  instructions:
    "Tools for MaintenEase, a CMMS. Read and save locations, assets, work orders, maintenance logs, breakdowns, costs, vendors, parts, meters, checklists, photos, documents and floor plans for the signed-in user's company. When importing: look up existing records first, create locations (parents before children), then assets using the returned location ids, then history that refers to those assets. Record past work with its real date using log_maintenance; create_work_order is for work still to be done. When the user attaches a photo or file, save it with attach_photos, save_document or save_floor_plan. Never invent missing details: ask the user. Nothing can be deleted through these tools.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  // supabase/functions/mcp/corsWrap.ts applies the shared origin allowlist to every
  // response, including Lovable previews that an exact list here cannot describe.
  allowedOrigins: "any",
  tools: [
    addWorkOrderComment,
    adjustPartStock,
    attachPhotos,
    createAssets,
    createChecklist,
    createLocations,
    createMeter,
    createParts,
    createVendors,
    createWorkOrder,
    listAssetFailures,
    listAssets,
    listChecklists,
    listFiles,
    listLocations,
    listMaintenanceCosts,
    listMaintenanceLogs,
    listMeters,
    listParts,
    listRequests,
    listTeamMembers,
    listVendors,
    listWorkOrders,
    logMaintenance,
    recordAssetFailures,
    recordMaintenanceCosts,
    recordMeterReading,
    saveDocument,
    saveFloorPlan,
    updateAsset,
    updateLocation,
    updatePart,
    updateVendor,
    updateWorkOrder,
  ],
});
