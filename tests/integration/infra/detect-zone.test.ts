import { detectDeviceZone } from "@infra/device/detect-zone";
import { describe, expect, it } from "vitest";

describe("detectDeviceZone", () => {
  it("names the device zone without any request", async () => {
    await expect(detectDeviceZone(() => "Asia/Dhaka")).resolves.toEqual({
      city: "Dhaka",
      country: "Bangladesh",
      timezone: "Asia/Dhaka",
    });
  });

  it("shows the current name for a legacy zone but keeps the runtime's", async () => {
    await expect(detectDeviceZone(() => "Asia/Calcutta")).resolves.toEqual({
      city: "Kolkata",
      country: "India",
      timezone: "Asia/Calcutta",
    });
  });

  it("falls back to UTC when the browser says UTC or nothing (privacy modes)", async () => {
    const utc = { city: "UTC", country: "UTC", timezone: "UTC" };
    await expect(detectDeviceZone(() => "UTC")).resolves.toEqual(utc);
    await expect(detectDeviceZone(() => "Etc/UTC")).resolves.toEqual(utc);
    await expect(detectDeviceZone(() => undefined)).resolves.toEqual(utc);
  });

  it("rejects an invalid zone string (negative)", async () => {
    await expect(detectDeviceZone(() => "Mars/Olympus")).resolves.toMatchObject({ timezone: "UTC" });
    await expect(detectDeviceZone(() => "<script>")).resolves.toMatchObject({ timezone: "UTC" });
  });
});
