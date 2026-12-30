import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContainer } from "./AuthContainer";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: [] }),
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    },
  },
}));
vi.mock("@/hooks/auth", () => ({
  useAuth: () => ({ isAuthenticated: false, isLoading: false }),
}));
vi.mock("./AuthForm", () => ({
  default: ({ isSignUp }: { isSignUp: boolean }) => <p>{isSignUp ? "signup form" : "login form"}</p>,
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Link to="/auth">Plain login link</Link>
      <AuthContainer />
    </MemoryRouter>,
  );

describe("switching between Create Account and Log In", () => {
  it.each(["/auth?signup=true", "/auth?signup=true&token=invite"])("returns to Log In from %s", async (path) => {
    open(path);
    expect(await screen.findByText("signup form")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    expect(await screen.findByText("login form")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("signup form")).toBeInTheDocument();
  });

  it("shows Log In when a login link is followed from the signup address", async () => {
    open("/auth?signup=true");
    fireEvent.click(screen.getByRole("link", { name: "Plain login link" }));
    expect(await screen.findByText("login form")).toBeInTheDocument();
  });
});
