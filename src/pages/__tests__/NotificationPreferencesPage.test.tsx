import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import type { NotificationPreference } from "@/services/notifications";

const { getCurrentUserMock, getNotificationPreferencesByUserIdMock } = vi.hoisted(() => ({
  getCurrentUserMock: vi.fn(),
  getNotificationPreferencesByUserIdMock: vi.fn(),
}));

vi.mock("@/services/supabaseHelpers", () => ({
  getCurrentUser: getCurrentUserMock,
}));

vi.mock("@/services/notifications", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/notifications")>();
  return {
    ...actual,
    getNotificationPreferencesByUserId: getNotificationPreferencesByUserIdMock,
    upsertNotificationPreferences: vi.fn(),
    sendTestEmail: vi.fn(),
  };
});

vi.mock("@/components/dashboard/DashboardLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import NotificationPreferencesPage from "../NotificationPreferencesPage";

const mockUser = { id: "user-1", email: "owner@example.com" };

function basePreference(push_enabled: boolean): NotificationPreference {
  return {
    id: "pref-1",
    user_id: mockUser.id,
    email_enabled: true,
    sms_enabled: false,
    push_enabled,
    digest_frequency: "daily",
  };
}

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <NotificationPreferencesPage />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

async function inAppSwitch() {
  await waitFor(() => {
    expect(screen.getByText("In-app notifications")).toBeInTheDocument();
  });
  const switches = screen.getAllByRole("switch");
  expect(switches.length).toBeGreaterThanOrEqual(1);
  return switches[0];
}

afterEach(cleanup);

describe("NotificationPreferencesPage", () => {
  beforeEach(() => {
    getCurrentUserMock.mockResolvedValue(mockUser);
  });

  it("initializes the in-app toggle OFF when push_enabled is false", async () => {
    getNotificationPreferencesByUserIdMock.mockResolvedValue(basePreference(false));

    renderPage();

    const inApp = await inAppSwitch();
    expect(inApp).toHaveAttribute("aria-checked", "false");
    expect(inApp).toHaveAttribute("data-state", "unchecked");
  });

  it("initializes the in-app toggle ON when push_enabled is true", async () => {
    getNotificationPreferencesByUserIdMock.mockResolvedValue(basePreference(true));

    renderPage();

    const inApp = await inAppSwitch();
    expect(inApp).toHaveAttribute("aria-checked", "true");
    expect(inApp).toHaveAttribute("data-state", "checked");
  });
});