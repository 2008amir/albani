import { createFileRoute } from "@tanstack/react-router";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { GalleryGrid } from "@/components/public/GalleryGrid";

export const Route = createFileRoute("/gallery")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app/gallery" }], meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app/gallery" },
    { title: "Photo Gallery — Albani Katsina" }, { name: "description", content: "Photographs of school life at Albani Katsina." },
    { property: "og:title", content: "Photo Gallery — Albani Katsina" }, { property: "og:description", content: "Photographs of school life at Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Gallery,
});

function Gallery() {
  return <PublicLayout><PageIntro eyebrow="Explore" title="Photo gallery" /><div className="px-4 py-6 sm:px-6"><GalleryGrid /></div></PublicLayout>;
}
