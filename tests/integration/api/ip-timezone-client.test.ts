import { createIpTimezoneClient } from "@infra/api/ip-timezone";
import { server } from "@test/setup/msw-server";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

describe("ipTimezoneClient.detect", () => {
  describe("browser knows its zone", () => {
    it("answers from the browser without a request", async () => {
      let requested = false;
      server.use(
        http.get("/api/ip-timezone", () => {
          requested = true;
          return HttpResponse.error();
        })
      );
      const client = createIpTimezoneClient({
        browserZone: () => "Asia/Dhaka",
      });
      const r = await client.detect();
      expect(requested).toBe(false);
      expect(r).toEqual({
        ok: true,
        value: {
          city: "Dhaka",
          country: "Bangladesh",
          timezone: "Asia/Dhaka",
          source: "browser",
        },
      });
    });

    it("names multi-word cities from the zone", async () => {
      const client = createIpTimezoneClient({
        browserZone: () => "America/New_York",
      });
      const r = await client.detect();
      expect(r.ok && r.value.city).toBe("New York");
    });
  });

  describe("browser reports UTC or an invalid zone", () => {
    it("asks the endpoint and sends the browser zone as x-timezone", async () => {
      let header: string | null = null;
      server.use(
        http.get("/api/ip-timezone", ({ request }) => {
          header = request.headers.get("x-timezone");
          return HttpResponse.json({
            city: "London",
            country: "United Kingdom",
            timezone: "Europe/London",
            source: "ip",
          });
        })
      );
      const r = await createIpTimezoneClient({
        browserZone: () => "UTC",
      }).detect();
      expect(header).toBe("UTC");
      expect(r.ok && r.value.timezone).toBe("Europe/London");
    });

    it("falls back to the endpoint for an invalid browser zone", async () => {
      const r = await createIpTimezoneClient({
        browserZone: () => "Mars/Olympus",
      }).detect();
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.value.timezone).toBe("Europe/London");
    });

    it("propagates network failure", async () => {
      server.use(http.get("/api/ip-timezone", () => HttpResponse.error()));
      const r = await createIpTimezoneClient({
        browserZone: () => "UTC",
      }).detect();
      expect(r.ok).toBe(false);
    });

    it("rejects schema-mismatched response", async () => {
      server.use(
        http.get("/api/ip-timezone", () =>
          HttpResponse.json({
            city: "X",
            country: "Y",
            timezone: "Mars/Olympus",
            source: "ip",
          })
        )
      );
      const r = await createIpTimezoneClient({
        browserZone: () => undefined,
      }).detect();
      expect(r.ok).toBe(false);
    });
  });
});
