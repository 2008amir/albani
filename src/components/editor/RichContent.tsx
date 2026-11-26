import { useEffect, useMemo, useRef } from "react";
import DOMPurify from "isomorphic-dompurify";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/asset-url";

/* Rendering approach taken from eco-registration's research detail page:
   split out <style> blocks, scope them to the article, render the body with the editor's classes. */
function scopeCssRules(css: string, scope: string): string {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let out = "";
  let i = 0;
  while (i < noComments.length) {
    if (noComments[i] === "@") {
      const semi = noComments.indexOf(";", i);
      const brace = noComments.indexOf("{", i);
      if (brace === -1 || (semi !== -1 && semi < brace)) { out += noComments.slice(i, semi + 1); i = semi + 1; continue; }
      let depth = 0, j = brace;
      for (; j < noComments.length; j++) {
        if (noComments[j] === "{") depth++;
        else if (noComments[j] === "}") { depth--; if (depth === 0) { j++; break; } }
      }
      out += noComments.slice(i, brace + 1) + scopeCssRules(noComments.slice(brace + 1, j - 1), scope) + "}";
      i = j; continue;
    }
    const brace = noComments.indexOf("{", i);
    if (brace === -1) break;
    const close = noComments.indexOf("}", brace);
    if (close === -1) break;
    const selectors = noComments.slice(i, brace);
    const body = noComments.slice(brace + 1, close);
    const scoped = selectors.split(",").map((s) => {
      const t = s.trim();
      if (!t) return "";
      if (t === "html" || t === "body" || t === "*") return scope;
      return `${scope} ${t}`;
    }).filter(Boolean).join(", ");
    out += `${scoped}{${body}}`;
    i = close + 1;
  }
  return out;
}
function splitContent(html: string) {
  const styles: string[] = [];
  const body = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, css) => { styles.push(String(css)); return ""; });
  return { styles, body };
}
const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  ["Roboto:wght@400;700","Open+Sans:wght@400;700","Lato:wght@400;700","Montserrat:wght@400;700","Poppins:wght@400;700","Source+Sans+Pro:wght@400;700","Nunito:wght@400;700","Raleway:wght@400;700","Merriweather:wght@400;700","Playfair+Display:wght@400;700","Pacifico","Lobster","Dancing+Script:wght@400;700","Great+Vibes","Satisfy","Caveat:wght@400;700","Shadows+Into+Light","Permanent+Marker","Bangers","Press+Start+2P"]
    .map((f) => `family=${f}`).join("&") + "&display=swap";

const IFRAME_OK = /^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|player\.vimeo\.com)\//;

export function sanitizeRich(html: string) {
  DOMPurify.addHook("uponSanitizeElement", (node, data) => {
    if (data.tagName === "img") {
      const image = node as Element;
      const src = image.getAttribute?.("src");
      if (src) image.setAttribute("src", assetUrl(src));
    }
    if (data.tagName === "iframe") {
      const src = (node as Element).getAttribute?.("src") || "";
      if (!IFRAME_OK.test(src)) (node as Element).parentNode?.removeChild(node as Element);
    }
  });
  const clean = DOMPurify.sanitize(html, {
    ADD_TAGS: ["iframe", "video", "source", "style"],
    ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "controls", "playsinline", "target", "data-video-embed", "data-provider", "data-youtube-video", "data-rich-wrapper", "colspan", "rowspan", "style"],
    FORCE_BODY: true,
  });
  DOMPurify.removeAllHooks();
  return clean;
}

export function RichContent({ html, id }: { html: string; id: string }) {
  const scope = useRef(`rich-view-${id.replace(/[^a-z0-9]/gi, "")}`);
  const { styles, body } = useMemo(() => splitContent(sanitizeRich(html || "")), [html]);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const tagId = `scoped-${scope.current}`;
    let tag = document.getElementById(tagId) as HTMLStyleElement | null;
    if (!tag) { tag = document.createElement("style"); tag.id = tagId; document.head.appendChild(tag); }
    tag.textContent = styles.map((c) => scopeCssRules(c, `.${scope.current}`)).join("\n");
    return () => { tag?.remove(); };
  }, [styles]);
  return (
    <>
      <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      <div className={cn("rich-editor-content rich-editor-light max-w-none w-full", scope.current)} style={{ position: "relative" }} dangerouslySetInnerHTML={{ __html: body }} />
    </>
  );
}
