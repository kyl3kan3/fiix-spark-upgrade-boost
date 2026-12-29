import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LocationEditPage from "@/pages/LocationEditPage";

const mocks = vi.hoisted(() => ({
  getLocationById: vi.fn(),
  fetchLocations: vi.fn(),
  updateLocation: vi.fn(),
}));

vi.mock("@/services/locationService", () => ({
  getLocationById: mocks.getLocationById,
  fetchLocations: mocks.fetchLocations,
  updateLocation: mocks.updateLocation,
}));

vi.mock("@/components/dashboard/DashboardLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/common/ImageUploadField", () => ({
  ImageUploadField: () => null,
}));

const LOCATION_ID = "11111111-1111-4111-8111-111111111111";
const PARENT_ID = "22222222-2222-4222-8222-222222222222";

const testLocation = {
  id: LOCATION_ID,
  name: "Main Plant",
  description: "Production facility",
  parent_id: PARENT_ID,
  image_url: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const renderAt = (path: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/locations/:id/edit" element={<LocationEditPage />} />
            <Route path="/locations/:id" element={<div>Location detail destination</div>} />
            <Route path="/locations" element={<div>Locations destination</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
};

describe("LocationEditPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLocationById.mockResolvedValue(testLocation);
    mocks.fetchLocations.mockResolvedValue([
      testLocation,
      { ...testLocation, id: PARENT_ID, name: "North Campus", parent_id: null },
    ]);
    mocks.updateLocation.mockResolvedValue({ ...testLocation, name: "Updated Plant" });
  });

  it("loads the location and saves edits from the edit route", async () => {
    renderAt(`/locations/${LOCATION_ID}/edit`);

    const nameInput = await screen.findByLabelText("Name *");
    expect(nameInput).toHaveValue("Main Plant");
    expect(screen.getByLabelText("Description")).toHaveValue("Production facility");

    fireEvent.change(nameInput, { target: { value: "Updated Plant" } });
    fireEvent.click(screen.getByRole("button", { name: "Update Location" }));

    expect(await screen.findByText("Location detail destination")).toBeInTheDocument();
    expect(mocks.updateLocation).toHaveBeenCalledWith(LOCATION_ID, {
      name: "Updated Plant",
      description: "Production facility",
      parent_id: PARENT_ID,
      image_url: null,
    });
  });

  it("shows a not-found state for an invalid location id", async () => {
    renderAt("/locations/not-a-uuid/edit");

    expect(await screen.findByRole("heading", { name: "Location not found" })).toBeInTheDocument();
    expect(mocks.getLocationById).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "View all locations" })).toHaveAttribute("href", "/locations");
  });

  it("shows a not-found state when the location does not exist", async () => {
    mocks.getLocationById.mockResolvedValue(null);
    renderAt(`/locations/${LOCATION_ID}/edit`);

    expect(await screen.findByRole("heading", { name: "Location not found" })).toBeInTheDocument();
  });
});
