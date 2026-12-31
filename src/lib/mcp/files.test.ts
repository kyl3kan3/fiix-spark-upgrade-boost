import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, any>;
let tables: Record<string, Row[]>;
let stored: string[];
let refuseRecord = false;
const ours = "11111111-1111-4111-8111-111111111111";
const theirs = "22222222-2222-4222-8222-222222222222";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: async (fn: string) => ({ data: fn === "get_user_company" ? "company" : null, error: null }),
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string) => (stored.push(`${bucket}/${path}`), { error: null }),
        remove: async ([path]: string[]) => ((stored = stored.filter((item) => item !== `${bucket}/${path}`)), { error: null }),
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://files.test/${path}` } }),
      }),
    },
    from: (table: string) => {
      const tests: ((row: Row) => boolean)[] = [];
      let insert: Row | null = null;
      const run = () => {
        if (insert && refuseRecord) return { data: null, error: { message: "refused" } };
        if (insert) {
          const row = { id: `new-${tables[table].length + 1}`, ...insert };
          tables[table].push(row);
          return { data: [row], error: null };
        }
        return { data: tables[table].filter((row) => row.company_id !== "other" && tests.every((test) => test(row))), error: null };
      };
      const q: any = {
        select: () => q,
        limit: () => q,
        eq: (key: string, value: unknown) => (tests.push((row) => row[key] === value), q),
        in: (key: string, values: unknown[]) => (tests.push((row) => values.includes(row[key])), q),
        insert: (row: Row) => ((insert = row), q),
        single: async () => { const { data, error } = run(); return { data: data?.[0] ?? null, error }; },
        then: (done: any) => Promise.resolve(run()).then(done),
      };
      return q;
    },
  }),
}));

import { wrapMcpHandler } from "../../../supabase/functions/mcp/corsWrap";
import { documentType, publicUrl } from "./files";
import attachPhotos from "./tools/attach-photos";
import saveDocument from "./tools/save-document";

const ctx: any = { isAuthenticated: () => true, getUserId: () => "user", getToken: () => "token" };
const call = (tool: any, input: Row) => tool.handler(input, ctx);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const file = (file_name: string) => ({ download_url: "https://files.oaiusercontent.com/x", file_id: "file_1", file_name });
const serve = (body: BodyInit, init?: ResponseInit) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, init)));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://db.test");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "key");
  refuseRecord = false;
  stored = [];
  tables = {
    assets: [{ id: ours, company_id: "company" }, { id: theirs, company_id: "other" }],
    attachments: [],
    onboarding_documents: [],
  };
});

describe("files sent from ChatGPT", () => {
  it("saves a photo on the asset once, inside the company's own folder", async () => {
    serve(png);
    const input = { record_type: "asset", record_id: ours, photos: [file("pump.png")] };
    expect((await call(attachPhotos, input)).structuredContent.saved).toHaveLength(1);
    expect((await call(attachPhotos, input)).structuredContent).toMatchObject({ saved: [], skipped: [{ file_name: "pump.png" }] });
    expect(tables.attachments).toHaveLength(1);
    expect(tables.attachments[0]).toMatchObject({ entity_type: "asset", entity_id: ours, company_id: "company", uploaded_by: "user" });
    expect(stored).toEqual([expect.stringContaining(`asset-images/company/asset/${ours}/`)]);
  });

  it("refuses another company's asset before downloading anything", async () => {
    serve(png);
    await expect(call(attachPhotos, { record_type: "asset", record_id: theirs, photos: [file("a.png")] })).rejects.toThrow("Not found");
    expect(fetch).not.toHaveBeenCalled();
    expect(stored).toEqual([]);
  });

  it("refuses a web page disguised as a photo or document", async () => {
    serve("<html><script>alert(1)</script></html>");
    await expect(call(attachPhotos, { record_type: "asset", record_id: ours, photos: [file("a.png")] })).rejects.toThrow("Not a JPG");
    await expect(call(saveDocument, { file: file("manual.pdf") })).rejects.toThrow("not supported");
    expect(documentType(new TextEncoder().encode("<html>"), "a.html", "text/plain")).toBeNull();
    expect(stored).toEqual([]);
  });

  it("saves a PDF manual to the company's documents", async () => {
    serve("%PDF-1.7 content");
    await call(saveDocument, { file: file("Pump manual.pdf"), notes: "Pump 3" });
    expect(tables.onboarding_documents[0]).toMatchObject({ doc_kind: "manual", mime_type: "application/pdf", notes: "Pump 3", company_id: "company" });
    expect(stored).toHaveLength(1);
  });

  it("takes the upload back when its record is refused", async () => {
    serve(png);
    refuseRecord = true;
    await expect(call(attachPhotos, { record_type: "asset", record_id: ours, photos: [file("a.png")] })).rejects.toThrow("refused");
    expect(stored).toEqual([]);
  });

  it("stops at 10 MB per photo", async () => {
    serve(new Uint8Array(10 * 1024 * 1024 + 1));
    await expect(call(attachPhotos, { record_type: "asset", record_id: ours, photos: [file("a.png")] })).rejects.toThrow("larger than 10 MB");
  });

  it.each(["http://example.com/a", "https://127.0.0.1/a", "https://2130706433/a", "https://[::1]/a", "https://localhost/a", "https://db.internal/a", "chat_upload"])(
    "never fetches the non-public link %s", (link) => expect(() => publicUrl(link)).toThrow());

  it("does not follow a redirect to an internal address", async () => {
    serve("", { status: 302, headers: { location: "https://169.254.169.254/secret" } });
    await expect(call(saveDocument, { file: file("a.pdf") })).rejects.toThrow("public https");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each(["application/json", "text/event-stream"])("tells ChatGPT which inputs take files (%s)", async (type) => {
    const fileSchema = { type: "object", properties: { download_url: {}, file_id: {} } };
    const message = JSON.stringify({ result: { tools: [
      { name: "one", inputSchema: { properties: { file: fileSchema, notes: { type: "string" } } } },
      { name: "many", inputSchema: { properties: { photos: { type: "array", items: fileSchema } } } },
      { name: "none", inputSchema: { properties: { name: { type: "string" } } } },
    ] } });
    const body = type === "application/json" ? message : `event: message\ndata: ${message}\n\n`;
    const handler = wrapMcpHandler(() => new Response(body, { headers: { "content-type": type } }));
    const response = await handler(new Request("https://x.test", { method: "POST", body: JSON.stringify({ method: "tools/list" }) }));
    const text = await response.text();
    const { tools } = JSON.parse(text.slice(text.indexOf("{"))).result;
    expect(tools.map((tool: Row) => tool._meta?.["openai/fileParams"])).toEqual([["file"], ["photos"], undefined]);
  });
});
