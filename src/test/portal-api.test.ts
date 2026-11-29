import { describe, expect, it } from "vitest";
import { DEFAULT_PORTAL_SERVER_URL, portalApiUrl } from "@/lib/portal-api";

describe("secure portal server routing", () => {
  it("uses the current server in the Lovable preview and published app", () => {
    expect(portalApiUrl("https://id-preview--example.lovable.app")).toBe(
      "https://id-preview--example.lovable.app/api/public/portal-actions",
    );
    expect(portalApiUrl("https://albanikatsina.lovable.app")).toBe(
      "https://albanikatsina.lovable.app/api/public/portal-actions",
    );
  });

  it("sends Vercel actions to Lovable without a private key", () => {
    expect(portalApiUrl("https://school.vercel.app")).toBe(
      `${DEFAULT_PORTAL_SERVER_URL}/api/public/portal-actions`,
    );
  });

  it("allows a public server URL override without a trailing slash", () => {
    expect(portalApiUrl("https://school.example", "https://backend.example/")).toBe(
      "https://backend.example/api/public/portal-actions",
    );
  });
});
