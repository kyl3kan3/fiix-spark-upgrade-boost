export const MCP_PAGE = {
  metaTitle: "MaintenEase MCP Server for ChatGPT & Claude",
  metaDescription:
    "Connect ChatGPT, Claude, and compatible AI clients to MaintenEase through an OAuth-secured MCP server to read and save assets, locations, logs, and work.",
  h1: "MaintenEase MCP server: connect ChatGPT and Claude to your CMMS",
  intro:
    "The MaintenEase MCP server gives compatible AI clients a controlled way to read and save maintenance data — locations, assets, maintenance logs, work orders, costs, vendors, parts, checklists, photos, and documents — after a user signs in and approves access. Your database credentials are never shared with the model.",
  endpoint: "https://wwgljhpuulhljumrhscg.supabase.co/functions/v1/mcp",
  serverCardUrl: "https://maintenease.com/.well-known/mcp/server-card.json",
  authDocumentationUrl: "https://maintenease.com/auth.md",
  markdownUrl: "https://maintenease.com/mcp.md",
  protocol: "Streamable HTTP",
  authorization: "OAuth 2.1 with PKCE",
  updated: "2026-12-31",
  tools: [
    { area: "Locations", name: "list_locations", title: "Find buildings and rooms", description: "List the sites, buildings, floors, and rooms the company tracks.", access: "Read" },
    { area: "Locations", name: "create_locations", title: "Add locations", description: "Add several locations at once and nest rooms inside floors and buildings.", access: "Write" },
    { area: "Locations", name: "update_location", title: "Update a location", description: "Rename, move, or correct a saved location.", access: "Write" },
    { area: "Assets", name: "list_assets", title: "Find tracked assets", description: "Browse equipment by name or location.", access: "Read" },
    { area: "Assets", name: "create_assets", title: "Add assets", description: "Add several assets with model, serial number, status, and location.", access: "Write" },
    { area: "Assets", name: "update_asset", title: "Update an asset", description: "Correct details or move equipment to another location.", access: "Write" },
    { area: "Maintenance history", name: "list_maintenance_logs", title: "Review maintenance logs", description: "Read daily logs by date or asset.", access: "Read" },
    { area: "Maintenance history", name: "log_maintenance", title: "Log maintenance", description: "Add past or current work, readings, incidents, and notes on their real dates.", access: "Write" },
    { area: "Maintenance history", name: "list_asset_failures", title: "Review breakdowns", description: "Read recorded equipment failures.", access: "Read" },
    { area: "Maintenance history", name: "record_asset_failures", title: "Record breakdowns", description: "Save failures with dates, causes, and downtime.", access: "Write" },
    { area: "Maintenance history", name: "list_maintenance_costs", title: "Review costs", description: "Read labor, parts, contractor, and downtime costs.", access: "Read" },
    { area: "Maintenance history", name: "record_maintenance_costs", title: "Record costs", description: "Save past or current maintenance costs.", access: "Write" },
    { area: "Work orders and requests", name: "list_work_orders", title: "Review work orders", description: "List work orders by status or asset.", access: "Read" },
    { area: "Work orders and requests", name: "create_work_order", title: "Create a work order", description: "Create a job with priority, due date, asset, and assignee.", access: "Write" },
    { area: "Work orders and requests", name: "update_work_order", title: "Update a work order", description: "Change status, due date, assignee, or details.", access: "Write" },
    { area: "Work orders and requests", name: "add_work_order_comment", title: "Comment on a work order", description: "Add a note as the signed-in user.", access: "Write" },
    { area: "Work orders and requests", name: "list_maintenance_requests", title: "Review incoming requests", description: "Read the maintenance request inbox.", access: "Read" },
    { area: "Work orders and requests", name: "list_team_members", title: "Find team members", description: "List coworkers who can be assigned work.", access: "Read" },
    { area: "Preventive checklists", name: "list_checklists", title: "Review checklists", description: "Read checklist steps, linked assets, and due dates.", access: "Read" },
    { area: "Preventive checklists", name: "create_checklist", title: "Add a checklist", description: "Create a one-time or recurring checklist with steps and assets.", access: "Write" },
    { area: "Photos and documents", name: "attach_photos", title: "Attach photos", description: "Add photos from the chat to an asset, location, or work order.", access: "Write" },
    { area: "Photos and documents", name: "save_document", title: "Save a document", description: "Store a manual, warranty, invoice, or asset list.", access: "Write" },
    { area: "Photos and documents", name: "save_floor_plan", title: "Save a floor plan", description: "Store a floor plan image for pinning assets.", access: "Write" },
    { area: "Photos and documents", name: "list_files", title: "Find photos and documents", description: "List saved files with short-lived private links.", access: "Read" },
    { area: "Vendors", name: "list_vendors", title: "Find vendors", description: "List vendors, suppliers, and contractors.", access: "Read" },
    { area: "Vendors", name: "create_vendors", title: "Add vendors", description: "Add several vendors with contact details.", access: "Write" },
    { area: "Vendors", name: "update_vendor", title: "Update a vendor", description: "Correct a saved vendor's details.", access: "Write" },
    { area: "Parts (Pro and Business)", name: "list_parts", title: "Review parts", description: "List spare parts and stock levels.", access: "Read" },
    { area: "Parts (Pro and Business)", name: "create_parts", title: "Add parts", description: "Add several parts with starting stock and reorder levels.", access: "Write" },
    { area: "Parts (Pro and Business)", name: "update_part", title: "Update a part", description: "Correct a saved part's details.", access: "Write" },
    { area: "Parts (Pro and Business)", name: "adjust_part_stock", title: "Adjust stock", description: "Record received stock or a count correction.", access: "Write" },
    { area: "Meters (Pro and Business)", name: "list_meters", title: "Review meters", description: "Read current asset meter values.", access: "Read" },
    { area: "Meters (Pro and Business)", name: "create_meter", title: "Add a meter", description: "Add an hour or usage meter to an asset.", access: "Write" },
    { area: "Meters (Pro and Business)", name: "record_meter_reading", title: "Record a reading", description: "Save a new meter reading.", access: "Write" },
  ],
  safeguards: [
    {
      title: "Human-approved access",
      description: "OAuth consent keeps the user in control of whether an AI client can connect to MaintenEase.",
    },
    {
      title: "Signed-in identity",
      description: "Every tool call carries the authorized user's identity instead of relying on a shared organization credential.",
    },
    {
      title: "Tenant-scoped results",
      description: "Database row-level security limits records to the signed-in user's company.",
    },
    {
      title: "Narrow, declared tools",
      description: "The client can call only the maintenance actions published by the MCP server and their validated inputs.",
    },
  ],
  steps: [
    {
      title: "Add the MaintenEase MCP server",
      description: "Use the endpoint or server card in an AI client that supports remote MCP servers and OAuth.",
    },
    {
      title: "Sign in to MaintenEase",
      description: "The client opens the MaintenEase authorization flow without receiving the user's password.",
    },
    {
      title: "Review and approve access",
      description: "The user confirms the connection before the client receives an access token.",
    },
    {
      title: "Use maintenance tools",
      description: "The AI client can select an available tool while MaintenEase continues to enforce user and company permissions.",
    },
  ],
  faqs: [
    {
      q: "What is the MaintenEase MCP server?",
      a: "It is a Model Context Protocol service that publishes controlled CMMS tools for compatible AI clients. After user authorization it can read and save locations, assets, maintenance logs, breakdowns, costs, work orders, vendors, parts, meters, checklists, photos, and documents, and read incoming requests.",
    },
    {
      q: "Can ChatGPT or Claude connect to MaintenEase?",
      a: "They can connect when the relevant product, plan, and workspace policy support remote OAuth-authenticated MCP servers. Availability and setup controls can vary by AI client.",
    },
    {
      q: "Does the AI client receive database credentials?",
      a: "No. The client receives a revocable OAuth access token after user consent. MaintenEase applies the signed-in user's permissions and tenant-scoped data rules to every tool call.",
    },
    {
      q: "Can I add existing assets, locations, and maintenance logs from ChatGPT?",
      a: "Yes. Paste or describe your records and the AI client can save them in batches, skipping locations and assets that already exist. Past maintenance keeps the date you give it. Your MaintenEase role and plan still apply: locations need an administrator, vendors need an administrator or manager, and parts and meters need Pro or Business. The tools cannot delete records.",
    },
    {
      q: "Can I send photos and documents from ChatGPT?",
      a: "Yes. Attach a photo in ChatGPT and name the asset, location, or work order it belongs to. Photos can be JPG, PNG, WebP, or GIF up to 10 MB each. Manuals, warranties, invoices, and asset lists can be PDF, Word, Excel, CSV, or text files up to 25 MB, and are saved to Onboarding Documents. Some phone apps do not pass attachments to connected services; if that happens, use ChatGPT on the web or upload the file in MaintenEase.",
    },
    {
      q: "Where can an AI crawler find the machine-readable details?",
      a: "Use the MCP server card, the clean Markdown version of this page, llms.txt, llms-full.txt, and the structured AI catalog at /api/ai.json.",
    },
  ],
  related: [
    { label: "How a maintenance MCP server works", href: "/learn/maintenance-mcp-server" },
    { label: "Connect a CMMS to ChatGPT", href: "/learn/cmms-for-chatgpt" },
    { label: "What is an agentic CMMS?", href: "/learn/agentic-cmms" },
  ],
} as const;
