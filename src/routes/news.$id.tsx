import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PublicLayout } from "@/components/public/PublicLayout";
import { NewsArticle } from "@/components/public/NewsArticle";

export const Route = createFileRoute("/news/$id")({
  staticData: { sitemap: true },
  head: ({ params }) => ({ links: [{ rel: "canonical", href: `https://albanikatsina.lovable.app/news/${params.id}` }], meta: [{ property: "og:url", content: `https://albanikatsina.lovable.app/news/${params.id}` },
    { title: "News article — Albani Katsina" }, { name: "description", content: "Read the full news article from Albani Katsina." },
    { property: "og:title", content: "News article — Albani Katsina" }, { property: "og:description", content: "Read the full news article from Albani Katsina." },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: NewsDetail,
});

function NewsDetail() {
  const { id } = Route.useParams();
  const router = useRouter();
  return (
    <PublicLayout back={<button aria-label="Back" onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/news" }))} className="rounded-full p-2 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></button>}>
      <NewsArticle id={id} />
      <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6"><Link to="/news" className="text-sm font-semibold text-primary hover:underline">← All news</Link></div>
    </PublicLayout>
  );
}
