"use client";

import { detectDeviceZone,type DetectedZone } from "@infra/device/detect-zone";
import { useEffect, useState } from "react";

/** The device's zone, once known (one tick after mount). */
export function useDeviceTimezone(): DetectedZone | null {
  const [zone, setZone] = useState<DetectedZone | null>(null);
  useEffect(() => {
    let cancelled = false;
    void detectDeviceZone().then(z => {
      if (!cancelled) setZone(z);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return zone;
}
