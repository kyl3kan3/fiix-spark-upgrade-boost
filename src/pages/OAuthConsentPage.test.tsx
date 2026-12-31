import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OAuthConsentPage from "./OAuthConsentPage";

const mocks = vi.hoisted(() => ({ details: vi.fn(), approve: vi.fn(), deny: vi.fn(), session: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  getSession: mocks.session,
  oauth: { getAuthorizationDetails: mocks.details, approveAuthorization: mocks.approve, denyAuthorization: mocks.deny },
} } }));
const open = (query = "?authorization_id=request-1") => render(<MemoryRouter initialEntries={["/.lovable/oauth/consent" + query]}><OAuthConsentPage /></MemoryRouter>);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ data: { session: { user: { id: "user-1" } } }, error: null });
  mocks.details.mockResolvedValue({ data: { client: { client_name: "Test AI" } }, error: null });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe("MCP consent decisions", () => {
  it.each(["Approve", "Deny"])("%s uses one redirect and supplies a continuation link", async (action) => {
    const method = action === "Approve" ? mocks.approve : mocks.deny;
    method.mockResolvedValue({ data: { redirect_url: "https://client.example/callback?state=original" }, error: null });
    open();
    fireEvent.click(await screen.findByRole("button", { name: action }));
    expect(await screen.findByRole("link", { name: "Continue to your AI client" })).toHaveAttribute("href", "https://client.example/callback?state=original");
    expect(method).toHaveBeenCalledExactlyOnceWith("request-1", { skipBrowserRedirect: true });
  });
  it("recovers when approval throws rather than leaving Approve disabled", async () => {
    mocks.approve.mockRejectedValue(new Error("Connection unavailable"));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Connection unavailable");
    expect(screen.getByRole("button", { name: "Reload request" })).toBeEnabled();
  });
  it("reports an expired request", async () => {
    mocks.details.mockResolvedValue({ data: null, error: { message: "Request expired" } });
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Request expired");
    expect(mocks.approve).not.toHaveBeenCalled();
  });
  it("handles already-authorized requests without approving twice", async () => {
    mocks.details.mockResolvedValue({ data: { redirect_url: "https://client.example/return" }, error: null });
    open();
    expect(await screen.findByRole("link", { name: "Continue to your AI client" })).toHaveAttribute("href", "https://client.example/return");
    expect(mocks.approve).not.toHaveBeenCalled();
  });
  it("reports missing authorization IDs", async () => {
    open("");
    expect(await screen.findByRole("alert")).toHaveTextContent("missing its request ID");
    expect(mocks.details).not.toHaveBeenCalled();
  });
  it("reports a missing redirect after a decision", async () => {
    mocks.approve.mockResolvedValue({ data: {}, error: null });
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("did not return a destination");
  });
});