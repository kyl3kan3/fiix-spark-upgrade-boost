import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useAuthNavigation } from "./useAuthNavigation";

describe("sign-in completion", () => {
  it("returns to the pending MCP consent rather than the dashboard", () => {
    const path = "/.lovable/oauth/consent?authorization_id=original#review";
    const { result } = renderHook(() => ({ ...useAuthNavigation(), location: useLocation() }), {
      wrapper: ({ children }) => <MemoryRouter initialEntries={["/auth?next=" + encodeURIComponent(path)]}>{children}</MemoryRouter>,
    });
    act(() => result.current.handleAuthSuccess());
    expect(result.current.location.pathname + result.current.location.search + result.current.location.hash).toBe(path);
  });
});