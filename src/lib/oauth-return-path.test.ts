import { describe, expect, it } from "vitest";
import { oauthReturnPath } from "./oauth-return-path";

describe("OAuth sign-in return paths", () => {
  it("preserves the consent request and fragment", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc#review")).toBe("/.lovable/oauth/consent?authorization_id=abc#review");
  });
  it.each(["//outside.test", "/\\outside.test", "/\n/outside.test", "https://outside.test", null])("rejects unsafe path %s", (path) => {
    expect(oauthReturnPath(path)).toBe("/");
  });
});