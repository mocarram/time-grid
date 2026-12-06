import { authConfigured, KINDE_REQUIRED } from "@infra/auth/config";

const full = Object.fromEntries(KINDE_REQUIRED.map(k => [k, "set"]));

describe("authConfigured", () => {
  it("is on when every required Kinde setting is present", () => {
    expect(authConfigured(full)).toBe(true);
  });

  it.each(KINDE_REQUIRED)("is off when %s is missing (fallback)", name => {
    expect(authConfigured({ ...full, [name]: undefined })).toBe(false);
  });

  it("treats blank values as missing (edge)", () => {
    expect(authConfigured({ ...full, KINDE_ISSUER_URL: "  " })).toBe(false);
  });
});
