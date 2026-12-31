import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleSignInButton } from "./GoogleSignInButton";
const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: signIn } } }));
afterEach(() => { cleanup(); window.history.replaceState(null, "", "/"); vi.clearAllMocks(); });
describe("Google sign-in for MCP", () => {
  it("keeps consent in a public sign-in callback during full-page OAuth", async () => {
    const destination = "/.lovable/oauth/consent?authorization_id=original#review";
    window.history.replaceState(null, "", "/auth?next=" + encodeURIComponent(destination));
    signIn.mockResolvedValue({ redirected: true });
    render(<GoogleSignInButton />);
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() => expect(signIn).toHaveBeenCalledTimes(1));
    const callback = new URL(signIn.mock.calls[0][1].redirect_uri);
    expect(callback.origin).toBe(window.location.origin);
    expect(callback.pathname).toBe("/auth");
    expect(callback.searchParams.get("next")).toBe(destination);
  });
  it("shows provider failures without trapping the user", async () => {
    signIn.mockResolvedValue({ error: { message: "Provider unavailable" } });
    render(<GoogleSignInButton />);
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled());
  });
});