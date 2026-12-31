---
name: maintenease-cmms
description: Connect to MaintenEase, a CMMS, to read and save work orders, assets, locations, maintenance logs, costs, vendors, parts, meters, checklists, photos, and documents for the signed-in user's company.
---

# MaintenEase CMMS

Use this skill when a user asks about maintenance work orders, equipment/assets,
sites and locations, or incoming maintenance requests in MaintenEase.

## Connect

MaintenEase exposes a remote MCP server:

```
https://wwgljhpuulhljumrhscg.supabase.co/functions/v1/mcp
```

Transport: Streamable HTTP. Auth: OAuth 2.1 (authorization code + PKCE, dynamic
client registration supported). See https://maintenease.com/auth.md.

## Tools

- `list_locations` — List the sites, buildings, floors, and rooms the company tracks.
- `create_locations` — Add several locations at once and nest rooms inside floors and buildings.
- `update_location` — Rename, move, or correct a saved location.
- `list_assets` — Browse equipment by name or location.
- `create_assets` — Add several assets with model, serial number, status, and location.
- `update_asset` — Correct details or move equipment to another location.
- `list_maintenance_logs` — Read daily logs by date or asset.
- `log_maintenance` — Add past or current work, readings, incidents, and notes on their real dates.
- `list_asset_failures` — Read recorded equipment failures.
- `record_asset_failures` — Save failures with dates, causes, and downtime.
- `list_maintenance_costs` — Read labor, parts, contractor, and downtime costs.
- `record_maintenance_costs` — Save past or current maintenance costs.
- `list_work_orders` — List work orders by status or asset.
- `create_work_order` — Create a job with priority, due date, asset, and assignee.
- `update_work_order` — Change status, due date, assignee, or details.
- `add_work_order_comment` — Add a note as the signed-in user.
- `list_maintenance_requests` — Read the maintenance request inbox.
- `list_team_members` — List coworkers who can be assigned work.
- `list_checklists` — Read checklist steps, linked assets, and due dates.
- `create_checklist` — Create a one-time or recurring checklist with steps and assets.
- `attach_photos` — Add photos from the chat to an asset, location, or work order.
- `save_document` — Store a manual, warranty, invoice, or asset list.
- `save_floor_plan` — Store a floor plan image for pinning assets.
- `list_files` — List saved files with short-lived private links.
- `list_vendors` — List vendors, suppliers, and contractors.
- `create_vendors` — Add several vendors with contact details.
- `update_vendor` — Correct a saved vendor's details.
- `list_parts` — List spare parts and stock levels.
- `create_parts` — Add several parts with starting stock and reorder levels.
- `update_part` — Correct a saved part's details.
- `adjust_part_stock` — Record received stock or a count correction.
- `list_meters` — Read current asset meter values.
- `create_meter` — Add an hour or usage meter to an asset.
- `record_meter_reading` — Save a new meter reading.

When importing, create locations first, then assets, then history. Record past work with `log_maintenance`.

## Notes

All calls act as the signed-in user and are scoped to their company by
row-level security. Never ask users for passwords or tokens — use the OAuth flow.
