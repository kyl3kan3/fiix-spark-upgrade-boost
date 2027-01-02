# Project rules

- Keep subscription recovery destinations compatible with role-based route restrictions in `ProtectedRoute`; routing a restricted user to another gated page creates redirect cycles.
- Work-order AI summaries are explicitly requested from a caller-RLS-scoped edge function using streamed AI Gateway Responses; this avoids cross-company exposure and automatic per-view spending.
- Verify the existing MCP SDK CORS patch before Vite emits the SDK-owned function; dependency restores may skip postinstall and otherwise restore wildcard CORS instead of the shared allowlist.
- Launch the Vite configuration's MCP patch check with `node`, not `process.execPath`, because the preview host executable may be oj rather than a JavaScript runtime.
- Track DataFast crawler requests in both hosting middleware entrypoints using the runtime's waitUntil without awaiting delivery; browser tracking cannot observe crawlers that skip JavaScript.
- Capture marketing page views on route entry, not interaction; keep deferred persistence and deduplication in marketingEvents so quiet visits count without adding network work to the initial load.
- Work-order completion time and completer are owned by the `record_work_order_completion` database trigger; clients change status only, and completion displays and counts read `completed_at` rather than `updated_at`, so later edits cannot rewrite completion history.
- Date-only work-order due values pass through `workOrderDueInstantFromDateInput` with the company timezone before storage; explicit timestamps keep their instant, preventing imported and scheduled jobs from shifting calendar days.
- Checklist schedule saving and bulk PM expansion both call `public.next_checklist_due`; keep the UTC client helper and month-end/DST fixtures in parity so reminders and generated jobs cannot drift.
- Direct client writes are limited by column grants plus RLS: authorship, status, totals, received quantities, readings and due dates change only through their security-definer functions or triggers; a new client-written column needs its own `GRANT`, because table-wide grants let members falsify records.
- MCP tools go through `src/lib/mcp/shared.ts` (caller token, company check, `requireVisible` on every linked id) and never use elevated keys or delete records; foreign keys alone would accept another company's ids.
- MCP file inputs use the `fileInput` shape and `download` from `src/lib/mcp/files.ts`; `supabase/functions/mcp/fileInputs.ts` announces them to ChatGPT because the SDK cannot set tool metadata, and links are fetched only from public https hosts to prevent internal requests.
