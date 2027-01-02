import { expect, it } from "vitest";
import { canReceivePurchases } from "./purchasingAccess";

it("lets only administrators and managers receive orders", () => {
  expect(["administrator", "manager"].every(canReceivePurchases)).toBe(true);
  expect(["technician", "viewer", null].some(canReceivePurchases)).toBe(false);
});
