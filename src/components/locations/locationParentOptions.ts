import type { Location } from "@/services/locationService";

/**
 * Return valid parent choices for a location edit, excluding the location
 * itself and every descendant so the hierarchy cannot become circular.
 */
export const getAvailableLocationParents = (
  locationId: string,
  locations: Location[],
): Location[] => {
  const childIdsByParent = new Map<string, string[]>();

  for (const location of locations) {
    if (!location.parent_id) continue;
    const childIds = childIdsByParent.get(location.parent_id) ?? [];
    childIds.push(location.id);
    childIdsByParent.set(location.parent_id, childIds);
  }

  const excludedIds = new Set<string>([locationId]);
  const pendingParentIds = [locationId];

  for (let index = 0; index < pendingParentIds.length; index += 1) {
    const parentId = pendingParentIds[index];
    for (const childId of childIdsByParent.get(parentId) ?? []) {
      if (excludedIds.has(childId)) continue;
      excludedIds.add(childId);
      pendingParentIds.push(childId);
    }
  }

  return locations.filter((location) => !excludedIds.has(location.id));
};
