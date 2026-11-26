// Asset delivery is publicly accessible on this project origin, including on self-hosted sites.
const ASSET_ORIGIN = "https://id-preview--f8b1a2aa-2877-46c3-8a37-7a0916ff1792.lovable.app";

/** Only Lovable CDN paths need an origin; private proofs and app media keep their existing URLs. */
export function assetUrl(url: string): string {
  return url.startsWith("/__l5e/assets-v1/") ? `${ASSET_ORIGIN}${url}` : url;
}