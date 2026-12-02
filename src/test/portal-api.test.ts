import { describe, expect, it } from "vitest";
import { DEFAULT_PORTAL_SERVER_URL, portalApiUrl, portalActionError } from "@/lib/portal-api";

describe("secure portal server routing", () => {
  it("identifies an outdated live deletion endpoint without hiding permission errors", () => {
    expect(portalActionError("deleteStudent", "Please check the information and try again.")).toContain("Publish the updated Lovable app");
    expect(portalActionError("deleteStudent", "You do not have permission to do this.")).toBe("You do not have permission to do this.");
  });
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
