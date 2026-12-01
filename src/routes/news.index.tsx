import { createFileRoute } from "@tanstack/react-router";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { NewsGrid } from "@/components/public/NewsGrid";

export const Route = createFileRoute("/news/")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app/news" }], meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app/news" },
    { title: "News — Albani Katsina" }, { name: "description", content: "Announcements and news from Albani Katsina." },
    { property: "og:title", content: "News — Albani Katsina" }, { property: "og:description", content: "Announcements and news from Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NewsList,
});

function NewsList() {
  return (
    <PublicLayout>
      <PageIntro eyebrow="News" title="School news & announcements" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><NewsGrid /></div>
    </PublicLayout>
  );
}
