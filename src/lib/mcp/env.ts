type RuntimeGlobals = typeof globalThis & {
  Deno?: { env?: { get?: (name: string) => string | undefined } };
  process?: { env?: Record<string, string | undefined> };
};

function read(name: string): string | undefined {
  const runtime = globalThis as RuntimeGlobals;
  return (runtime.Deno?.env?.get?.(name) ?? runtime.process?.env?.[name])?.trim() || undefined;
}

export function backendUrl(): string {
  const url = read("SUPABASE_URL");
  if (!url) throw new Error("SUPABASE_URL is required");
  return url;
}

/**
 * The hosted function runtime supplies the SUPABASE_PUBLISHABLE_KEYS dictionary and the
 * legacy SUPABASE_ANON_KEY, not the singular SUPABASE_PUBLISHABLE_KEY.
 */
export function backendPublicKey(): string {
  const direct = read("SUPABASE_PUBLISHABLE_KEY");
  if (direct) return direct;
  const keyset = read("SUPABASE_PUBLISHABLE_KEYS");
  if (keyset) {
    try {
      const keys = JSON.parse(keyset) as Record<string, unknown> | null;
      const key = [keys?.default, ...Object.values(keys ?? {})].find(
        (value): value is string => typeof value === "string" && value.trim().startsWith("sb_publishable_"),
      );
      if (key) return key.trim();
    } catch {
      // A malformed dictionary can coexist with a working legacy key.
    }
  }
  const legacy = read("SUPABASE_ANON_KEY");
  if (legacy) return legacy;
  throw new Error("No public backend key is configured for the MCP function");
}
