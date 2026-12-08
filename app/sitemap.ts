import { SITE_URL } from "@config/site";
import type { MetadataRoute } from "next";

// One page: the app itself.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL.href, changeFrequency: "monthly", priority: 1 }];
}
