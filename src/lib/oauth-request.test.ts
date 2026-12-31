import { afterEach, describe, expect, it, vi } from "vitest";
import { oauthRequest } from "./oauth-request";
afterEach(() => vi.useRealTimers());
describe("bounded OAuth requests", () => {
  it("returns a successful request", async () => {
    expect(await oauthRequest(Promise.resolve("approved"))).toBe("approved");
  });
  it("reports a stalled request rather than waiting forever", async () => {
    vi.useFakeTimers();
    const request = oauthRequest(new Promise(() => {}));
    const check = expect(request).rejects.toThrow("Reload the request");
    await vi.advanceTimersByTimeAsync(15000);
    await check;
  });
});