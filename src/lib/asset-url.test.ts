import { describe, expect, it } from "vitest";
import { assetUrl } from "./asset-url";

describe("portable school photographs", () => {
  it("resolves CDN photographs outside Lovable without using the current host", () => {
    expect(assetUrl("/__l5e/assets-v1/photo/class.png")).toBe("https://id-preview--f8b1a2aa-2877-46c3-8a37-7a0916ff1792.lovable.app/__l5e/assets-v1/photo/class.png");
  });
  it("preserves private signed proof URLs", () => {
    const proof = "https://files.example/storage/v1/object/sign/payment-proofs/proof.png?token=example";
    expect(assetUrl(proof)).toBe(proof);
  });
  it("preserves same-origin uploaded media and local crop previews", () => {
    expect(assetUrl("/api/public/media/gallery/class.png")).toBe("/api/public/media/gallery/class.png");
    expect(assetUrl("blob:http://localhost/photo")).toBe("blob:http://localhost/photo");
  });
}
);