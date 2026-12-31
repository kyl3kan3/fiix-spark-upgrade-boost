# MaintenEase MCP server: connect ChatGPT and Claude to your CMMS

> The MaintenEase MCP server gives compatible AI clients a controlled way to read and save maintenance data — locations, assets, maintenance logs, work orders, costs, vendors, parts, checklists, photos, and documents — after a user signs in and approves access. Your database credentials are never shared with the model.

Canonical URL: https://maintenease.com/mcp

MCP endpoint: `https://wwgljhpuulhljumrhscg.supabase.co/functions/v1/mcp`

Server card: https://maintenease.com/.well-known/mcp/server-card.json

Transport: Streamable HTTP

Authorization: OAuth 2.1 with PKCE

## Available tools

- **`list_locations`** (Read) — List the sites, buildings, floors, and rooms the company tracks.
- **`create_locations`** (Write) — Add several locations at once and nest rooms inside floors and buildings.
- **`update_location`** (Write) — Rename, move, or correct a saved location.
- **`list_assets`** (Read) — Browse equipment by name or location.
- **`create_assets`** (Write) — Add several assets with model, serial number, status, and location.
- **`update_asset`** (Write) — Correct details or move equipment to another location.
- **`list_maintenance_logs`** (Read) — Read daily logs by date or asset.
- **`log_maintenance`** (Write) — Add past or current work, readings, incidents, and notes on their real dates.
- **`list_asset_failures`** (Read) — Read recorded equipment failures.
- **`record_asset_failures`** (Write) — Save failures with dates, causes, and downtime.
- **`list_maintenance_costs`** (Read) — Read labor, parts, contractor, and downtime costs.
- **`record_maintenance_costs`** (Write) — Save past or current maintenance costs.
- **`list_work_orders`** (Read) — List work orders by status or asset.
- **`create_work_order`** (Write) — Create a job with priority, due date, asset, and assignee.
- **`update_work_order`** (Write) — Change status, due date, assignee, or details.
- **`add_work_order_comment`** (Write) — Add a note as the signed-in user.
- **`list_maintenance_requests`** (Read) — Read the maintenance request inbox.
- **`list_team_members`** (Read) — List coworkers who can be assigned work.
- **`list_checklists`** (Read) — Read checklist steps, linked assets, and due dates.
- **`create_checklist`** (Write) — Create a one-time or recurring checklist with steps and assets.
- **`attach_photos`** (Write) — Add photos from the chat to an asset, location, or work order.
- **`save_document`** (Write) — Store a manual, warranty, invoice, or asset list.
- **`save_floor_plan`** (Write) — Store a floor plan image for pinning assets.
- **`list_files`** (Read) — List saved files with short-lived private links.
- **`list_vendors`** (Read) — List vendors, suppliers, and contractors.
- **`create_vendors`** (Write) — Add several vendors with contact details.
- **`update_vendor`** (Write) — Correct a saved vendor's details.
- **`list_parts`** (Read) — List spare parts and stock levels.
- **`create_parts`** (Write) — Add several parts with starting stock and reorder levels.
- **`update_part`** (Write) — Correct a saved part's details.
- **`adjust_part_stock`** (Write) — Record received stock or a count correction.
- **`list_meters`** (Read) — Read current asset meter values.
- **`create_meter`** (Write) — Add an hour or usage meter to an asset.
- **`record_meter_reading`** (Write) — Save a new meter reading.

## Security and access

- **Human-approved access** — OAuth consent keeps the user in control of whether an AI client can connect to MaintenEase.
- **Signed-in identity** — Every tool call carries the authorized user's identity instead of relying on a shared organization credential.
- **Tenant-scoped results** — Database row-level security limits records to the signed-in user's company.
- **Narrow, declared tools** — The client can call only the maintenance actions published by the MCP server and their validated inputs.

## Connection flow

1. **Add the MaintenEase MCP server** — Use the endpoint or server card in an AI client that supports remote MCP servers and OAuth.
2. **Sign in to MaintenEase** — The client opens the MaintenEase authorization flow without receiving the user's password.
3. **Review and approve access** — The user confirms the connection before the client receives an access token.
4. **Use maintenance tools** — The AI client can select an available tool while MaintenEase continues to enforce user and company permissions.

## FAQ

### What is the MaintenEase MCP server?

It is a Model Context Protocol service that publishes controlled CMMS tools for compatible AI clients. After user authorization it can read and save locations, assets, maintenance logs, breakdowns, costs, work orders, vendors, parts, meters, checklists, photos, and documents, and read incoming requests.

### Can ChatGPT or Claude connect to MaintenEase?

They can connect when the relevant product, plan, and workspace policy support remote OAuth-authenticated MCP servers. Availability and setup controls can vary by AI client.

### Does the AI client receive database credentials?

No. The client receives a revocable OAuth access token after user consent. MaintenEase applies the signed-in user's permissions and tenant-scoped data rules to every tool call.

### Can I add existing assets, locations, and maintenance logs from ChatGPT?

Yes. Paste or describe your records and the AI client can save them in batches, skipping locations and assets that already exist. Past maintenance keeps the date you give it. Your MaintenEase role and plan still apply: locations need an administrator, vendors need an administrator or manager, and parts and meters need Pro or Business. The tools cannot delete records.

### Can I send photos and documents from ChatGPT?

Yes. Attach a photo in ChatGPT and name the asset, location, or work order it belongs to. Photos can be JPG, PNG, WebP, or GIF up to 10 MB each. Manuals, warranties, invoices, and asset lists can be PDF, Word, Excel, CSV, or text files up to 25 MB, and are saved to Onboarding Documents. Some phone apps do not pass attachments to connected services; if that happens, use ChatGPT on the web or upload the file in MaintenEase.

### Where can an AI crawler find the machine-readable details?

Use the MCP server card, the clean Markdown version of this page, llms.txt, llms-full.txt, and the structured AI catalog at /api/ai.json.

## Machine-readable resources

- [MCP server card](https://maintenease.com/.well-known/mcp/server-card.json)
- [Authentication documentation](https://maintenease.com/auth.md)
- [Concise AI index](https://maintenease.com/llms.txt)
- [Full AI corpus](https://maintenease.com/llms-full.txt)
- [Structured AI catalog](https://maintenease.com/api/ai.json)
