// Asset delivery is publicly accessible on this project origin, including on self-hosted sites.
const ASSET_ORIGIN = "https://id-preview--7e97556c-f1aa-4fea-8bc4-185f428db1d2.lovable.app";

/** Only Lovable CDN paths need an origin; private proofs and app media keep their existing URLs. */
export function assetUrl(url: string): string {
  return url.startsWith("/__l5e/assets-v1/") ? `${ASSET_ORIGIN}${url}` : url;
}