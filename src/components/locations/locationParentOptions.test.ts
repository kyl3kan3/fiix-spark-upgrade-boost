import { describe, expect, it } from "vitest";
import type { Location } from "@/services/locationService";
import { getAvailableLocationParents } from "./locationParentOptions";

const location = (id: string, parentId: string | null = null): Location => ({
  id,
  name: id,
  parent_id: parentId,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
});

describe("getAvailableLocationParents", () => {
  it("keeps the current parent but excludes the location and its descendants", () => {
    const locations = [
      location("root"),
      location("building", "root"),
      location("floor", "building"),
      location("room", "floor"),
      location("sibling", "root"),
    ];

    expect(
      getAvailableLocationParents("building", locations).map((item) => item.id),
    ).toEqual(["root", "sibling"]);
  });

  it("does not loop forever when existing data contains a cycle", () => {
    const locations = [
      location("a", "b"),
      location("b", "a"),
      location("other"),
    ];

    expect(
      getAvailableLocationParents("a", locations).map((item) => item.id),
    ).toEqual(["other"]);
  });
});
