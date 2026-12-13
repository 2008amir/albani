import { describe, expect, it } from "vitest";
import sitemapRoute from "../routes/sitemap[.]xml.ts?raw";
import robots from "../../public/robots.txt?raw";
import { sitemapXML } from "../lib/sitemap";

describe("school sitemap domain", () => {
  it("generates every sitemap URL on school.albanikatsina.uk", () => {
    const origin = sitemapRoute.match(/const BASE_URL = "([^"]+)"/)?.[1];
    expect(origin).toBe("https://school.albanikatsina.uk");
    if (!origin) throw new Error("Missing sitemap origin");
    const xml = sitemapXML(origin, [{ path: "/" }, { path: "/news/123" }]);
    expect(xml).toContain("<loc>https://school.albanikatsina.uk/</loc>");
    expect(xml).toContain("<loc>https://school.albanikatsina.uk/news/123</loc>");
    expect(robots).toContain("Sitemap: https://school.albanikatsina.uk/sitemap.xml");
  });
});