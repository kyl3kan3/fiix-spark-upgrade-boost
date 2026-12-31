// The MCP library cannot attach custom metadata to a tool, and ChatGPT only hands over attached
// files for inputs named in `openai/fileParams`, so the tool list is completed on its way out.
type Json = Record<string, any>;

function isFile(schema: Json | undefined): boolean {
  return Boolean(schema?.properties?.download_url && schema.properties.file_id);
}

function takesFiles(schema: Json): boolean {
  return isFile(schema) || isFile(schema?.items);
}

export function markFileInputs(message: Json): Json {
  for (const tool of message?.result?.tools ?? []) {
    const fields = Object.keys(tool.inputSchema?.properties ?? {})
      .filter((field) => takesFiles(tool.inputSchema.properties[field]));
    if (fields.length) tool._meta = { ...tool._meta, "openai/fileParams": fields };
  }
  return message;
}

/** Leaves everything except tool lists untouched, so streamed tool results are never held back. */
export async function announceFileInputs(
  req: Request,
  handler: (req: Request) => Response | Promise<Response>,
): Promise<Response> {
  const isList = req.method === "POST" && /"method"\s*:\s*"tools\/list"/.test(await req.clone().text());
  const response = await handler(req);
  if (!isList || !response.ok) return response;
  const body = await response.text();
  const rewrite = (json: string) => JSON.stringify(markFileInputs(JSON.parse(json)));
  const type = response.headers.get("content-type") ?? "";
  const output = type.includes("text/event-stream")
    ? body.replace(/^data:[ ]?(\{.*\})\r?$/gm, (_line, json) => `data: ${rewrite(json)}`)
    : type.includes("json") ? rewrite(body) : body;
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(output, { status: response.status, statusText: response.statusText, headers });
}
