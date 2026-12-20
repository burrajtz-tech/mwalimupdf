import { describe, expect, it } from "vitest";
import { validatePublicConfig } from "../../build/public-config";

const base = {
  VITE_SUPABASE_URL: "https://project.invalid",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + "test".repeat(6),
};
const jwt = (role: string) =>
  ["header", Buffer.from(JSON.stringify({ role })).toString("base64url"), "signature"].join(".");

describe("Worker public build configuration", () => {
  it("accepts both supported public key formats", () => {
    expect(() => validatePublicConfig(base)).not.toThrow();
    expect(() =>
      validatePublicConfig({ ...base, VITE_SUPABASE_PUBLISHABLE_KEY: jwt("anon") }),
    ).not.toThrow();
  });
  it.each([
    "",
    "http://project.invalid",
    "https://example.lovable.cloud",
    "https://project.invalid/rest/v1",
    "https://test@project.invalid",
  ])("rejects unsafe project origins (%s)", (url) => {
    expect(() => validatePublicConfig({ ...base, VITE_SUPABASE_URL: url })).toThrow(
      /VITE_SUPABASE_URL/,
    );
  });
  it("rejects privileged keys without printing them", () => {
    for (const key of ["sb_secret_" + "private".repeat(3), jwt("service_role"), "bogus"]) {
      const validate = () => validatePublicConfig({ ...base, VITE_SUPABASE_PUBLISHABLE_KEY: key });
      expect(validate).toThrow(/VITE_SUPABASE_PUBLISHABLE_KEY/);
      expect(validate).not.toThrow(key);
    }
  });
  it("rejects unknown publicly exposed variables", () => {
    expect(() => validatePublicConfig({ ...base, VITE_SUPABASE_SERVICE_ROLE_KEY: "" })).toThrow(
      /unrecognized/,
    );
  });
});
