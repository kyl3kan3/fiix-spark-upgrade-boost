import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { backendPublicKey } from "./env";

beforeEach(() => {
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEYS", "");
  vi.stubEnv("SUPABASE_ANON_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

it("connects with the keys the hosted function runtime actually provides", () => {
  vi.stubEnv("SUPABASE_ANON_KEY", "legacy-anon");
  expect(backendPublicKey()).toBe("legacy-anon");

  vi.stubEnv("SUPABASE_PUBLISHABLE_KEYS", "not json");
  expect(backendPublicKey()).toBe("legacy-anon");

  vi.stubEnv("SUPABASE_PUBLISHABLE_KEYS", JSON.stringify({ default: "sb_publishable_test" }));
  expect(backendPublicKey()).toBe("sb_publishable_test");
});

it("never falls back to an elevated key", () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "elevated");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEYS", JSON.stringify({ default: "sb_secret_test" }));
  expect(() => backendPublicKey()).toThrow("No public backend key");
});
